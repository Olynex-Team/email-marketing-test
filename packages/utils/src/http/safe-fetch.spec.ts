import { isIpSafe, safeWebhookRequest } from "./safe-fetch";
import * as dns from "dns";
import * as http from "http";

jest.mock("dns", () => ({
  resolve4: jest.fn(),
  resolve6: jest.fn(),
}));

jest.mock("http", () => {
  const originalHttp = jest.requireActual("http");
  return {
    ...originalHttp,
    request: jest.fn(),
  };
});

describe("Safe Fetch SSRF Protection", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("isIpSafe()", () => {
    it("rejects IPv4 localhost", () => {
      expect(isIpSafe("127.0.0.1")).toBe(false);
      expect(isIpSafe("127.1.2.3")).toBe(false);
    });

    it("rejects IPv4 private subnets (RFC 1918)", () => {
      expect(isIpSafe("10.0.0.1")).toBe(false);
      expect(isIpSafe("172.16.0.1")).toBe(false);
      expect(isIpSafe("192.168.1.1")).toBe(false);
    });

    it("rejects IPv4 link-local and 0.0.0.0", () => {
      expect(isIpSafe("169.254.169.254")).toBe(false);
      expect(isIpSafe("0.0.0.0")).toBe(false);
    });

    it("rejects IPv6 loopback and private/local", () => {
      expect(isIpSafe("::1")).toBe(false);
      expect(isIpSafe("fc00::1")).toBe(false); // unique-local
      expect(isIpSafe("fe80::1")).toBe(false); // link-local
    });

    it("rejects IPv4-mapped IPv6 for private ranges", () => {
      expect(isIpSafe("::ffff:127.0.0.1")).toBe(false);
      expect(isIpSafe("::ffff:10.0.0.1")).toBe(false);
    });

    it("allows public IPs", () => {
      expect(isIpSafe("8.8.8.8")).toBe(true);
      expect(isIpSafe("1.1.1.1")).toBe(true);
      expect(isIpSafe("2606:4700:4700::1111")).toBe(true);
    });
  });

  describe("safeWebhookRequest() URL Validation", () => {
    it("rejects invalid URLs", async () => {
      await expect(safeWebhookRequest({ url: "not-a-url" })).rejects.toThrow(
        "Invalid URL format",
      );
    });

    it("rejects unsupported protocols", async () => {
      await expect(
        safeWebhookRequest({ url: "ftp://example.com" }),
      ).rejects.toThrow("Unsupported protocol");
      await expect(
        safeWebhookRequest({ url: "file:///etc/passwd" }),
      ).rejects.toThrow("Unsupported protocol");
    });

    it("rejects URLs with embedded credentials", async () => {
      await expect(
        safeWebhookRequest({ url: "https://user:pass@example.com" }),
      ).rejects.toThrow("URLs containing embedded credentials are not allowed");
    });

    it("rejects non-standard ports", async () => {
      await expect(
        safeWebhookRequest({ url: "http://example.com:8080" }),
      ).rejects.toThrow("Connections to non-standard ports are rejected");
      await expect(
        safeWebhookRequest({ url: "https://example.com:8443" }),
      ).rejects.toThrow("Connections to non-standard ports are rejected");
      await expect(
        safeWebhookRequest({ url: "http://example.com:6379" }),
      ).rejects.toThrow("Connections to non-standard ports are rejected");
    });
  });

  describe("safeWebhookRequest() DNS & TOCTOU Protection", () => {
    it("rejects request if hostname resolves to a private IP", async () => {
      (dns.resolve4 as unknown as jest.Mock).mockImplementation((host, cb) =>
        cb(null, ["10.0.0.5"]),
      );
      (dns.resolve6 as unknown as jest.Mock).mockImplementation((host, cb) =>
        cb(new Error("ENOTFOUND")),
      );

      await expect(
        safeWebhookRequest({ url: "https://internal.example.com" }),
      ).rejects.toThrow(
        "Hostname resolved to an unsafe internal IP address: 10.0.0.5",
      );
    });

    it("rejects request if hostname resolves to mixed IPs where one is private", async () => {
      (dns.resolve4 as unknown as jest.Mock).mockImplementation((host, cb) =>
        cb(null, ["8.8.8.8", "192.168.1.1"]),
      );
      (dns.resolve6 as unknown as jest.Mock).mockImplementation((host, cb) =>
        cb(new Error("ENOTFOUND")),
      );

      await expect(
        safeWebhookRequest({ url: "https://mixed.example.com" }),
      ).rejects.toThrow(
        "Hostname resolved to an unsafe internal IP address: 192.168.1.1",
      );
    });

    it("allows request if hostname resolves to public IP and uses custom lookup to enforce TOCTOU protection", async () => {
      (dns.resolve4 as unknown as jest.Mock).mockImplementation((host, cb) =>
        cb(null, ["8.8.8.8"]),
      );
      (dns.resolve6 as unknown as jest.Mock).mockImplementation((host, cb) =>
        cb(new Error("ENOTFOUND")),
      );

      // Mock the http.request to instantly resolve the stream events for a successful request
      const mockReq = {
        on: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
        destroy: jest.fn(),
      };

      let capturedLookup: any;
      (http.request as unknown as jest.Mock).mockImplementation(
        (options, cb) => {
          capturedLookup = options.lookup; // Capture the custom lookup function passed to http.request

          // Mock Response
          const mockRes = {
            statusCode: 200,
            headers: {},
            on: (event: string, handler: any) => {
              if (event === "data") handler("ok");
              if (event === "end") handler();
            },
          };
          cb(mockRes);
          return mockReq;
        },
      );

      const res = await safeWebhookRequest({
        url: "http://public.example.com",
      });
      expect(res.status).toBe(200);
      expect(res.body).toBe("ok");

      // Verify TOCTOU protection: The `lookup` function must return the EXACT IP that was validated (8.8.8.8)
      expect(capturedLookup).toBeDefined();
      const lookupCb = jest.fn();
      capturedLookup("public.example.com", {}, lookupCb);
      expect(lookupCb).toHaveBeenCalledWith(null, "8.8.8.8", 4);
    });

    it("rejects redirects manually", async () => {
      (dns.resolve4 as unknown as jest.Mock).mockImplementation((host, cb) =>
        cb(null, ["8.8.8.8"]),
      );
      (dns.resolve6 as unknown as jest.Mock).mockImplementation((host, cb) =>
        cb(new Error("ENOTFOUND")),
      );

      const mockReq = {
        on: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
        destroy: jest.fn(),
      };

      (http.request as unknown as jest.Mock).mockImplementation(
        (options, cb) => {
          const mockRes = {
            statusCode: 301, // Redirect
            headers: { location: "http://169.254.169.254/latest/meta-data/" },
            on: jest.fn(),
          };
          setTimeout(() => cb(mockRes), 0);
          return mockReq;
        },
      );

      await expect(
        safeWebhookRequest({ url: "http://redirect.example.com" }),
      ).rejects.toThrow("Redirects are not allowed");
      expect(mockReq.destroy).toHaveBeenCalled(); // Ensure request is terminated
    });

    it("enforces maximum response size", async () => {
      (dns.resolve4 as unknown as jest.Mock).mockImplementation((host, cb) =>
        cb(null, ["8.8.8.8"]),
      );
      (dns.resolve6 as unknown as jest.Mock).mockImplementation((host, cb) =>
        cb(new Error("ENOTFOUND")),
      );

      const mockReq = {
        on: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
        destroy: jest.fn(),
      };

      (http.request as unknown as jest.Mock).mockImplementation(
        (options, cb) => {
          const mockRes = {
            statusCode: 200,
            headers: {},
            on: (event: string, handler: any) => {
              if (event === "data") {
                // Send a chunk larger than max limit
                handler(Buffer.alloc(1025 * 1024)); // 1MB + 1KB
              }
            },
          };
          setTimeout(() => cb(mockRes), 0);
          return mockReq;
        },
      );

      await expect(
        safeWebhookRequest({ url: "http://large.example.com" }),
      ).rejects.toThrow("Response exceeded maximum allowed size");
      expect(mockReq.destroy).toHaveBeenCalled();
    });
  });
});
