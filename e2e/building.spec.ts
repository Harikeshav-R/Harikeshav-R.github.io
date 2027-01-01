import { expect, test } from "@playwright/test";

test("building index lists the current projects", async ({ page }) => {
  await page.goto("/building/");
  await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
  await expect(page.locator(".row .t")).toHaveText(["Penumbra-FHE", "LEAP", "Understudy", "Distill"]);
});

for (const repo of ["LEAP", "Understudy", "Penumbra-FHE", "Distill"]) {
  test(`${repo} links directly to its source`, async ({ page }) => {
    await page.goto(`/building/${repo.toLowerCase()}/`);
    await expect(page.getByRole("link", { name: `View ${repo} on GitHub` })).toHaveAttribute("href", `https://github.com/Harikeshav-R/${repo}`);
  });
}

test("a project page shows title, facts, prose, figure and stack", async ({ page }) => {
  await page.goto("/building/leap/");
  await expect(page.getByRole("heading", { level: 1, name: "LEAP" })).toBeVisible();
  await expect(page.locator(".facts")).toContainText("20 / 9 / 3");
  await expect(page.locator(".prose")).toContainText("pipeline parallelism");
  const ring = page.locator("figure").filter({ has: page.locator("leap-experiment") });
  await expect(ring.locator("svg")).toBeVisible();
  await expect(ring.locator("figcaption")).toContainText("32 layers");
  await expect(ring.locator("figcaption")).toHaveCSS("font-style", "normal");
  await expect(page.locator(".built")).toContainText("C++20");
  await expect(page.getByRole("link", { name: "← Projects" })).toHaveAttribute("href", "/building/");
});

test("project art shows on screen, is dropped in print, and facts stay in the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/building/leap/");
  await expect(page.locator(".mast-art svg").first()).toBeVisible();
  expect((await page.locator(".facts").boundingBox())!.x).toBeGreaterThanOrEqual(0);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".mast-art")).toBeHidden();
});

test("LEAP returns activations for generation but not early prompt tokens", async ({ page }) => {
  await page.goto("/building/leap/");
  const next = page.getByRole("button", { name: "Next hop" });
  const status = page.locator("leap-experiment [role=status]");
  await next.click();
  await expect(status).toContainText("Linux VM runs layers 20–28");
  await next.click();
  await expect(status).toContainText("returns the result");
  await page.getByRole("radio", { name: /early prompt/ }).check();
  await expect(status).toContainText("Nothing goes back");
  await next.click();
  await expect(status).toContainText("MacBook runs layers 0–19");
});

test("moving a layer boundary keeps all three devices populated and clears the cache", async ({ page }) => {
  await page.goto("/building/leap/");
  const balance = page.locator("layer-balance");
  const status = balance.getByRole("status");
  await balance.getByRole("button", { name: /LEAP:/ }).click();
  await expect(status).toContainText("20 / 9 / 3");
  await expect(status).toContainText("cleared the key-value cache");
  await balance.getByRole("button", { name: "Read the prompt again" }).click();
  await expect(status).toContainText("cache is full");
  await balance.getByRole("slider", { name: /First cut/ }).fill("16");
  await balance.getByRole("slider", { name: /Second cut/ }).fill("28");
  await expect(status).toContainText("Linux VM and Pi 3B+ set the pace");
  await balance.getByRole("slider", { name: /First cut/ }).press("End");
  await expect(status).toContainText("30 / 1 / 1");
  await balance.getByRole("slider", { name: /Second cut/ }).press("Home");
  await expect(status).toContainText("1 / 1 / 30");
});

