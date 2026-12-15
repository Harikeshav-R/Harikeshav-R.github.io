import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "@playwright/test";
import { htmlFiles, pagePathOf } from "./lib/links.mjs";
import { serve } from "./lib/serve.mjs";

const dist = path.resolve("dist");
const server = await serve(dist);
const browser = await chromium.launch();
const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
let failures = 0;

const report = (where, violations) => {
  for (const v of violations) {
    failures += 1;
    console.error(`\n[${where}] ${v.id}: ${v.help}`);
    for (const n of v.nodes.slice(0, 3)) console.error(`  ${n.target.join(" ")}\n  ${n.failureSummary?.split("\n").join("\n  ")}`);
  }
};

try {
  const pages = (await htmlFiles(dist)).map((f) => pagePathOf(dist, f));
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce", viewport: { width: 1365, height: 900 } });
    const page = await ctx.newPage();
    for (const p of pages) {
      await page.goto(server.url + p, { waitUntil: "networkidle" });
      const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
      report(`${scheme} ${p}`, violations);
    }
    // The search dialog, open with results.
    await page.goto(server.url + "/", { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox").fill("gpu");
    await page.getByRole("option").first().waitFor();
    const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
    report(`${scheme} search dialog`, violations);
    await ctx.close();
  }
  console.log(`axe: ${pages.length} pages x 2 color schemes, plus the search dialog`);
} finally {
  await browser.close();
  await server.close();
}
if (failures > 0) {
  console.error(`\n${failures} accessibility violation(s)`);
  process.exit(1);
}
console.log("axe: no violations");
