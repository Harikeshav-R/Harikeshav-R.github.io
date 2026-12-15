// scripts/check-links.mjs
import path from "node:path";
import { checkSite, htmlFiles } from "./lib/links.mjs";

const dist = path.resolve("dist");
const [errors, pages] = await Promise.all([checkSite(dist), htmlFiles(dist)]);
if (errors.length > 0) {
  console.error(errors.join("\n"));
  console.error(`\n${errors.length} broken reference(s) across ${pages.length} pages`);
  process.exit(1);
}
console.log(`Checked ${pages.length} pages: all internal links, assets and fragments resolve`);
