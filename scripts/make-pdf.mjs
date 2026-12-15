import { copyFile, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import { serve } from "./lib/serve.mjs";

const SITE = "https://harikeshav.me";
const dist = path.resolve("dist");
const cv = path.join(dist, "CV.pdf");

const server = await serve(dist);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.emulateMedia({ media: "print", colorScheme: "light", reducedMotion: "reduce" });
  await page.goto(`${server.url}/cv/`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  // Links in the PDF must point at the real site, not the local server.
  await page.evaluate((origin) => {
    for (const a of document.querySelectorAll("a[href]")) {
      const u = new URL(a.getAttribute("href"), location.href);
      if (u.origin === location.origin) a.href = origin + u.pathname + u.search + u.hash;
    }
  }, SITE);

  const facts = await page.evaluate(() => ({
    name: document.querySelector("h1")?.textContent ?? "",
    roles: document.querySelectorAll(".role").length,
    hidden: [...document.querySelectorAll("main *")].filter((el) => getComputedStyle(el).opacity === "0").length,
  }));
  if (!facts.name.includes("Harikeshav") || facts.roles < 5 || facts.hidden > 0) {
    throw new Error(`CV page is not print-ready: ${JSON.stringify(facts)}`);
  }

  await page.pdf({ path: cv, format: "Letter", printBackground: true, preferCSSPageSize: true });
} finally {
  await browser.close();
  await server.close();
}

const bytes = await readFile(cv);
if (bytes.subarray(0, 5).toString() !== "%PDF-") throw new Error("dist/CV.pdf is not a PDF");
if (bytes.length < 5000) throw new Error(`dist/CV.pdf is suspiciously small (${bytes.length} bytes)`);
if (bytes.includes("127.0.0.1")) throw new Error("dist/CV.pdf contains links to the local server");

await copyFile(cv, path.join(dist, "Resume.pdf"));
const { size } = await stat(path.join(dist, "Resume.pdf"));
console.log(`Wrote dist/CV.pdf and dist/Resume.pdf (${size} bytes each)`);
