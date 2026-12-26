import { test, expect } from "@playwright/test";

test("homepage hero: heading, stats, CTAs and interactive showcase", async ({ page }) => {
  await page.goto("/");
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText(/Learn by Doing\.\s*Build with Confidence\./);
  await expect(page.getByText("Master website development through interactive lessons, real development tools and guided projects.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Start Learning" })).toHaveAttribute("href", "/sign-up");
  for (const [value, label] of [["10", "Learning stages"], ["19", "PBL milestones"], ["11", "Development studios"]]) {
    await expect(page.locator("dl div").filter({ hasText: label })).toContainText(value);
  }
  const showcase = page.getByTestId("hero-showcase");
  await expect(showcase.getByText("My first website").first()).toBeVisible();
  await showcase.getByRole("tab", { name: "Database" }).click();
  await expect(showcase.getByRole("tab", { name: "Database" })).toHaveAttribute("aria-selected", "true");
  await expect(showcase.getByRole("cell", { name: "Aina Rahman" })).toBeVisible();
  await showcase.getByRole("tab", { name: "Database" }).press("ArrowRight");
  await expect(showcase.getByRole("tab", { name: "Code" })).toBeFocused();
  await showcase.getByRole("tab", { name: "Design" }).click();
  await expect(showcase.getByRole("img", { name: /Flowchart/ })).toBeVisible();
  await page.getByRole("link", { name: "Explore Workspace" }).click();
  await expect(page).toHaveURL(/\/playground$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every studio you need");
});

test("all ten stages are reachable and include a knowledge check", async ({ page }) => {
  await page.goto("/learning-path");
  const stageLinks = page.locator('a[href^="/learning-path/"]').filter({ hasText: "Open stage" });
  await expect(stageLinks).toHaveCount(10);
  await page.goto("/learning-path/frontend-development");
  await page.getByRole("tab", { name: "Validate" }).click();
  await expect(page.getByRole("heading", { name: "Knowledge check" })).toBeVisible();
  await expect(page.getByRole("link", { name: "React" }).first()).toBeVisible();
});

test("tool library search, filter and compare", async ({ page }) => {
  await page.goto("/tools");
  await page.getByLabel("Search tools").fill("postgres");
  await expect(page.getByRole("link", { name: "PostgreSQL", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Compare" }).first().click();
  await expect(page.getByText(/Compare 1 tool/)).toBeVisible();
  await page.goto("/tools/selection");
  await expect(page.getByRole("table")).toContainText("Google AI Studio");
});

test("mobile navigation opens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Projects", exact: true })).toBeVisible();
});

test("registration and login forms are reachable and accessible", async ({ page }) => {
  await page.goto("/sign-up");
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
});
