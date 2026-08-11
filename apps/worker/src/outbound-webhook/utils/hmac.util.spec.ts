import { HmacUtil } from "./hmac.util";

describe("HmacUtil", () => {
  it("should generate a valid deterministic signature", () => {
    const payload = { event: "test", data: { id: 1 } };
    const secret = "whsec_live_test_secret";
    const timestamp = 1600000000;

    const signature = HmacUtil.generateSignature(payload, secret, timestamp);
    expect(signature).toMatch(/^t=\d+,v1=[a-f0-9]{64}$/);
    expect(signature.startsWith(`t=${timestamp},v1=`)).toBe(true);

    // Ensure it is strictly deterministic
    const signature2 = HmacUtil.generateSignature(payload, secret, timestamp);
    expect(signature).toEqual(signature2);
  });

  it("should produce different signatures for different timestamps", () => {
    const payload = { event: "test" };
    const secret = "whsec_live_test_secret";

    const sig1 = HmacUtil.generateSignature(payload, secret, 100);
    const sig2 = HmacUtil.generateSignature(payload, secret, 200);

    expect(sig1).not.toEqual(sig2);
  });

  it("should format JSON payload without arbitrary whitespace", () => {
    const payload = { a: 1, b: 2 };
    const secret = "test";
    const timestamp = 123;

    // If we passed a stringified payload with spaces, it would change the signature.
    // Our utility always stringifies exactly.
    const signature = HmacUtil.generateSignature(payload, secret, timestamp);

    // Verify it matches manual construction
    const crypto = require("crypto");
    const manualSig = crypto
      .createHmac("sha256", secret)
      .update(`${timestamp}.${JSON.stringify(payload)}`, "utf8")
      .digest("hex")
      .toLowerCase();

    expect(signature).toEqual(`t=${timestamp},v1=${manualSig}`);
  });
});
