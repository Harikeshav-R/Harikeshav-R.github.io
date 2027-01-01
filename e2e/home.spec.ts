import { expect, test } from "@playwright/test";

test.describe("home", () => {
  test("shows the masthead, lede and sections with their rows", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Harikeshav Rameshkumar" })).toBeVisible();
    await expect(page.locator(".lede")).toContainText("I build systems for training and inference.");
    await expect(page.getByRole("radio", { name: /GPU/ })).toBeChecked();
    await expect(page.getByRole("navigation", { name: "GPU navigation" })).toBeInViewport({ ratio: 0.9 });
    await expect(page.locator('section[aria-labelledby="h-building"] .row')).toHaveCount(4);
    await expect(page.locator('section[aria-labelledby="h-research"] .row')).toHaveCount(4);
    for (const name of ["Writing", "Notebook"]) {
      await expect(page.getByRole("contentinfo").getByRole("link", { name })).toBeVisible();
    }
  });

  test("custom cursor changes shape over links, rows and text", async ({ page }) => {
    await page.goto("/");
    const cur = page.locator("#cur");
    await page.mouse.move(600, 400);
    await expect(cur).toHaveClass(/\bon\b/);
    await expect(page.locator("html")).toHaveClass(/has-cursor/);
    await page.mouse.move(650, 450);
    await expect(cur).toHaveCSS("transform", "matrix(1, 0, 0, 1, 650, 450)");
    await page.getByRole("link", { name: "GitHub" }).first().hover();
    await expect(cur).toHaveClass(/\blink\b/);
    // Scrolling back from the footer also moves the intro through its parallax offset.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.locator(".lede").hover();
    await expect(cur).toHaveClass(/\btext\b/);
    await page.getByRole("link", { name: /^LEAP/ }).hover();
    await expect(cur).toHaveClass(/\brow\b/);
  });

  test("turning on reduced motion tears down active motion", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(600, 400);
    await expect(page.locator("#cur")).toHaveClass(/\bon\b/);
    await expect(page.locator("html")).toHaveClass(/has-cursor/);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("#cur")).toHaveCount(0);
    await expect(page.locator("#preview")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/has-cursor/);
    await page.mouse.move(500, 350);
    await expect(page.locator("html")).not.toHaveClass(/has-cursor/);
  });

  test("the native cursor comes back when the pointer leaves the window", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(600, 400);
    await expect(page.locator("html")).toHaveClass(/has-cursor/);
    await page.evaluate(() => document.documentElement.dispatchEvent(new PointerEvent("pointerleave")));
    await expect(page.locator("html")).not.toHaveClass(/has-cursor/);
  });

  test("hovering a project row shows a preview with its diagram and stat", async ({ page }) => {
    await page.goto("/");
    const project = page.getByRole("link", { name: /^LEAP/ });
    // Scrolling dismisses previews; finish scrolling before moving the pointer.
    await project.scrollIntoViewIfNeeded();
    await project.hover();
    const pv = page.locator("#preview");
    await expect(pv).toHaveClass(/\bon\b/);
    await expect(pv.locator("svg")).toBeVisible();
    await expect(pv.locator(".stat")).toContainText("20/9/3");
  });

  test("wheel scrolling remains native and keeps scroll-linked drift", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(300, 300);
    const wheelEvent = page.evaluate(() => {
      const { promise, resolve } = Promise.withResolvers<boolean>();
      addEventListener("wheel", (event) => resolve(event.defaultPrevented), { once: true });
      return promise;
    });
    await page.mouse.wheel(0, 300);
    expect(await wheelEvent).toBe(false);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
    await expect.poll(() => page.locator(".cover [data-drift]").evaluate(el => getComputedStyle(el).translate)).not.toBe("none");
    const title = await page.locator("h1").boundingBox();
    const lede = await page.locator(".lede").boundingBox();
    expect(title!.y + title!.height).toBeLessThan(lede!.y);
  });

  test("section rules draw in when their heading is on screen", async ({ page }) => {
    await page.goto("/");
    const rule = page.locator('section[aria-labelledby="h-building"] .fill');
    await rule.scrollIntoViewIfNeeded();
    await expect(rule).toHaveClass(/\bin\b/);
  });

  test("no horizontal scroll at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe("reduced motion", () => {
  test("GPU destinations remain keyboard accessible", async ({ page }) => {
    await page.goto("/");
    const gpu = page.getByRole("navigation", { name: "GPU navigation" });
    for (const [name, href] of [["Projects", "/building/"], ["Research", "/research/"], ["CV", "/cv/"]]) {
      const link = gpu.getByRole("link", { name });
      await link.focus();
      await expect(link).toBeFocused();
      await expect(gpu.locator(".cooler .layer").first()).toHaveCSS("translate", "none");
      await expect(link).toHaveAttribute("href", href);
    }
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/cv\/$/);
  });
  test.use({ reducedMotion: "reduce" });
  test("turns off the cursor, preview, scroll effects and animations", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(600, 400);
    await expect(page.locator("#cur")).toHaveCount(0);
    await expect(page.locator("#preview")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/has-cursor/);
    const fill = await page.locator('section[aria-labelledby="h-building"] .fill').evaluate((el) => getComputedStyle(el).transform);
    expect(fill).toBe("none");
    const anim = await page.locator(".lede").evaluate((el) => getComputedStyle(el).animationName);
    expect(anim).toBe("none");
  });
});

test.describe("illustrated index without scripts", () => {
  test.use({ javaScriptEnabled: false });
  test("arrow keys switch the drawing and its destination together", async ({ page }) => {
    await page.goto("/");
    const gpu = page.getByRole("navigation", { name: "GPU navigation" });
    await page.getByRole("radio", { name: /GPU/ }).focus();
    for (const href of ["/building/leap/", "/research/epfl/"]) {
      await page.keyboard.press("ArrowRight");
      await expect(gpu).toBeHidden();
      await expect(page.locator(".story:visible a")).toHaveAttribute("href", href);
    }
    await page.keyboard.press("ArrowRight");
    await expect(gpu).toBeVisible();
  });
});

test.describe("touch", () => {
  test("one tap opens the GPU research destination", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "GPU navigation" }).getByRole("link", { name: "Research" }).tap();
    await expect(page).toHaveURL(/\/research\/$/);
  });
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("has no custom cursor or preview", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#cur")).toHaveCount(0);
    await expect(page.locator("#preview")).toHaveCount(0);
  });
});
