import * as http from "http";
import * as https from "https";
import * as dns from "dns";
import { promisify } from "util";
import ipaddr from "ipaddr.js";

const resolve4 = promisify(dns.resolve4);
const resolve6 = promisify(dns.resolve6);

export interface SafeWebhookRequestOptions {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  maxResponseBytes?: number;
}

export interface SafeWebhookResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: string;
}

const DEFAULT_TIMEOUT_MS = 10000;
const MAX_RESPONSE_BYTES = 1024 * 1024; // 1 MB

export function isIpSafe(ipStr: string): boolean {
  try {
    const parsed = ipaddr.parse(ipStr);

    // Convert IPv4-mapped IPv6 back to IPv4 for strict checking
    const ip =
      parsed.kind() === "ipv6" && (parsed as ipaddr.IPv6).isIPv4MappedAddress()
        ? (parsed as ipaddr.IPv6).toIPv4Address()
        : parsed;

    const range = ip.range();

    if (range !== "unicast") {
      return false; // Rejects private, loopback, link-local, multicast, etc.
    }

    // Explicit safety check for well known private/local ranges not strictly caught by 'unicast' in all ipaddr versions
    if (ip.kind() === "ipv4") {
      const ipv4 = ip as ipaddr.IPv4;
      if (
        ipv4.match(ipaddr.parseCIDR("127.0.0.0/8")) ||
        ipv4.match(ipaddr.parseCIDR("10.0.0.0/8")) ||
        ipv4.match(ipaddr.parseCIDR("172.16.0.0/12")) ||
        ipv4.match(ipaddr.parseCIDR("192.168.0.0/16")) ||
        ipv4.match(ipaddr.parseCIDR("169.254.0.0/16")) ||
        ipv4.match(ipaddr.parseCIDR("0.0.0.0/8"))
      ) {
        return false;
      }
    } else {
      const ipv6 = ip as ipaddr.IPv6;
      if (
        ipv6.match(ipaddr.parseCIDR("::1/128")) ||
        ipv6.match(ipaddr.parseCIDR("fc00::/7")) || // unique-local
        ipv6.match(ipaddr.parseCIDR("fe80::/10")) // link-local
      ) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

export async function safeWebhookRequest(
  options: SafeWebhookRequestOptions,
): Promise<SafeWebhookResponse> {
  const {
    url: urlStr,
    method = "POST",
    headers = {},
    body,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxResponseBytes = MAX_RESPONSE_BYTES,
  } = options;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(urlStr);
  } catch (err) {
    throw new Error("Invalid URL format");
  }

  // 1. Validate Protocol
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("Unsupported protocol. Only HTTP and HTTPS are allowed.");
  }

  // 2. Validate Credentials
  if (parsedUrl.username || parsedUrl.password) {
    throw new Error("URLs containing embedded credentials are not allowed.");
  }

  // 3. Validate Port
  const port = parsedUrl.port;
  if (port && port !== "80" && port !== "443") {
    throw new Error(
      "Connections to non-standard ports are rejected. Only 80 and 443 are allowed.",
    );
  }

  // 4. DNS Resolution & Validation
  const hostname = parsedUrl.hostname;
  let resolvedIps: string[] = [];

  try {
    const [ipv4s, ipv6s] = await Promise.allSettled([
      resolve4(hostname),
      resolve6(hostname),
    ]);

    if (ipv4s.status === "fulfilled") resolvedIps.push(...ipv4s.value);
    if (ipv6s.status === "fulfilled") resolvedIps.push(...ipv6s.value);
  } catch (err) {
    throw new Error("DNS resolution failed");
  }

  if (resolvedIps.length === 0) {
    // If it's already an IP address, `resolve4/6` might fail or return nothing depending on OS/Node version.
    // We fall back to validating the hostname string itself if it parses as a valid IP.
    if (ipaddr.isValid(hostname)) {
      resolvedIps.push(hostname);
    } else {
      throw new Error("Could not resolve hostname to any IP addresses.");
    }
  }

  for (const ip of resolvedIps) {
    if (!isIpSafe(ip)) {
      throw new Error(
        `Hostname resolved to an unsafe internal IP address: ${ip}`,
      );
    }
  }

  // Pick one validated IP to strictly connect to (Prevent DNS TOCTOU)
  const safeIp = resolvedIps[0];
  if (!safeIp) {
    throw new Error("No safe IP available for connection.");
  }
  const family = ipaddr.parse(safeIp).kind() === "ipv6" ? 6 : 4;

  return new Promise((resolve, reject) => {
    const reqOptions: http.RequestOptions | https.RequestOptions = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (parsedUrl.protocol === "https:" ? 443 : 80),
      path: parsedUrl.pathname + parsedUrl.search,
      method,
      headers: {
        ...headers,
        // Prevent accidental overrides of vital headers
        Host: parsedUrl.host,
      },
      timeout: timeoutMs,
      // CRITICAL: Custom lookup forces the connection to use our strictly validated IP
      lookup: (hostname, options, callback) => {
        callback(null, safeIp, family);
      },
    };

    const client = parsedUrl.protocol === "https:" ? https : http;
    const req = client.request(reqOptions, (res) => {
      // 5. Redirect Protection
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400) {
        req.destroy();
        return reject(
          new Error("Redirects are not allowed for webhook delivery."),
        );
      }

      let responseBody = "";
      let bytesReceived = 0;

      res.on("data", (chunk) => {
        bytesReceived += chunk.length;
        if (bytesReceived > maxResponseBytes) {
          req.destroy();
          reject(
            new Error(
              `Response exceeded maximum allowed size of ${maxResponseBytes} bytes.`,
            ),
          );
          return;
        }
        responseBody += chunk.toString();
      });

      res.on("end", () => {
        resolve({
          status: res.statusCode || 0,
          headers: res.headers,
          body: responseBody,
        });
      });
    });

    req.on("timeout", () => {
      req.destroy();
      reject(new Error(`Request timed out after ${timeoutMs}ms.`));
    });

    req.on("error", (err) => {
      reject(err);
    });

    if (body) {
      req.write(body);
    }
    req.end();
  });
}
