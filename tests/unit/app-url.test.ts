import { describe, expect, it } from "vitest";
import { trustedAppUrl } from "@/lib/app-url";

describe("trustedAppUrl", () => {
  const prod = { NODE_ENV: "production" };
  it("uses APP_URL, then the Vercel deployment, then localhost", () => {
    expect(trustedAppUrl({ ...prod, APP_URL: "https://app.example.com/" })).toBe("https://app.example.com");
    expect(trustedAppUrl({ ...prod, VERCEL_URL: "preview.vercel.app" })).toBe("https://preview.vercel.app");
    expect(trustedAppUrl({})).toBe("http://localhost:3000");
  });
  it("allows http in production only on this computer", () => {
    expect(trustedAppUrl({ ...prod, APP_URL: "http://localhost:3000" })).toBe("http://localhost:3000");
    expect(trustedAppUrl({ ...prod, APP_URL: "http://127.0.0.1:3000" })).toBe("http://127.0.0.1:3000");
    expect(trustedAppUrl({ ...prod, APP_URL: "http://app.example.com" })).toBeNull();
    expect(trustedAppUrl({ ...prod, APP_URL: "http://localhost.evil.com" })).toBeNull();
  });
  it("refuses unsafe or broken values instead of throwing", () => {
    for (const APP_URL of ["not a url", "javascript:alert(1)", "https://user:pw@example.com", "https://example.com/?next=x", "https://example.com/#x"]) {
      expect(trustedAppUrl({ APP_URL })).toBeNull();
    }
  });
});
