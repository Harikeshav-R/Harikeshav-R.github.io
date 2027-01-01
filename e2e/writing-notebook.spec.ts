import { readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

const has = (dir: string) => readdirSync(dir).some((f) => f.endsWith(".mdx"));

test.describe("launch state", () => {
  test.skip(has("src/content/writing"), "posts exist");
  test("Writing shows an intentional empty state with the feed link", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Writing" })).toHaveCount(0);
    await page.goto("/writing/");
    await expect(page.getByRole("heading", { level: 1, name: "Writing" })).toBeVisible();
    await expect(page.getByText("The first post is coming soon.")).toBeVisible();
    await expect(page.getByRole("link", { name: "RSS" }).first()).toHaveAttribute("href", "/rss.xml");
  });
});

test.describe("notebook launch state", () => {
  test.skip(has("src/content/notebook"), "notes exist");
  test("Notebook shows an intentional empty state", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Notebook" })).toHaveCount(0);
    await page.goto("/notebook/");
    await expect(page.getByRole("heading", { level: 1, name: "Notebook" })).toBeVisible();
    await expect(page.getByText("Nothing here yet.")).toBeVisible();
  });
});
