import { test, expect } from "@playwright/test";

const token = "pkce_0123456789abcdef0123456789abcdef";

test("email links open a page with a button, in any browser", async ({ page }) => {
  await page.goto(`/auth/callback?next=%2Freset-password&token_hash=${token}&type=recovery`);
  await expect(page).toHaveURL(/\/auth\/confirm\?/);
  await expect(page.getByRole("button", { name: "Choose a new password" })).toBeVisible();
  await page.goto(`/auth/callback?token_hash=${token}&type=email`);
  await expect(page.getByRole("button", { name: "Confirm my email" })).toBeVisible();
});

test("links that cannot be used explain what to do next", async ({ page }) => {
  await page.goto("/auth/callback?next=%2Freset-password&error=access_denied&error_code=otp_expired");
  await expect(page).toHaveURL(/\/forgot-password/);
  await expect(page.getByText("This reset link has expired or was already used.")).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await page.goto("/auth/callback");
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByText("This confirmation link has expired or was already used.")).toBeVisible();
});
