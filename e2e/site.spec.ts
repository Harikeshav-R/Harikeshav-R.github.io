import path from "node:path";
import { expect, test } from "@playwright/test";
import { htmlFiles, pagePathOf } from "../scripts/lib/links.mjs";

const routes = async () => {
  const dist = path.resolve("dist");
  return (await htmlFiles(dist)).map((f) => pagePathOf(dist, f)).filter((p) => p !== "/404.html");
};

test("no page scrolls horizontally at 320px and each has exactly one h1", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const p of await routes()) {
    await page.goto(p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${p} overflows`).toBe(true);
    await expect(page.locator("h1"), p).toHaveCount(1);
  }
});

test("the skip link is the first tab stop and focus is always visible", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
  expect(outline).not.toBe("none");
});

test("the current section is marked in the navigation", async ({ page }) => {
  for (const [p, name] of [["/building/", "Projects"], ["/research/epfl/", "Research"], ["/cv/", "CV"]] as const) {
    await page.goto(p);
    await expect(page.locator('nav[aria-label="Primary"] a[aria-current="page"]')).toHaveText(name);
  }
});

test("the 404 page keeps the layout", async ({ page }) => {
  const res = await page.goto("/definitely-not-here/");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
});
