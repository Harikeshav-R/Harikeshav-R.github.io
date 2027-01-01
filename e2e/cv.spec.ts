import { expect, test } from "@playwright/test";

test("sections appear in the required order", async ({ page }) => {
  await page.goto("/cv/");
  expect(await page.locator("main h2").allTextContents()).toEqual([
    "Industry experience", "Research", "Education", "Selected projects", "Awards", "Skills",
  ]);
});

test("industry and research are reverse-chronological", async ({ page }) => {
  await page.goto("/cv/");
  const industry = await page.locator("#industry .role h3").allTextContents();
  expect(industry[0]).toContain("GE Aerospace");
  expect(industry.at(-1)).toContain("Siage Solutions");
  const research = await page.locator("#research .role h3").allTextContents();
  expect(research[0]).toContain("Max Planck");
  expect(research.at(-1)).toContain("Indian Institute of Technology");
});

test("contact details are email, GitHub, LinkedIn and the site only", async ({ page }) => {
  await page.goto("/cv/");
  const head = page.locator(".cv-head");
  await expect(head.locator('a[href^="mailto:"]')).toHaveCount(1);
  await expect(head.locator('a[href^="https://github.com/"]')).toHaveCount(1);
  await expect(head.locator('a[href^="https://linkedin.com/"]')).toHaveCount(1);
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
  await expect(head).not.toContainText(/phone|address/i);
});

test("GPA and graduation date are present, awards have no project links, current projects are listed", async ({ page }) => {
  await page.goto("/cv/");
  await expect(page.locator("#education")).toContainText("3.9 / 4.0");
  await expect(page.locator("#education")).toContainText("May 2028");
  await expect(page.locator("#awards a")).toHaveCount(0);
  await expect(page.locator("#projects li a")).toHaveText(["Penumbra-FHE", "LEAP", "Understudy", "Distill"]);
});

test("offers the PDF download", async ({ page }) => {
  await page.goto("/cv/");
  await expect(page.getByRole("link", { name: "Download PDF" })).toHaveAttribute("href", "/CV.pdf");
});

test("everything on the page is visible when animations are off (what the PDF prints)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", media: "print" });
  await page.goto("/cv/");
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll("main *")].filter((el) => getComputedStyle(el).opacity === "0").length,
  );
  expect(hidden).toBe(0);
});