test("Understudy sends a close race to a human instead of clearing the fastest fix", async ({ page }) => {
  await page.goto("/building/understudy/");
  const race = page.getByRole("figure").filter({ has: page.getByRole("radio", { name: "108 seconds" }) });
  const result = race.getByRole("status");
  const restartScore = race.getByText(/^0\.(15|29)$/).filter({ visible: true });
  await expect(result).toHaveText(/Rollback wins.*0\.20/, { useInnerText: true });
  await race.getByRole("radio", { name: "45 seconds" }).check();
  await expect(result.locator("strong:visible")).toHaveText([/Too close/]);
  await expect(result).toHaveText(/0\.06.*on-call/, { useInnerText: true });
  await expect(restartScore).toHaveText(["0.15"]);
  await race.getByRole("radio", { name: "108 seconds" }).check();
  await expect(restartScore).toHaveText(["0.29"]);
  await expect(result.locator("strong:visible")).toHaveText([/Rollback wins/]);
});

test("Understudy distinguishes a forbidden rollback from missing history", async ({ page }) => {
  await page.goto("/building/understudy/");
  const timeline = page.getByRole("figure").filter({ has: page.getByRole("radio", { name: "History missing" }) });
  for (const [choice, verdict] of [
    ["09:00", /VETO.*before/],
    ["10:00", /VETO.*itself/],
    ["11:00", /PASS.*after/],
    ["History missing", /UNCERTAIN.*on-call/],
    ["11:00", /PASS.*after/],
  ] as const) {
    await timeline.getByRole("radio", { name: choice }).check();
    await expect(timeline.getByRole("status").locator("span:visible")).toHaveText([verdict]);
  }
});

test("Distill pins protect words but cannot rescue a dropped chunk", async ({ page }) => {
  await page.goto("/building/distill/");
  const output = page.locator("distill-experiment output");
  await expect(output).not.toContainText("0");
  await page.getByLabel("Pin digits").check();
  await page.getByLabel("Pin punctuation and brackets").check();
  await expect(output).toContainText("return 0");
  await expect(output).toContainText("2 coffees");
  await expect(output).toContainText("def total(items):");
  await expect(output).not.toContainText("else None");
  await page.getByLabel(/Tier 1:/).check();
  await expect(output).not.toContainText("coffees");
  await page.getByLabel(/Tier 2:/).uncheck();
  await expect(output).toContainText("else None");
});

test("Distill's timing comparison distinguishes break-even from a slowdown", async ({ page }) => {
  await page.goto("/building/distill/");
  const slider = page.getByRole("slider", { name: "Compression time" });
  const result = page.locator("compression-time output");
  await expect(result).toContainText("4.46 s faster");
  await slider.press("End");
  await expect(result).toContainText("slower");
  await page.getByRole("button", { name: "Break-even" }).click();
  await expect(result).toContainText("12.06 s total · no time saved");
  await page.getByRole("button", { name: "Measured run" }).click();
  await expect(result).toContainText("7.60 s total");
});

test("Penumbra keeps the secret key on the client through evaluation", async ({ page }) => {
  await page.goto("/building/penumbra-fhe/");
  await page.getByRole("radio", { name: "Evaluate" }).check();
  await expect(page.getByText(/The server computes 2x/)).toBeVisible();
  await expect(page.getByText("nothing crosses", { exact: true })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("The client receives c(7)")).toBeVisible();
});

test("Penumbra shows label disagreements and distinguishes unsupported workloads", async ({ page }) => {
  await page.goto("/building/penumbra-fhe/");
  const result = page.locator("figure table:visible");
  await expect(result).toContainText("0.326 s");
  await page.getByRole("button", { name: "CNN", exact: true }).click();
  await expect(result).toContainText("3.89%");
  await page.getByRole("button", { name: "Branching" }).click();
  await expect(result).toContainText("80.28%");
  await page.getByRole("button", { name: "Tree", exact: true }).click();
  await expect(result).toContainText("Unsupported");
});

test("the home row title and the page title share a view-transition name", async ({ page }) => {
  await page.goto("/");
  const row = await page.getByRole("link", { name: /^LEAP/ }).locator(".t").evaluate((el) => (el as HTMLElement).style.viewTransitionName);
  await page.goto("/building/leap/");
  const h1 = await page.locator("h1").evaluate((el) => (el as HTMLElement).style.viewTransitionName);
  expect(row).toBe("t-leap");
  expect(h1).toBe(row);
});
