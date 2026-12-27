import { test, expect } from "@playwright/test";

test("global search: keyboard shortcut, results, keyboard navigation", async ({ page }) => {
  await page.goto("/");
  const dialog = page.getByRole("dialog", { name: "Search StackVeya" });
  await expect(async () => { // the shortcut works once the page's scripts have loaded
    if (!(await dialog.isVisible())) await page.keyboard.press("ControlOrMeta+k");
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15000 });
  const box = dialog.getByRole("combobox");
  await expect(box).toBeFocused();
  await box.fill("diagram");
  await expect(dialog.getByRole("option").first()).toContainText("Diagram Studio");
  await box.fill("erd");
  await expect(dialog.getByRole("option").first()).toBeVisible();
  await box.fill("react");
  await expect(dialog.getByRole("option", { name: /React/ }).first()).toBeVisible();
  await box.fill("zzzz-no-such-thing");
  await expect(dialog.getByText(/No results/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Search StackVeya" }).click();
  await box.fill("database");
  await expect(box).toHaveAttribute("aria-activedescendant", /opt-0$/);
  await box.press("ArrowDown");
  await expect(box).toHaveAttribute("aria-activedescendant", /opt-1$/);
  await box.press("ArrowUp");
  await expect(box).toHaveAttribute("aria-activedescendant", /opt-0$/);
  await box.fill("database studio");
  await expect(dialog.getByRole("option").first()).toContainText("Database Studio");
  await box.press("Enter");
  await expect(page).toHaveURL(/\/playground\/sql$/);
});

test("search works on phones", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/learning-path");
  await page.getByRole("button", { name: "Search StackVeya" }).click();
  await page.getByRole("combobox").fill("stage 9");
  await page.getByRole("option").first().click();
  await expect(page).toHaveURL(/\/learning-path\/.+/);
});

test("About: Meet the Developers in the required order, with photos and university emails", async ({ page }) => {
  await page.goto("/about");
  const cards = page.getByTestId("developers").getByRole("listitem").filter({ has: page.getByRole("heading", { level: 3 }) });
  await expect(cards).toHaveCount(3);
  const names = ["Nay Paing Oo", "Mohammad Saiful Islam", "Khin Pwint Yati Maung"];
  const emails = ["naypaing.oo@student.aiu.edu.my", "msaiful.islam@student.aiu.edu.my", "pwintyati.maung@student.aiu.edu.my"];
  for (let i = 0; i < 3; i++) {
    const card = cards.nth(i);
    await expect(card.getByRole("heading", { level: 3 })).toHaveText(names[i]);
    await expect(card).toContainText("Bachelor of Computer Science Student");
    await expect(card).toContainText("Albukhary International University");
    await expect(card.getByRole("link", { name: emails[i] })).toHaveAttribute("href", `mailto:${emails[i]}`);
    const img = card.getByRole("img", { name: `Portrait of ${names[i]}` });
    await expect(img).toBeVisible();
    await img.scrollIntoViewIfNeeded(); // lazy-loaded: wait for the photo itself
    await expect.poll(() => img.evaluate(el => (el as HTMLImageElement).naturalWidth), { timeout: 15000 }).toBeGreaterThan(0);
  }
  await expect(page.getByText("gmail.com")).toHaveCount(0); // personal addresses stay hidden until confirmed
  // Equal three-column layout on desktop, stacked on phones
  // Cards slide in one after another, so wait until the row has settled before measuring.
  const measure = () => Promise.all([0, 1, 2].map(i => cards.nth(i).boundingBox()));
  await expect.poll(async () => { const b = await measure(); return Math.abs(b[0]!.y - b[2]!.y); }).toBeLessThan(2);
  const boxes = await measure();
  expect(Math.abs(boxes[0]!.width - boxes[1]!.width)).toBeLessThan(2);
  await page.setViewportSize({ width: 390, height: 844 });
  const stacked = await Promise.all([0, 1].map(i => cards.nth(i).boundingBox()));
  expect(stacked[1]!.y).toBeGreaterThan(stacked[0]!.y + stacked[0]!.height - 1);
});

test("signed-out visitors: save buttons ask to sign in; account and admin pages require sign-in", async ({ page }) => {
  await page.goto("/tools/react");
  await expect(page.getByRole("link", { name: "Sign in to save" })).toHaveAttribute("href", "/sign-in");
  const res = await page.request.post("/api/saved-resources", { data: { type: "tool", slug: "react" } });
  expect(res.status()).toBe(401);
  for (const path of ["/account", "/admin/users", "/admin/audit"]) {
    await page.goto(path);
    await expect(page).not.toHaveURL(new RegExp(`${path}$`));
  }
});
