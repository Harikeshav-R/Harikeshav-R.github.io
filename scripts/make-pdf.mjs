import { spawnSync } from "node:child_process";
import { copyFile, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import { serve } from "./lib/serve.mjs";

const SITE = "https://harikeshav.me";
const dist = path.resolve("dist");
const cv = path.join(dist, "CV.pdf");
const headings = ["Industry experience", "Research", "Education", "Selected projects", "Awards", "Skills"];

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

  const issues = await page.evaluate((required) => {
    const problems = [];
    const visible = (el) => {
      const style = getComputedStyle(el);
      if (!el.getClientRects().length || style.visibility === "hidden") return false;
      for (let node = el; node; node = node.parentElement) {
        if (getComputedStyle(node).opacity === "0") return false;
      }
      return true;
    };
    const actual = [...document.querySelectorAll("main h2")];
    for (const title of required) {
      const heading = actual.find((el) => el.textContent.trim() === title);
      if (!heading) problems.push(`missing heading: ${title}`);
      else if (!visible(heading)) problems.push(`hidden heading: ${title}`);
    }
    for (const el of document.querySelectorAll(".role, .cv-list li")) {
      if (!visible(el)) problems.push(`hidden content: ${el.textContent.trim().slice(0, 100)}`);
    }
    if (!document.querySelector("h1")?.textContent.includes("Harikeshav")) problems.push("missing CV name");
    if (document.querySelectorAll(".role").length < 5) problems.push("missing CV roles");
    return problems;
  }, headings);
  if (issues.length) throw new Error(`CV page is not print-ready: ${issues.join("; ")}`);

  await page.pdf({ path: cv, format: "Letter", printBackground: true, preferCSSPageSize: true });
} finally {
  await browser.close();
  await server.close();
}

const bytes = await readFile(cv);
if (bytes.subarray(0, 5).toString() !== "%PDF-") throw new Error("dist/CV.pdf is not a PDF");
if (bytes.length < 5000) throw new Error(`dist/CV.pdf is suspiciously small (${bytes.length} bytes)`);
if (bytes.includes("127.0.0.1")) throw new Error("dist/CV.pdf contains links to the local server");

const extracted = spawnSync("pdftotext", ["-layout", cv, "-"], { encoding: "utf8" });
if (extracted.error?.code === "ENOENT") {
  console.warn("Warning: pdftotext is not installed; PDF heading verification skipped.");
} else {
  if (extracted.error) throw extracted.error;
  if (extracted.status !== 0) throw new Error(`pdftotext failed: ${extracted.stderr}`);
  const text = extracted.stdout.replace(/\s/g, "").toLowerCase();
  for (const heading of headings) {
    if (!text.includes(heading.replace(/\s/g, "").toLowerCase())) {
      throw new Error(`dist/CV.pdf is missing heading: ${heading}`);
    }
  }
}

await copyFile(cv, path.join(dist, "Resume.pdf"));
const { size } = await stat(path.join(dist, "Resume.pdf"));
console.log(`Wrote dist/CV.pdf and dist/Resume.pdf (${size} bytes each)`);
