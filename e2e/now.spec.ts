import { expect, test } from "@playwright/test";

test("/now lists the research threads and carries an updated line", async ({ page }) => {
  await page.goto("/now/");
  await expect(page.getByRole("heading", { level: 1, name: "Now" })).toBeVisible();
  await expect(page.locator(".deck")).toContainText(/Updated \w+ \d{4}\./);
  await expect(page.locator(".prose li")).toHaveCount(4);
  await expect(page.getByRole("link", { name: /GPU TLB characterization/ })).toHaveAttribute("href", "/research/tum/");
});
