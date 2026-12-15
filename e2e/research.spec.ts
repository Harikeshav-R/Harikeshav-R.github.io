import { readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

const hasUpdates = readdirSync("src/content/updates", { recursive: true }).some((f) => String(f).endsWith(".mdx"));

test("research index lists the four threads", async ({ page }) => {
  await page.goto("/research/");
  await expect(page.getByRole("heading", { level: 1, name: "Research" })).toBeVisible();
  await expect(page.locator('section[aria-labelledby="h-threads"] .row')).toHaveCount(4);
});

test("a thread page shows its summary, people and tools", async ({ page }) => {
  await page.goto("/research/tum/");
  await expect(page.getByRole("heading", { level: 1, name: "GPU TLB characterization" })).toBeVisible();
  await expect(page.locator(".deck")).toContainText("TU Munich");
  await expect(page.locator(".prose")).toContainText("pointers");
  await expect(page.locator(".built")).toContainText("CUDA");
});

test.describe("launch state (no updates yet)", () => {
  test.skip(hasUpdates, "updates exist");
  test("shows intentional empty states", async ({ page }) => {
    await page.goto("/research/");
    await expect(page.getByText("No updates yet.")).toBeVisible();
    await page.goto("/research/epfl/");
    await expect(page.getByText("No updates yet.")).toBeVisible();
    await page.goto("/");
    await expect(page.getByText("since Oct 2026")).toHaveCount(2);
  });
});
