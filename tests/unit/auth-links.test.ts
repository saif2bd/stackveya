import { describe, expect, it } from "vitest";
import { linkErrorMessage, linkFailurePath, parseEmailLink } from "@/lib/auth-links";

const hash = "pkce_0123456789abcdef0123456789abcdef";

describe("auth email links", () => {
  it("accepts reset and confirmation links", () => {
    expect(parseEmailLink(hash, "recovery")).toEqual({ tokenHash: hash, type: "recovery" });
    expect(parseEmailLink(hash, "email")).toEqual({ tokenHash: hash, type: "email" });
  });
  it("refuses other types and malformed tokens", () => {
    for (const type of ["invite", "magiclink", "", null, undefined, ["recovery"]]) expect(parseEmailLink(hash, type)).toBeNull();
    for (const token of ["", "short", "a b".repeat(10), "<script>alert(1)</script>", "x".repeat(300), null, undefined, [hash]]) expect(parseEmailLink(token, "email")).toBeNull();
  });
  it("sends failed links to a page that can help, with a known message", () => {
    expect(linkFailurePath(true, "pkce_code_verifier_not_found")).toBe("/forgot-password?error=reset-browser");
    expect(linkFailurePath(true, "bad_code_verifier")).toBe("/forgot-password?error=reset-browser");
    expect(linkFailurePath(true, "otp_expired")).toBe("/forgot-password?error=reset-expired");
    expect(linkFailurePath(false, "pkce_code_verifier_not_found")).toBe("/sign-in?error=confirm-browser");
    expect(linkFailurePath(false)).toBe("/sign-in?error=confirm-expired");
    for (const recovery of [true, false]) for (const code of ["bad_code_verifier", undefined]) {
      expect(linkErrorMessage(new URL(linkFailurePath(recovery, code), "https://x.test").searchParams.get("error"))).toBeTruthy();
    }
  });
  it("never shows text taken from the address", () => {
    for (const code of ["Call this number", "toString", "__proto__", undefined, ["reset-expired"]]) expect(linkErrorMessage(code)).toBeUndefined();
  });
});
