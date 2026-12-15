import { expect, test } from "@playwright/test";

test("Ctrl+K opens search, typing filters, Enter navigates", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search" });
  await expect(dialog).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/modal-open/);
  await page.getByRole("combobox", { name: "Search the site" }).fill("leap");
  await expect(page.getByRole("option").first()).toContainText("LEAP");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/building\/leap\/$/);
});

test("slash opens search and Escape closes it, restoring the native cursor", async ({ page }) => {
  await page.goto("/");
  await page.mouse.move(500, 400);
  await expect(page.locator("html")).toHaveClass(/has-cursor/);
  await page.keyboard.press("/");
  await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
  await expect(page.locator("#cur i")).toBeHidden();
  expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toBe("auto");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Search" })).toBeHidden();
  await expect(page.locator("html")).not.toHaveClass(/modal-open/);
  await expect(page.locator("#cur i")).toBeVisible();
});

test("the header Search button opens it and focus returns to the button on close", async ({ page }) => {
  await page.goto("/cv/");
  const button = page.getByRole("button", { name: "Search" });
  await button.click();
  await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});

test("an empty query lists pages and actions, including Download CV", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("option")).not.toHaveCount(0);
  await page.getByRole("combobox").fill("cv");
  await expect(page.getByRole("option", { name: /Download CV/ })).toBeVisible();
});

test("finds a research thread by lab and shows a message when nothing matches", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox");
  await box.fill("tum");
  await expect(page.getByRole("option").first()).toContainText("GPU TLB characterization");
  await box.fill("zzzzqqq");
  await expect(page.getByText("No matches.")).toBeVisible();
});

test("arrow keys move the active option", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox");
  await box.fill("gpu");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option").nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
});

test("typing a slash into the field does not reopen or break anything", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("a/b");
  await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
});
