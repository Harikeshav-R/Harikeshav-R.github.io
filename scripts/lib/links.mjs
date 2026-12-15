// scripts/lib/links.mjs
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { parse } from "node-html-parser";

const ORIGIN = "https://harikeshav.me";

export async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (entry.name.endsWith(".html")) out.push(p);
  }
  return out.sort();
}

export function pagePathOf(dist, file) {
  const rel = path.relative(dist, file).split(path.sep).join("/");
  return "/" + rel.replace(/(^|\/)index\.html$/, "$1");
}

export function extractRefs(html) {
  const root = parse(html);
  const refs = [];
  for (const el of root.querySelectorAll("[href], [src]")) {
    if (el.tagName === "LINK" && el.getAttribute("rel")?.toLowerCase().split(/\s+/).includes("canonical")) continue;
    for (const attr of ["href", "src"]) {
      const v = el.getAttribute(attr);
      if (v) refs.push(v);
    }
  }
  for (const el of root.querySelectorAll("[srcset]")) {
    const srcset = el.getAttribute("srcset");
    let pos = 0;
    while (pos < srcset.length) {
      while (pos < srcset.length && /[\s,]/.test(srcset[pos])) pos++;
      const start = pos;
      while (pos < srcset.length && !/\s/.test(srcset[pos])) pos++;
      const token = srcset.slice(start, pos);
      const url = token.replace(/,+$/, "");
      if (url && !/^data:/i.test(url)) refs.push(url);
      if (url.length !== token.length) continue;
      let inParens = false;
      while (pos < srcset.length) {
        const char = srcset[pos++];
        if (char === "(") inParens = true;
        else if (char === ")") inParens = false;
        else if (char === "," && !inParens) break;
      }
    }
  }
  for (const el of root.querySelectorAll('meta[property="og:image"]')) {
    const v = el.getAttribute("content");
    if (v) refs.push(v);
  }
  return refs;
}

export function internalTarget(ref, pagePath) {
  if (/^(mailto:|tel:|data:|javascript:)/i.test(ref)) return null;
  let url;
  try {
    url = new URL(ref, `${ORIGIN}${pagePath}`);
  } catch {
    return null;
  }
  if (url.origin !== ORIGIN) return null;
  let hash = url.hash.slice(1);
  try {
    hash = decodeURIComponent(hash);
  } catch {
    /* keep the raw fragment */
  }
  return { pathname: url.pathname, hash };
}

const isFile = async (p) => {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
};

export async function resolveFile(dist, pathname) {
  const clean = decodeURIComponent(pathname);
  const candidates = clean.endsWith("/")
    ? [path.join(dist, clean, "index.html")]
    : [path.join(dist, clean), path.join(dist, `${clean}.html`), path.join(dist, clean, "index.html")];
  for (const c of candidates) if (await isFile(c)) return c;
  return null;
}

const idsOf = (html) => new Set(parse(html).querySelectorAll("[id]").map((e) => e.getAttribute("id")));

export async function checkSite(dist) {
  const errors = [];
  const idCache = new Map();
  const ids = async (file) => {
    if (!idCache.has(file)) idCache.set(file, idsOf(await readFile(file, "utf8")));
    return idCache.get(file);
  };
  for (const file of await htmlFiles(dist)) {
    const html = await readFile(file, "utf8");
    const page = pagePathOf(dist, file);
    const rel = path.relative(dist, file).split(path.sep).join("/");
    for (const ref of new Set(extractRefs(html))) {
      const t = internalTarget(ref, page);
      if (!t) continue;
      const target = await resolveFile(dist, t.pathname);
      if (!target) {
        errors.push(`${rel}: broken link ${ref}`);
        continue;
      }
      if (t.hash && t.hash !== "top" && target.endsWith(".html") && !(await ids(target)).has(t.hash)) {
        errors.push(`${rel}: missing fragment ${ref}`);
      }
    }
  }
  return errors.sort();
}
