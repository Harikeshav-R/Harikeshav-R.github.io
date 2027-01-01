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

test("search prevents background scrolling until it closes", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
  await page.mouse.move(10, 10);
  await page.mouse.wheel(0, 300);
  await expect(page.locator("html")).toHaveCSS("overflow", "hidden");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.keyboard.press("Escape");
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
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
  await expect(page.getByRole("option").nth(1)).toContainText(/GPU/i);
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option").nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
});

test("slash shortcuts respect modifiers and typing inside search", async ({ page }) => {
  await page.goto("/");
  const dialog = page.getByRole("dialog", { name: "Search" });
  await page.keyboard.press("Control+/");
  await expect(dialog).toBeHidden();
  await page.keyboard.press("/");
  await expect(dialog).toBeVisible();
  const input = page.getByRole("combobox");
  await input.press("/");
  await expect(input).toHaveValue("/");
  await expect(dialog).toBeVisible();
});

for (const failure of ["network", "status", "json"] as const) {
  test(`search retries after ${failure} failure`, async ({ page }) => {
    await page.route("**/search.json", async (route) => {
      if (failure === "network") await route.abort();
      else if (failure === "status") await route.fulfill({ status: 503, body: "unavailable" });
      else await route.fulfill({ status: 200, body: "not json" });
    });
    await page.goto("/");
    await page.keyboard.press("Control+k");
    await expect(page.getByText("Search is unavailable. Try again.")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.unroute("**/search.json");
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("option", { name: /Home/ })).toBeVisible();
  });
}

test("opening a same-page CV section closes search", async ({ page }) => {
  await page.goto("/cv/");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("skills");
  await expect(page.getByRole("option").first()).toContainText("Skills");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/cv\/#skills$/);
  await expect(page.getByRole("dialog", { name: "Search" })).toBeHidden();
  await expect(page.locator("html")).not.toHaveClass(/modal-open/);
});

test("Download CV starts a PDF download", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("download cv");
  await expect(page.getByRole("option").first()).toContainText("Download CV");
  const download = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  expect((await download).suggestedFilename()).toBe("CV.pdf");
});
