import { expect, test } from "@playwright/test";

test("building index lists the five projects", async ({ page }) => {
  await page.goto("/building/");
  await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
  await expect(page.locator(".row")).toHaveCount(5);
});

test("a project page shows title, facts, prose, figure and stack", async ({ page }) => {
  await page.goto("/building/leap/");
  await expect(page.getByRole("heading", { level: 1, name: "LEAP" })).toBeVisible();
  await expect(page.locator(".facts")).toContainText("4× smaller footprint with INT8");
  await expect(page.locator(".prose")).toContainText("pipeline parallelism");
  await expect(page.locator("figure svg")).toBeVisible();
  await expect(page.locator("figcaption")).toContainText("Figure 1.");
  await expect(page.locator("figcaption")).toHaveCSS("font-style", "italic");
  await expect(page.locator(".built")).toContainText("C++20");
  await expect(page.locator(".back")).toHaveAttribute("href", "/building/");
});

test("project art shows on screen, is dropped in print, and facts stay in the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/building/leap/");
  await expect(page.locator(".mast-art svg").first()).toBeVisible();
  expect((await page.locator(".facts").boundingBox())!.x).toBeGreaterThanOrEqual(0);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".mast-art")).toBeHidden();
});

test("a project without a diagram has no figure", async ({ page }) => {
  await page.goto("/building/rssi-prediction/");
  await expect(page.getByRole("heading", { level: 1, name: "RSSI Prediction" })).toBeVisible();
  await expect(page.locator("figure")).toHaveCount(0);
});

test("the home row title and the page title share a view-transition name", async ({ page }) => {
  await page.goto("/");
  const row = await page.getByRole("link", { name: /^LEAP/ }).locator(".t").evaluate((el) => (el as HTMLElement).style.viewTransitionName);
  await page.goto("/building/leap/");
  const h1 = await page.locator("h1").evaluate((el) => (el as HTMLElement).style.viewTransitionName);
  expect(row).toBe("t-leap");
  expect(h1).toBe(row);
});
