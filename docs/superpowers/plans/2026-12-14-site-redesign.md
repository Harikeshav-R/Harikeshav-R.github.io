# harikeshav.me Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Neovim-themed React/Vite portfolio with a minimalist editorial Astro site (Home, Building, Research with update logs, Writing, Notebook, CV with generated PDF, /now, search, feeds, OG images) that ships on GitHub Pages at harikeshav.me.

**Architecture:** Astro 7 static site. Content lives in typed content collections (`building`, `research`, `updates`, `writing`, `notebook`) plus a small `src/data` module for CV facts. Pages are plain `.astro` with one global stylesheet; a few small TypeScript scripts add the motion layer (Lenis inertial scroll, custom cursor, row preview, scroll-drawn rules, search dialog). Cross-document View Transitions are pure CSS. The CV page is printed to `dist/CV.pdf` and `dist/Resume.pdf` by Playwright after the build. Pure logic (dates, publish filtering, update sorting, excerpts, search ranking, CV ordering, scaffolding, link checking) is unit-tested with Vitest; behavior in a real browser is covered by Playwright tests plus axe and Lighthouse checks.

**Tech Stack:** Astro 7.5, `@astrojs/mdx` 8, `@astrojs/rss`, `@astrojs/sitemap`, TypeScript 5.9, Vitest 5, Playwright 1.66, `@axe-core/playwright`, `@lhci/cli`, Lenis 1.3, satori + `@resvg/resvg-js` (OG images), Fontsource (Newsreader, JetBrains Mono), pnpm 12, Node >= 22.23.4.

**Spec:** `docs/superpowers/specs/2026-12-14-site-redesign-design.md` (read it first). Approved visual reference: `docs/superpowers/mockups/a3-motion.html` and `a3-leap.html` (with `base.css`, `motion.css`, `motion.js`, `preview.js`). Serve them with `python3 -m http.server 4321` inside `docs/superpowers/mockups/` and keep them open next to the real site while building.

## Global Constraints

All tasks implicitly include these. Values are copied from the spec.

- Work only on branch `redesign` in worktree `../Harikeshav-R.github.io-redesign`. Never push or merge to `main` (pushes to `main` auto-deploy to production). The owner approves the merge.
- Type: Newsreader (text and headings) and JetBrains Mono (code, small metadata), self-hosted; no third-party font requests.
- Color: warm off-white paper `#f6f2e9`, near-black ink `#1d1a15`, one muted rust accent `#9a3b1f` for links and small marks only. Dark mode follows `prefers-color-scheme` (paper `#171511`, ink `#ebe4d5`, accent `#d98a63`); no toggle.
- Layout: single reading column (~40rem). Wide screens put dates and metadata in the left margin (viewport >= 66rem). Header is plain text links; no bar or background.
- Ban list, never used: gradients/glows, bento grids, soft-shadow rounded cards, glass blur, pill/chip badges, icon-in-circle, emoji, counter/stat tickers, fade-up on scroll for every block, purple/blue accents, sparkles, three-column feature grids, centered hero with two CTA buttons, dotted/grid textures. Tech tags are plain text lists.
- Routes: `/`, `/building/`, `/building/<slug>/`, `/research/`, `/research/<thread>/`, `/research/<thread>/<update>/`, `/writing/`, `/writing/<slug>/`, `/notebook/`, `/notebook/<slug>/`, `/cv/`, `/now/`, `/CV.pdf`, `/Resume.pdf` (same bytes), `/rss.xml`, `404`. Old URLs are not preserved.
- Nav: Building · Research · Writing · Notebook · CV · Search. Notebook is not on Home and not in `/rss.xml`.
- One feed `/rss.xml`, categories `writing` and `research-update`.
- CV: US Letter; order Industry experience → Research → Education → Selected projects (the 5) → Awards → Skills; each reverse-chronological; contact is email, GitHub, LinkedIn, harikeshav.me only (no phone, no address); GPA and graduation date stay.
- Home Research rows show "latest update: date" once an update exists, else "since <Mon YYYY>". Updates show reading time only when > 3 minutes; no tags, no comments, anywhere. No analytics.
- Motion (all off under `prefers-reduced-motion`): cross-document View Transitions; masthead line mask reveal; rules draw in; section hairlines draw once on scroll (the only scroll-linked effect besides drift); hover fade/nudge; custom cursor on fine pointers only (8px dot, 28px rust ring on links, 52px rust ring on rows, 2x26px bar on text); floating row preview (SVG + one stat) offset 44px from the pointer, pointer-only; Lenis with `lerp: 0.055`, `wheelMultiplier: 0.85`, `anchors: true`, native touch; masthead drift `0.14` (title) and `0.08` (deck).
- Use the `motion`-free approach above; do not import `framer-motion`. No React.
- Preserve `public/CNAME`, `public/favicon.svg`, `public/robots.txt`, `public/.nojekyll`.
- Node >= 22.23.4 (CI uses Node 24 and pnpm 12). Keep TypeScript on 5.9.x unless `@astrojs/check` supports a newer major.
- Commit style: concise imperative Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`).

## Review Focus

Failure modes the spec implies but a happy-path test would miss. Each line has a test in the named task.

1. A `draft: true` or future-dated update, post, or note must appear nowhere: lists, Home, RSS, search index, sitemap, OG targets. A date equal to the build instant counts as published. (Task 3 unit tests; Task 7 temp-entry check)
2. A typo in an update folder name (for example `src/content/updates/mpi-sw/…`) must fail the build with a clear message instead of silently publishing nowhere. (Task 3 `assertKnownThreads`; Task 7)
3. Empty collections (updates, writing, notebook at launch) must render intentional empty states, a valid empty-item RSS feed, and a search index without those kinds; nothing may crash or print "undefined". (Tasks 7, 8, 11, 12)
4. The custom cursor must never leave the user without a cursor: off on touch, off under reduced motion, hidden native cursor restored when the pointer leaves the window, and replaced by the native cursor while the search dialog is open (the dialog sits in the top layer above the custom cursor). (Task 5 and Task 11 e2e)
5. `/Resume.pdf` and `/CV.pdf` must exist after `pnpm build`, be byte-identical, start with `%PDF`, and contain the CV text with no animation-hidden content (the CV page must be fully visible when printed). (Task 9)
6. Long titles and long unbroken strings (for example "Resource-aware multi-agent LLM systems" on a 320px screen) must wrap and never cause horizontal scroll; keyboard users must see a visible focus ring even though the native cursor is hidden for mouse users. (Task 5 e2e, Task 13 axe)

## File Structure

```
astro.config.mjs            Astro config (site, mdx, sitemap, shiki dual theme, trailingSlash always)
tsconfig.json               extends astro strict; "@/*" -> src/*
vitest.config.ts            getViteConfig; src/**/*.test.ts and scripts/**/*.test.mjs
playwright.config.ts        e2e config; builds the site then runs `astro preview`
eslint.config.js            typescript-eslint + eslint-plugin-astro
lighthouserc.json           Lighthouse CI assertions (staticDistDir: dist)
public/                     CNAME, favicon.svg, robots.txt, .nojekyll
scripts/
  make-pdf.mjs              prints /cv/ to dist/CV.pdf and dist/Resume.pdf
  check-links.mjs           internal link + fragment checker over dist
  check-a11y.mjs            axe over every built page, light and dark
  new-update.mjs            pnpm new:update <thread> [title words]
  new-note.mjs              pnpm new:note [title words]
  lib/scaffold.mjs          pure scaffold logic (+ .test.mjs)
  lib/links.mjs             pure link-checking logic (+ .test.mjs)
  lib/serve.mjs             tiny static server (sirv) used by pdf + a11y
e2e/                        Playwright specs
src/
  content.config.ts         collection schemas
  content/{building,research,updates,writing,notebook}/
  data/education.ts, cv.ts  CV facts that are not collection entries
  layouts/Base.astro        <head>, strip, footer, search dialog, scripts
  layouts/Entry.astro       shared layout for updates, posts, notes
  components/               Strip, Footer, PageHead, SectionHead, Row, Toc, Diagram, SearchDialog
  lib/                      dates, publish, updates, text, search, cv, diagrams, collections, site, now (+ tests)
  pages/                    routes listed above, plus rss.xml.ts, search.json.ts, og/[...slug].png.ts
  scripts/                  main, env, rules, scroll, cursor, preview, search (browser code)
  styles/                   global.css, motion.css, prose.css, print.css
```

---

### Task 1: Replace the Vite/React app with an Astro skeleton

**Files:**
- Delete: `src/`, `vite/`, `scripts/prerender.mjs`, `index.html`, `vite.config.ts`, `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.js`, `public/Headshot.jpg`, `public/Resume.pdf`, `public/Resume-Research.pdf`, `public/Resume-Corporate.pdf`, `dist-ssr` references
- Create: `package.json` (rewrite), `astro.config.mjs`, `tsconfig.json` (rewrite), `vitest.config.ts`, `eslint.config.js`, `src/env.d.ts`, `src/pages/index.astro` (temporary skeleton, replaced in Task 5), `pnpm-workspace.yaml` (edit)
- Modify: `.gitignore`, `docs/superpowers/specs/2026-12-14-site-redesign-design.md` (section 7)

**Interfaces:**
- Produces: working `pnpm build:site`, `pnpm lint`, `pnpm test` scripts; the `@/` import alias; Node/pnpm versions every later task assumes.

- [ ] **Step 1: Confirm environment**

Run: `cd /Users/hari/Developer/Harikeshav-R.github.io-redesign && git branch --show-current && node -v && pnpm -v`
Expected: `redesign`, Node `>= v22.23.4`, pnpm `12.x`.

- [ ] **Step 2: Remove the old app (history keeps it)**

```bash
git rm -r -q src vite scripts/prerender.mjs index.html vite.config.ts tsconfig.app.json tsconfig.node.json eslint.config.js
git rm -q public/Headshot.jpg public/Resume.pdf public/Resume-Research.pdf public/Resume-Corporate.pdf
ls public
```
Expected: `public` contains only `.nojekyll`, `CNAME`, `favicon.svg`, `robots.txt`. (If `git rm` reports a path as missing, it was already removed; continue.)

- [ ] **Step 3: Rewrite `package.json`**

```json
{
  "name": "harikeshav-r-github-io",
  "private": true,
  "version": "2.0.0",
  "type": "module",
  "engines": { "node": ">=22.23.4" },
  "scripts": {
    "dev": "astro dev",
    "build": "astro check && astro build && node scripts/make-pdf.mjs",
    "build:site": "astro build",
    "preview": "astro preview",
    "lint": "eslint .",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "check:links": "node scripts/check-links.mjs",
    "check:a11y": "node scripts/check-a11y.mjs",
    "check:lighthouse": "lhci autorun",
    "new:update": "node scripts/new-update.mjs",
    "new:note": "node scripts/new-note.mjs"
  },
  "dependencies": {
    "@astrojs/mdx": "^8.2.0",
    "@astrojs/rss": "^4.0.20",
    "@astrojs/sitemap": "^3.7.8",
    "@fontsource-variable/jetbrains-mono": "^5.2.5",
    "@fontsource-variable/newsreader": "^5.3.1",
    "astro": "^7.5.1",
    "lenis": "^1.3.30"
  },
  "devDependencies": {
    "@astrojs/check": "^0.9.12",
    "@axe-core/playwright": "^4.14.1",
    "@eslint/js": "^9.39.1",
    "@fontsource/newsreader": "^5.3.1",
    "@types/node": "^24.10.1",
    "@lhci/cli": "^0.17.0",
    "@playwright/test": "^1.66.0",
    "@resvg/resvg-js": "^2.6.2",
    "eslint": "^9.39.1",
    "eslint-plugin-astro": "^3.2.3",
    "globals": "^16.5.0",
    "node-html-parser": "^9.0.22",
    "satori": "^0.65.0",
    "sirv": "^3.0.2",
    "typescript": "~5.9.3",
    "typescript-eslint": "^8.48.0",
    "vitest": "^5.1.2"
  }
}
```

- [ ] **Step 4: Write config files**

`pnpm-workspace.yaml`:
```yaml
packages:
  - '.'

allowBuilds:
  esbuild: true
  sharp: true
  "@resvg/resvg-js": true

onlyBuiltDependencies:
  - esbuild
  - sharp
  - "@resvg/resvg-js"
```

`astro.config.mjs`:
```js
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://harikeshav.me",
  output: "static",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [mdx(), sitemap({ filter: (page) => !page.includes("/404") })],
  markdown: {
    shikiConfig: { themes: { light: "min-light", dark: "min-dark" }, wrap: true },
  },
  devToolbar: { enabled: false },
});
```

`tsconfig.json`:
```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist", "docs", "node_modules", "e2e", "scripts", "playwright.config.ts", "vitest.config.ts"],
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

`src/env.d.ts`:
```ts
/// <reference path="../.astro/types.d.ts" />
```

`vitest.config.ts`:
```ts
/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

export default getViteConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "scripts/**/*.test.mjs"],
  },
});
```

`eslint.config.js`:
```js
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import astro from "eslint-plugin-astro";

export default [
  { ignores: ["dist", ".astro", "node_modules", "docs", "playwright-report", "test-results"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }] },
  },
];
```

Append to `.gitignore`:
```
.astro
dist/
playwright-report/
test-results/
.lighthouseci/
```

Temporary `src/pages/index.astro` (replaced in Task 5):
```astro
---
---
<html lang="en"><head><meta charset="utf-8" /><title>harikeshav.me</title></head><body><h1>harikeshav.me</h1></body></html>
```

- [ ] **Step 5: Install and verify the skeleton builds**

Run: `pnpm install && pnpm exec astro build && pnpm lint`
Expected: install succeeds (approve build scripts if pnpm asks), `astro build` prints `[build] Complete!` and creates `dist/index.html`; `eslint .` exits 0. If `astro check` is later unhappy with TypeScript 5.9, keep 5.9 and fix the specific error rather than upgrading.

- [ ] **Step 6: Amend spec section 7 to match this plan**

In `docs/superpowers/specs/2026-12-14-site-redesign-design.md` section 7 replace the bullet starting `- Framework: Astro (static output)…` through the bullet starting `- Replaces the custom Vite router…` with:

```
- Framework: Astro 7 (static output, `trailingSlash: "always"`), MDX, content collections (`building`, `research`, `updates`, `writing`, `notebook`), Shiki dual theme, GitHub Pages, pnpm. Plain CSS (no Tailwind) and plain TypeScript for the few browser scripts; no React and no `motion` library (the preview, cursor, rules and search are small vanilla modules; Lenis provides the scroll). Page transitions are native cross-document View Transitions (CSS only).
- Replaces the custom Vite router, prerender script, Tailwind setup and `vite/*` MDX plugins. The table of contents uses the `headings` array that Astro's `render()` returns.
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: replace Vite/React app with Astro skeleton"
```

---

### Task 2: Global styles, base layout, strip, footer, 404

**Files:**
- Create: `src/styles/global.css`, `src/styles/print.css`, `src/lib/site.ts`, `src/lib/now.ts`, `src/lib/dates.ts` (only `dateline`, `formatMonthYear` here; Task 3 completes it), `src/layouts/Base.astro`, `src/components/Strip.astro`, `src/components/Footer.astro`, `src/components/PageHead.astro`, `src/components/SectionHead.astro`, `src/components/Row.astro`, `src/pages/404.astro`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `SITE`, `NAV` from `@/lib/site`.
  - `BUILD_NOW: Date` from `@/lib/now`.
  - `Base.astro` props `{ title?: string; description?: string; ogImage?: string; section?: "building"|"research"|"writing"|"notebook"|"cv"; home?: boolean; type?: "website"|"article"; col?: string }`, default slot is the page body inside `<main id="main">`.
  - `PageHead.astro` props `{ title: string; deck?: string; back?: { href: string; label: string }; vt?: string; meta?: string[] }` (`meta` renders as one italic line joined with " · " under the deck).
  - `SectionHead.astro` props `{ id: string; title: string; href?: string; label?: string }`.
  - `Row.astro` props `{ href: string; title: string; desc?: string; margin?: string; vt?: string; preview?: { html: string } }` rendered inside a `<ul class="rows">` by the caller.

- [ ] **Step 1: Write `src/lib/site.ts` and `src/lib/now.ts`**

```ts
// src/lib/site.ts
export const SITE = {
  name: "Harikeshav Rameshkumar",
  url: "https://harikeshav.me",
  description:
    "Computer science undergraduate working on low-level systems, production AI and research. Projects, research notes and a CV.",
  email: "r.harikeshav@icloud.com",
  github: "https://github.com/Harikeshav-R",
  linkedin: "https://linkedin.com/in/harikeshav-rameshkumar",
  location: "Columbus, Ohio",
} as const;

export const NAV = [
  { label: "Building", href: "/building/", key: "building" },
  { label: "Research", href: "/research/", key: "research" },
  { label: "Writing", href: "/writing/", key: "writing" },
  { label: "Notebook", href: "/notebook/", key: "notebook" },
  { label: "CV", href: "/cv/", key: "cv" },
] as const;

export type SectionKey = (typeof NAV)[number]["key"];
```

```ts
// src/lib/now.ts
/** Frozen build instant. Publish filtering and the dateline both use it. */
export const BUILD_NOW = new Date();
```

- [ ] **Step 2: Write the minimal date helpers the layout needs**

```ts
// src/lib/dates.ts  (Task 3 adds the rest and the tests)
const MONTH_YEAR = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export const formatMonthYear = (d: Date): string => MONTH_YEAR.format(d);
export const dateline = (d: Date): string => `Columbus, Ohio · ${formatMonthYear(d)}`;
```

- [ ] **Step 3: Write `src/styles/global.css`**

```css
@import "@fontsource-variable/newsreader/opsz.css";
@import "@fontsource-variable/newsreader/opsz-italic.css";
@import "@fontsource-variable/jetbrains-mono";

:root {
  --bg: #f6f2e9;
  --ink: #1d1a15;
  --muted: #6a6358;
  --rule: #ddd4c3;
  --accent: #9a3b1f;
  --serif: "Newsreader Variable", "Iowan Old Style", Charter, Georgia, serif;
  --mono: "JetBrains Mono Variable", ui-monospace, Menlo, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root { --bg: #171511; --ink: #ebe4d5; --muted: #a39b8c; --rule: #34302a; --accent: #d98a63; }
}

* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--serif);
  font-size: 1.125rem;
  line-height: 1.55;
  font-optical-sizing: auto;
  font-kerning: normal;
  text-rendering: optimizeLegibility;
  overflow-wrap: break-word;
}
::selection { background: color-mix(in srgb, var(--accent) 28%, transparent); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
h1, h2, h3, p, ul, ol, figure { margin: 0; }
a { color: inherit; text-decoration: none; }
img, svg { max-width: 100%; }

.skip { position: absolute; left: -999px; top: 0; padding: 0.5rem 0.75rem; background: var(--bg); border: 1px solid var(--ink); z-index: 200; }
.skip:focus { left: 1rem; top: 1rem; }

.page {
  width: min(100% - 2.5rem, var(--col, 40rem));
  margin-inline: auto;
  padding-block: 1.5rem 5rem;
}

/* Links: rust text, underline draws out on hover. */
.u {
  color: var(--accent);
  background: linear-gradient(currentColor, currentColor) 0 100% / 100% 1px no-repeat;
  padding-bottom: 1px;
  transition: background-size 0.25s ease;
}
.u:hover, .u:focus-visible { background-size: 0 1px; background-position: 100% 100%; }
.links { display: flex; flex-wrap: wrap; gap: 0.15rem 1.1rem; font-size: 1rem; margin-top: 1.5rem; }

/* Strip: dateline or wordmark left, nav right, thick-over-thin rule. */
.strip {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline;
  gap: 0.35rem 2rem; padding-bottom: 0.6rem; font-size: 0.92rem;
}
.strip .dateline { font-style: italic; color: var(--muted); }
.strip .wordmark { font-weight: 560; letter-spacing: -0.005em; }
.strip nav { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.2rem 1.05rem; }
.strip nav a, .strip nav button {
  color: var(--muted); font: inherit; background: none; border: 0; padding: 0; cursor: pointer;
}
.strip nav a:hover, .strip nav button:hover { color: var(--ink); }
.strip nav a[aria-current="page"] { color: var(--ink); text-decoration: underline; text-decoration-color: var(--accent); text-underline-offset: 5px; text-decoration-thickness: 1px; }
.strip kbd { font: 0.7rem var(--mono); margin-left: 0.4rem; }
.rule2 { border: 0; height: 5px; margin: 0; border-top: 2px solid var(--ink); border-bottom: 1px solid var(--ink); }

/* Masthead / page head */
.mast { padding-block: 3.25rem 0; }
.mast h1 {
  font-size: clamp(2.75rem, 1.6rem + 5vw, 4.25rem);
  font-weight: 380; line-height: 1; letter-spacing: -0.028em; text-wrap: balance;
}
.back { display: inline-block; margin-bottom: 1.25rem; font-size: 0.95rem; font-style: italic; color: var(--muted); }
.back:hover { color: var(--ink); }
.deck { margin-top: 1.1rem; font-style: italic; font-size: 1.3125rem; line-height: 1.4; color: var(--muted); max-width: 30rem; }
.thin { border: 0; border-top: 1px solid var(--rule); margin: 2.25rem 0 2rem; }
.meta-line { margin-top: 0.9rem; font-size: 0.95rem; font-style: italic; color: var(--muted); }

/* Lede with small-caps opening and a margin sidenote */
.lede-wrap { position: relative; }
.lede { font-size: 1.3125rem; line-height: 1.5; max-width: 34rem; }
.lede .sc { font-variant-caps: all-small-caps; letter-spacing: 0.07em; font-weight: 500; }
.lede sup { font-size: 0.6em; line-height: 0; margin-left: 1px; color: var(--accent); }
.sidenote { font-size: 0.875rem; line-height: 1.45; color: var(--muted); margin-top: 0.75rem; }
.sidenote b { color: var(--accent); font-weight: 400; margin-right: 0.35em; }

/* Sections */
.section { margin-top: 4rem; }
.sh { display: flex; align-items: baseline; gap: 1rem; margin-bottom: 1.1rem; }
.sh h2 { font-size: 1.1rem; font-weight: 520; font-variant-caps: all-small-caps; letter-spacing: 0.09em; white-space: nowrap; }
.sh .fill { flex: 1; border-top: 1px solid var(--rule); translate: 0 -0.28em; }
.sh a { font-size: 0.9rem; font-style: italic; }
.empty { color: var(--muted); font-style: italic; }

/* Rows */
.rows { list-style: none; padding: 0; }
.row { position: relative; padding-block: 0.7rem; }
.row > a { display: block; }
.row .t { font-size: 1.1875rem; font-weight: 480; }
.row .d { display: block; color: var(--muted); font-size: 1rem; line-height: 1.4; margin-top: 0.1rem; }
.row .m { display: block; font-style: italic; font-size: 0.9375rem; color: var(--muted); margin-bottom: 0.1rem; }
.row .arrow { display: inline-block; color: var(--accent); opacity: 0; transform: translateX(-6px); width: 0; overflow: visible; white-space: nowrap; margin-left: 0.7rem; }
.row:hover .arrow, .row > a:focus-visible .arrow { opacity: 1; transform: none; }
.row > a:focus-visible { outline-offset: 6px; }
@media (min-width: 66rem) {
  .row .m.margin { position: absolute; right: calc(100% + 1.75rem); width: 8rem; text-align: right; top: calc(0.7rem + 0.28em); margin: 0; }
  .lede-wrap .sidenote { position: absolute; left: calc(100% + 2rem); width: 11rem; top: 5.9rem; margin: 0; }
}

/* Footer */
.foot { margin-top: 5rem; border-top: 1px solid var(--ink); padding-top: 1.1rem; font-size: 0.95rem; color: var(--muted); }
.foot-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem 2rem; }
.foot .l { display: flex; flex-wrap: wrap; gap: 0.15rem 1.1rem; }
.foot a:hover { color: var(--ink); }
.colophon { margin-top: 1.25rem; font-size: 0.85rem; font-style: italic; }

/* Floating preview (filled by src/scripts/preview.ts) */
#preview {
  position: fixed; left: 0; top: 0; width: 19rem; padding: 0.9rem 1rem 0.8rem;
  background: var(--bg); border: 1px solid var(--rule); pointer-events: none; opacity: 0; z-index: 10;
}
#preview.on { opacity: 1; }
#preview svg { display: block; width: 100%; height: auto; color: var(--ink); margin-bottom: 0.7rem; }
#preview .stat { font-family: var(--mono); font-size: 0.75rem; color: var(--muted); }
#preview .stat b { color: var(--accent); font-weight: 600; }
#preview .tag { font-size: 0.95rem; line-height: 1.4; }
@media (hover: none) { #preview { display: none; } }
```

`src/styles/print.css`:
```css
@media print {
  :root { --bg: #fff; --ink: #000; --muted: #444; --rule: #ccc; --accent: #7a2d16; }
  body { font-size: 11pt; }
  .strip nav, .skip, .back, .toc, #cur, #preview, .search-open, .foot .l { display: none !important; }
  .page { width: 100%; padding: 0; }
  .rise, .ln > span, .draw { animation: none !important; opacity: 1 !important; transform: none !important; }
  .prose a[href^="http"]::after { content: " (" attr(href) ")"; font-size: 0.85em; color: var(--muted); }
}
```

- [ ] **Step 4: Write the components**

`src/components/Strip.astro`:
```astro
---
import { NAV, SITE } from "@/lib/site";
import { BUILD_NOW } from "@/lib/now";
import { dateline } from "@/lib/dates";

interface Props { section?: (typeof NAV)[number]["key"]; home?: boolean }
const { section, home = false } = Astro.props;
---
<div class="strip rise" style="--i:0">
  {home
    ? <span class="dateline">{dateline(BUILD_NOW)}</span>
    : <a class="wordmark" href="/">{SITE.name}</a>}
  <nav aria-label="Primary">
    {NAV.map((n) => (
      <a href={n.href} aria-current={section === n.key ? "page" : undefined}>{n.label}</a>
    ))}
    <button type="button" class="search-open" data-search-open aria-label="Search">Search<kbd aria-hidden="true">⌘K</kbd></button>
  </nav>
</div>
<hr class="rule2 draw" style="--dd:0ms" />
```

`src/components/Footer.astro`:
```astro
---
import { SITE } from "@/lib/site";
import { BUILD_NOW } from "@/lib/now";
---
<footer class="foot rise" style="--i:8">
  <div class="foot-row">
    <div class="l">
      <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
      <a href={SITE.github}>GitHub</a>
      <a href={SITE.linkedin}>LinkedIn</a>
      <a href="/rss.xml">RSS</a>
    </div>
    <div>© {BUILD_NOW.getUTCFullYear()} {SITE.name}</div>
  </div>
  <p class="colophon">Set in Newsreader and JetBrains Mono.</p>
</footer>
```

`src/components/PageHead.astro`:
```astro
---
interface Props { title: string; deck?: string; back?: { href: string; label: string }; vt?: string; meta?: string[] }
const { title, deck, back, vt, meta } = Astro.props;
---
<header class="mast">
  {back && <a class="back" href={back.href}>← {back.label}</a>}
  <h1 data-drift="0.14" style={vt ? `view-transition-name:${vt}` : undefined}>{title}</h1>
  {deck && <p class="deck rise" data-drift="0.08" style="--i:2">{deck}</p>}
  {meta && meta.length > 0 && <p class="meta-line rise" style="--i:3">{meta.join(" · ")}</p>}
</header>
<hr class="thin draw" style="--dd:400ms" />
```

`src/components/SectionHead.astro`:
```astro
---
interface Props { id: string; title: string; href?: string; label?: string }
const { id, title, href, label } = Astro.props;
---
<div class="sh">
  <h2 id={id}>{title}</h2>
  <span class="fill" aria-hidden="true"></span>
  {href && label && <a class="u" href={href}>{label}</a>}
</div>
```

`src/components/Row.astro`:
```astro
---
interface Props {
  href: string;
  title: string;
  desc?: string;
  margin?: string;
  vt?: string;
  /** Pre-rendered HTML for the hover preview (SVG + stat, or tagline). */
  preview?: { html: string };
}
const { href, title, desc, margin, vt, preview } = Astro.props;
---
<li class="row">
  {margin && <span class="m margin">{margin}</span>}
  <a href={href}>
    <span class="t" style={vt ? `view-transition-name:${vt}` : undefined}>{title}</span><span class="arrow" aria-hidden="true">→</span>
    {desc && <span class="d">{desc}</span>}
  </a>
  {preview && <template data-preview-tpl set:html={preview.html} />}
</li>
```

`src/layouts/Base.astro`:
```astro
---
import "@/styles/global.css";
import "@/styles/print.css";
import Strip from "@/components/Strip.astro";
import Footer from "@/components/Footer.astro";
import { NAV, SITE } from "@/lib/site";

interface Props {
  title?: string;
  description?: string;
  ogImage?: string;
  section?: (typeof NAV)[number]["key"];
  home?: boolean;
  type?: "website" | "article";
  col?: string;
}
const {
  title, description = SITE.description, ogImage = "/og/index.png",
  section, home = false, type = "website", col = "40rem",
} = Astro.props;
const fullTitle = title ? `${title} — ${SITE.name}` : SITE.name;
const canonical = new URL(Astro.url.pathname, Astro.site);
const image = new URL(ogImage, Astro.site);
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{fullTitle}</title>
    <meta name="description" content={description} />
    <meta name="color-scheme" content="light dark" />
    <link rel="canonical" href={canonical} />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="alternate" type="application/rss+xml" title={SITE.name} href="/rss.xml" />
    <meta property="og:site_name" content={SITE.name} />
    <meta property="og:type" content={type} />
    <meta property="og:title" content={fullTitle} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={canonical} />
    <meta property="og:image" content={image} />
    <meta name="twitter:card" content="summary_large_image" />
    <script is:inline>
      document.documentElement.classList.add("js");
      try {
        if (document.referrer && new URL(document.referrer).origin === location.origin)
          document.documentElement.classList.add("nav");
      } catch (e) {}
    </script>
  </head>
  <body>
    <a class="skip" href="#main">Skip to content</a>
    <div class="page" style={`--col:${col}`}>
      <Strip section={section} home={home} />
      <main id="main"><slot /></main>
      <Footer />
    </div>
  </body>
</html>
```

`src/pages/404.astro`:
```astro
---
import Base from "@/layouts/Base.astro";
import PageHead from "@/components/PageHead.astro";
---
<Base title="Page not found" description="That address does not lead anywhere.">
  <PageHead title="Page not found" deck="That address does not lead anywhere." />
  <p class="rise" style="--i:3"><a class="u" href="/">Go to the home page</a></p>
</Base>
```

- [ ] **Step 5: Build and look at it**

Run: `pnpm exec astro build && pnpm exec astro preview --port 4321 &` then open `http://localhost:4321/404/` (note: `astro preview` serves `dist/404.html` for unknown paths).
Expected: build completes; the 404 page shows the strip with a wordmark, nav links, thick-over-thin rule, a large "Page not found" title, deck, hairline. Motion classes (`rise`, `draw`) have no CSS yet, so everything is simply visible. Compare type, colors and spacing with `docs/superpowers/mockups/a3-leap.html` in light and dark (`emulate` color scheme in DevTools). Stop the preview server afterwards.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: base layout, global styles, strip, footer and 404"
```

---

### Task 3: Pure logic with tests (dates, publish filter, updates, text)

**Files:**
- Modify: `src/lib/dates.ts`
- Create: `src/lib/dates.test.ts`, `src/lib/publish.ts`, `src/lib/publish.test.ts`, `src/lib/updates.ts`, `src/lib/updates.test.ts`, `src/lib/text.ts`, `src/lib/text.test.ts`

**Interfaces:**
- Produces:
  - `dates.ts`: `formatMonthYear(d)`, `dateline(d)`, `formatDay(d)` ("December 20, 2026"), `formatShortDay(d)` ("Dec 20, 2026"), `formatShortMonthYear(d)` ("Nov 2026"), `isoDay(d)` ("2026-12-20"), `formatRange(start: string, end?: string)` (`"2026-10"` → `"Oct 2026 – Present"`).
  - `publish.ts`: `isPublished(item: { draft?: boolean; date: Date }, now: Date): boolean`, `published<T extends { data: { draft?: boolean; date: Date } }>(items: readonly T[], now: Date): T[]`.
  - `updates.ts`: `threadOf(id)`, `updateSlug(id)`, `sortNewest(items)`, `forThread(items, thread)`, `latestByThread(items): Map<string, Date>`, `assertKnownThreads(items, known)`.
  - `text.ts`: `readingMinutes(body)`, `showUpdateReadingTime(minutes)`, `excerpt(body, max = 180)`.

- [ ] **Step 1: Write the failing tests**

`src/lib/dates.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import {
  dateline, formatDay, formatMonthYear, formatRange, formatShortDay, formatShortMonthYear, isoDay,
} from "./dates";

describe("dates", () => {
  it("builds the dateline", () => {
    expect(dateline(new Date("2026-12-14T12:00:00Z"))).toBe("Columbus, Ohio · December 2026");
  });
  it("formats in UTC so a late UTC evening never rolls into the next month", () => {
    expect(formatMonthYear(new Date("2026-12-31T23:30:00Z"))).toBe("December 2026");
    expect(formatDay(new Date("2026-12-31T23:30:00Z"))).toBe("December 31, 2026");
  });
  it("formats days and months", () => {
    expect(formatDay(new Date("2026-12-20"))).toBe("December 20, 2026");
    expect(formatShortDay(new Date("2026-12-20"))).toBe("Dec 20, 2026");
    expect(formatShortMonthYear(new Date("2026-11-05"))).toBe("Nov 2026");
    expect(isoDay(new Date("2026-12-20T18:00:00Z"))).toBe("2026-12-20");
  });
  it("formats ranges with an open end as Present", () => {
    expect(formatRange("2026-10")).toBe("Oct 2026 – Present");
    expect(formatRange("2023-06", "2023-10")).toBe("Jun 2023 – Oct 2023");
  });
  it("rejects malformed months", () => {
    expect(() => formatRange("2026-13")).toThrow();
    expect(() => formatRange("Oct 2026")).toThrow();
  });
});
```

`src/lib/publish.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { isPublished, published } from "./publish";

const now = new Date("2026-12-20T07:00:00Z");

describe("isPublished", () => {
  it("publishes past dates", () => expect(isPublished({ date: new Date("2026-12-19") }, now)).toBe(true));
  it("publishes a date equal to the build instant", () => expect(isPublished({ date: new Date(now) }, now)).toBe(true));
  it("hides a date one millisecond in the future", () =>
    expect(isPublished({ date: new Date(now.getTime() + 1) }, now)).toBe(false));
  it("hides drafts even when the date has passed", () =>
    expect(isPublished({ draft: true, date: new Date("2026-01-01") }, now)).toBe(false));
});

describe("published", () => {
  it("filters a list and keeps order", () => {
    const items = [
      { id: "a", data: { date: new Date("2026-12-01") } },
      { id: "b", data: { date: new Date("2027-01-01") } },
      { id: "c", data: { date: new Date("2026-11-01"), draft: true } },
      { id: "d", data: { date: new Date("2026-10-01") } },
    ];
    expect(published(items, now).map((i) => i.id)).toEqual(["a", "d"]);
  });
});
```

`src/lib/updates.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { assertKnownThreads, forThread, latestByThread, sortNewest, threadOf, updateSlug } from "./updates";

const u = (id: string, date: string) => ({ id, data: { date: new Date(date) } });

describe("threadOf / updateSlug", () => {
  it("splits an id at the first slash", () => {
    expect(threadOf("mpi-sws/2026-12-20-first")).toBe("mpi-sws");
    expect(updateSlug("mpi-sws/2026-12-20-first")).toBe("2026-12-20-first");
  });
  it("throws for ids that are not <thread>/<file>", () => {
    expect(() => threadOf("no-slash")).toThrow(/<thread>\/<file>/);
    expect(() => threadOf("/x")).toThrow();
    expect(() => threadOf("x/")).toThrow();
  });
});

describe("sortNewest", () => {
  it("sorts by date descending and breaks ties by id descending, without mutating", () => {
    const input = [u("a/1", "2026-12-01"), u("a/3", "2026-12-05"), u("a/2", "2026-12-05")];
    expect(sortNewest(input).map((x) => x.id)).toEqual(["a/3", "a/2", "a/1"]);
    expect(input[0].id).toBe("a/1");
  });
});

describe("forThread / latestByThread", () => {
  const items = [u("epfl/x", "2026-12-02"), u("tum/y", "2026-12-09"), u("epfl/z", "2026-12-12")];
  it("filters by thread", () => expect(forThread(items, "epfl").map((i) => i.id)).toEqual(["epfl/x", "epfl/z"]));
  it("finds the latest date per thread", () => {
    const m = latestByThread(items);
    expect(m.get("epfl")?.toISOString().slice(0, 10)).toBe("2026-12-12");
    expect(m.get("tum")?.toISOString().slice(0, 10)).toBe("2026-12-09");
    expect(m.has("osu")).toBe(false);
  });
});

describe("assertKnownThreads", () => {
  const known = ["mpi-sws", "osu", "epfl", "tum"];
  it("passes when every update belongs to a known thread", () => {
    expect(() => assertKnownThreads([u("epfl/a", "2026-01-01")], known)).not.toThrow();
  });
  it("names the unknown thread so a typo fails the build loudly", () => {
    expect(() => assertKnownThreads([u("mpi-sw/a", "2026-01-01")], known)).toThrow(/mpi-sw/);
  });
  it("passes for an empty list", () => expect(() => assertKnownThreads([], known)).not.toThrow());
});
```

`src/lib/text.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { excerpt, readingMinutes, showUpdateReadingTime } from "./text";

const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");

describe("readingMinutes", () => {
  it("is at least 1, even for an empty body", () => expect(readingMinutes("")).toBe(1));
  it("rounds at 220 words per minute", () => {
    expect(readingMinutes(words(220))).toBe(1);
    expect(readingMinutes(words(1100))).toBe(5);
  });
  it("ignores fenced code", () => {
    expect(readingMinutes(`${words(220)}\n\n\`\`\`ts\n${words(2000)}\n\`\`\``)).toBe(1);
  });
});

describe("showUpdateReadingTime", () => {
  it("shows only above 3 minutes", () => {
    expect(showUpdateReadingTime(3)).toBe(false);
    expect(showUpdateReadingTime(4)).toBe(true);
  });
});

describe("excerpt", () => {
  it("returns short text unchanged", () => expect(excerpt("Hello world.")).toBe("Hello world."));
  it("strips headings, links, emphasis, inline code and images", () => {
    const md = "# Title\n\nSee [the paper](https://x.y) for **bold** and `code`. ![alt](a.png)";
    expect(excerpt(md)).toBe("Title See the paper for bold and code.");
  });
  it("keeps snake_case identifiers", () => expect(excerpt("use foo_bar here")).toBe("use foo_bar here"));
  it("cuts at a word boundary with an ellipsis", () => {
    const out = excerpt(words(100), 50);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(51);
    expect(out.slice(0, -1).endsWith("word")).toBe(true);
  });
  it("does not crash on one very long word", () => expect(excerpt("x".repeat(300), 20)).toBe(`${"x".repeat(20)}…`));
  it("returns an empty string for image-only bodies", () => expect(excerpt("![a](b.png)")).toBe(""));
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm test`
Expected: FAIL. `dates.test.ts` fails on missing exports; the other three fail with "Failed to resolve import".

- [ ] **Step 3: Implement**

`src/lib/dates.ts` (complete file, replaces Task 2's stub):
```ts
const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" });

const MONTH_YEAR = fmt({ month: "long", year: "numeric" });
const SHORT_MONTH_YEAR = fmt({ month: "short", year: "numeric" });
const DAY = fmt({ month: "long", day: "numeric", year: "numeric" });
const SHORT_DAY = fmt({ month: "short", day: "numeric", year: "numeric" });

export const formatMonthYear = (d: Date): string => MONTH_YEAR.format(d);
export const formatShortMonthYear = (d: Date): string => SHORT_MONTH_YEAR.format(d);
export const formatDay = (d: Date): string => DAY.format(d);
export const formatShortDay = (d: Date): string => SHORT_DAY.format(d);
export const isoDay = (d: Date): string => d.toISOString().slice(0, 10);
export const dateline = (d: Date): string => `Columbus, Ohio · ${formatMonthYear(d)}`;

function parseMonth(s: string): Date {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) throw new Error(`Expected YYYY-MM, got "${s}"`);
  return new Date(`${s}-01T00:00:00Z`);
}

/** "2026-10" -> "Oct 2026 – Present"; ("2023-06", "2023-10") -> "Jun 2023 – Oct 2023". */
export function formatRange(start: string, end?: string): string {
  const from = formatShortMonthYear(parseMonth(start));
  const to = end ? formatShortMonthYear(parseMonth(end)) : "Present";
  return `${from} – ${to}`;
}
```

`src/lib/publish.ts`:
```ts
export interface Publishable {
  draft?: boolean;
  date: Date;
}

export const isPublished = (item: Publishable, now: Date): boolean =>
  !item.draft && item.date.getTime() <= now.getTime();

export const published = <T extends { data: Publishable }>(items: readonly T[], now: Date): T[] =>
  items.filter((i) => isPublished(i.data, now));
```

`src/lib/updates.ts`:
```ts
export interface WithId {
  id: string;
}
export interface Dated extends WithId {
  data: { date: Date };
}

export function threadOf(id: string): string {
  const i = id.indexOf("/");
  if (i <= 0 || i === id.length - 1) throw new Error(`Update id "${id}" must look like <thread>/<file>`);
  return id.slice(0, i);
}

export function updateSlug(id: string): string {
  threadOf(id);
  return id.slice(id.indexOf("/") + 1);
}

export function sortNewest<T extends Dated>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime() || b.id.localeCompare(a.id),
  );
}

export const forThread = <T extends WithId>(items: readonly T[], thread: string): T[] =>
  items.filter((i) => threadOf(i.id) === thread);

export function latestByThread<T extends Dated>(items: readonly T[]): Map<string, Date> {
  const out = new Map<string, Date>();
  for (const i of items) {
    const t = threadOf(i.id);
    const prev = out.get(t);
    if (!prev || i.data.date > prev) out.set(t, i.data.date);
  }
  return out;
}

export function assertKnownThreads(items: readonly WithId[], known: readonly string[]): void {
  const bad = [...new Set(items.map((i) => threadOf(i.id)).filter((t) => !known.includes(t)))];
  if (bad.length > 0) {
    throw new Error(
      `Updates reference unknown research thread(s): ${bad.join(", ")}. Known threads: ${known.join(", ")}.`,
    );
  }
}
```

`src/lib/text.ts`:
```ts
const WORDS_PER_MINUTE = 220;
const stripCode = (s: string): string => s.replace(/```[\s\S]*?```/g, " ");

export function readingMinutes(body: string): number {
  const words = stripCode(body).replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export const showUpdateReadingTime = (minutes: number): boolean => minutes > 3;

export function excerpt(body: string, max = 180): string {
  const plain = stripCode(body)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/(\*\*|__|\*|~~)/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  const at = cut.lastIndexOf(" ");
  const base = at > 0 ? cut.slice(0, at) : cut;
  return `${base.replace(/[.,;:!?-]+$/, "")}…`;
}
```

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `pnpm test`
Expected: PASS, 4 test files, all green.

- [ ] **Step 5: Lint and commit**

Run: `pnpm lint`
Expected: exit 0.

```bash
git add -A
git commit -m "feat: add date, publish, update and text helpers with tests"
```


---

### Task 4: Content collections, content, and CV education data

**Files:**
- Create: `src/content.config.ts`, `src/lib/collections.ts`, `src/data/education.ts`
- Create: `src/content/building/{penumbra-fhe,leap,understudy,distill,rssi-prediction}.mdx`
- Create: `src/content/research/{mpi-sws,osu,epfl,tum}.mdx`
- Create: `src/content/updates/.gitkeep`, `src/content/writing/.gitkeep`, `src/content/notebook/.gitkeep`

**Interfaces:**
- Consumes: `BUILD_NOW` (`@/lib/now`), `published` (`@/lib/publish`), `assertKnownThreads`, `sortNewest` (`@/lib/updates`).
- Produces (all from `@/lib/collections`, all async):
  - `getBuilding(): Promise<CollectionEntry<"building">[]>` sorted by `data.order`.
  - `getResearch(): Promise<CollectionEntry<"research">[]>` sorted by `data.order`.
  - `getUpdates(): Promise<CollectionEntry<"updates">[]>` published only, newest first; throws if any update (draft or not) sits in a folder that is not a research thread id.
  - `getWriting()` and `getNotebook()`: published only, newest first.
  - Entry ids: building and research ids are the file names (`leap`, `epfl`); update ids look like `epfl/2026-12-20-first-look`.
  - `education` from `@/data/education`.

- [ ] **Step 1: Write `src/content.config.ts`**

```ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "use YYYY-MM");

const building = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/building" }),
  schema: z.object({
    title: z.string(),
    deck: z.string(),
    order: z.number().int(),
    marginFigure: z.string(),
    facts: z.array(z.string()).min(1),
    stack: z.array(z.string()).min(1),
    award: z.string().optional(),
    diagram: z.enum(["penumbra", "leap", "understudy", "distill"]).optional(),
    previewStat: z.object({ value: z.string(), label: z.string() }).optional(),
  }),
});

const research = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/research" }),
  schema: z.object({
    title: z.string(),
    lab: z.string(),
    labFull: z.string(),
    people: z.array(z.string()).min(1),
    location: z.string(),
    started: month,
    order: z.number().int(),
    tools: z.array(z.string()).min(1),
    cv: z.object({ role: z.string(), bullets: z.array(z.string()).min(1) }),
  }),
});

const updates = defineCollection({
  loader: glob({ pattern: "*/*.mdx", base: "./src/content/updates" }),
  schema: z.object({
    title: z.string().optional(),
    date: z.coerce.date(),
    next: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const writing = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/writing" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

const notebook = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/notebook" }),
  schema: z.object({
    title: z.string().optional(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { building, research, updates, writing, notebook };
```

- [ ] **Step 2: Write `src/lib/collections.ts`**

```ts
import { getCollection } from "astro:content";
import { BUILD_NOW } from "./now";
import { published } from "./publish";
import { assertKnownThreads, sortNewest } from "./updates";

export async function getBuilding() {
  return (await getCollection("building")).sort((a, b) => a.data.order - b.data.order);
}

export async function getResearch() {
  return (await getCollection("research")).sort((a, b) => a.data.order - b.data.order);
}

export async function getUpdates() {
  const [all, threads] = await Promise.all([getCollection("updates"), getResearch()]);
  // Check every entry, drafts included, so a mistyped folder fails the build.
  assertKnownThreads(all, threads.map((t) => t.id));
  return sortNewest(published(all, BUILD_NOW));
}

export async function getWriting() {
  return sortNewest(published(await getCollection("writing"), BUILD_NOW));
}

export async function getNotebook() {
  return sortNewest(published(await getCollection("notebook"), BUILD_NOW));
}
```

- [ ] **Step 3: Write `src/data/education.ts`** (facts copied from the old `profile.ts`)

```ts
export const education = {
  school: "The Ohio State University",
  degree: "B.S. Computer Science",
  location: "Columbus, OH",
  graduation: "May 2028",
  gpa: "3.9 / 4.0",
  honors: ["Dean's List (all 4 semesters)", "University Honors (all 4 semesters)"],
  coursework: [
    "Deep Learning & AI",
    "Systems Programming",
    "Operating Systems",
    "Computer Networking",
    "Data Structures & Algorithms",
    "Full Stack Web Dev",
    "Database Systems",
    "Principles of Programming Languages",
    "Computer Organization",
    "Discrete Structures",
    "Linear Algebra & Diff. Eq.",
    "Digital Logic",
  ],
} as const;
```

- [ ] **Step 4: Create the empty collection folders**

```bash
mkdir -p src/content/updates src/content/writing src/content/notebook
touch src/content/updates/.gitkeep src/content/writing/.gitkeep src/content/notebook/.gitkeep
```

- [ ] **Step 5: Write the five Building entries.** Every statement below is taken from the pre-redesign `src/data/projects.ts` (`git show main:src/data/projects.ts`); do not add claims.

`src/content/building/penumbra-fhe.mdx`:
```mdx
---
title: Penumbra-FHE
deck: Machine-learning inference that never leaves ciphertext, in Rust
order: 1
marginFigure: 8 operations
facts:
  - 8 operations hand-mapped to tfhe-rs
  - inputs and outputs stay encrypted
stack: [Rust, tfhe-rs, PyO3, ONNX, PyTorch, Rayon, Python 3.12]
diagram: penumbra
previewStat:
  value: 8 ops
  label: hand-mapped to tfhe-rs
---
Penumbra-FHE runs trained PyTorch, scikit-learn and XGBoost models under fully homomorphic encryption. Inputs and outputs stay in ciphertext from start to finish.

It is built as a narrow-waist, three-layer design. ONNX graphs are lowered to a versioned intermediate representation, and that representation is executed on tfhe-rs primitives. A PyO3 bridge connects it to Python, and the results are bit-for-bit exact.

Eight operations are mapped to tfhe-rs by hand.
```

`src/content/building/leap.mdx`:
```mdx
---
title: LEAP
deck: Runs Llama 3 70B across a ring of consumer devices, in C++20
order: 2
marginFigure: 4× smaller
facts:
  - 4× smaller footprint with INT8
  - zero-copy kernel transport
stack: [C++20, AVX2 and NEON, OpenMP, a Linux kernel module, LibTorch, CMake]
diagram: leap
previewStat:
  value: 4×
  label: smaller footprint (INT8)
---
LEAP is a distributed inference engine for large language models. It splits a model such as Llama 3 70B across a ring of ordinary devices using pipeline parallelism, so no single machine has to hold the whole model in VRAM.

The compute kernels are hand-written for AVX2 and NEON. Devices pass activations to each other through a zero-copy transport implemented as a Linux kernel module, and weights are stored in a custom INT8 and FP32 serializer format.
```

`src/content/building/understudy.mdx`:
```mdx
---
title: Understudy
deck: An incident-response agent whose actions are vetoed by a formal safety check
order: 3
marginFigure: Z3 veto
facts:
  - Z3 SMT formal safety veto
  - rehearsal across a fleet of twins
stack: [Python 3.12, Kubernetes, Z3 SMT, LangGraph, FastAPI, Prometheus, PostgreSQL, Docker and k3d]
diagram: understudy
previewStat:
  value: Z3 SMT
  label: formal safety veto
---
Understudy is an incident-response agent. Before it touches production, it rehearses candidate fixes in isolated Kubernetes twin environments that receive live-mirrored traffic.

A deterministic rubric scores the candidates in parallel. A Z3-backed SMT safety kernel then checks system invariants and vetoes unsafe actions.
```

`src/content/building/distill.mdx`:
```mdx
---
title: Distill
deck: Prompt compression with a fine-tuned BERT classifier; third place, NextHacks 2026
order: 4
marginFigure: 68% fewer tokens
facts:
  - 68% token reduction
  - "about 1.3% accuracy loss"
award: Third place, The Token Company track, NextHacks 2026
stack: [PyTorch, BERT, Hugging Face, tiktoken, FastAPI, React 19, Chrome MV3]
diagram: distill
previewStat:
  value: 68%
  label: token reduction
---
Distill compresses LLM prompts. A fine-tuned BERT token classifier scores every token by how necessary it is. A two-tier pruning engine, one tier for context and one for tokens, then cuts the prompt.

A zero-hallucination constraint engine keeps code and structure intact while the rest is pruned.
```

`src/content/building/rssi-prediction.mdx`:
```mdx
---
title: RSSI Prediction
deck: Predicting indoor Wi-Fi signal strength without a site survey
order: 5
marginFigure: R² 0.975
facts:
  - "R² = 0.975 with Gaussian process regression"
  - 6 machine-learning models benchmarked
stack: [Python 3.11, scikit-learn, TensorFlow, NumPy, Matplotlib]
---
RSSI Prediction models and visualizes indoor wireless signal strength without a physical site survey.

It combines a log-distance path-loss model with ray tracing to synthesize training data, benchmarks six machine-learning and deep-learning models, and renders 2D coverage heatmaps. Gaussian process regression performed best, at R² = 0.975.
```

- [ ] **Step 6: Write the four Research threads.** Sources: old `src/data/experience.ts` `research` array and `profile.ts` about text. No numbers appear in the page bodies (spec: no unpublished results); the `cv.bullets` reuse the already-public resume bullets verbatim.

`src/content/research/mpi-sws.mdx`:
```mdx
---
title: Distributed graph learning
lab: Max Planck Institute for Software Systems
labFull: Max Planck Institute for Software Systems
people: [Dr. Laurent Bindschaedler]
location: Remote
started: "2026-11"
order: 1
tools: [Distributed systems, Graph learning, Communication-cost analysis, Systems-bug testing]
cv:
  role: Distributed Graph Learning
  bullets:
    - Designing a communication-cost study of gradient traffic and partition-switch data movement; cataloging load, concurrency, interleaving, and memory-pressure conditions for reproducible systems-bug testing.
---
I'm studying how much communication distributed graph learning needs, from gradient traffic between workers to the data that moves when training switches partitions.

I'm also looking for a way to trigger systems bugs reproducibly. For that I'm cataloging the load, concurrency, interleaving and memory-pressure conditions under which they show up.

I'm working with Dr. Laurent Bindschaedler at the Max Planck Institute for Software Systems. The work is remote.
```

`src/content/research/osu.mdx`:
```mdx
---
title: Resource-aware multi-agent LLM systems
lab: Ohio State
labFull: The Ohio State University
people: [Dr. Eylem Ekici, Atena Nourzad]
location: Columbus, OH
started: "2026-11"
order: 2
tools: [Multi-agent LLMs, Generator–checker evaluation, Cost-aware inference, Evaluation design]
cv:
  role: Resource-Aware Multi-Agent LLM Systems
  bullets:
    - Designing generator–checker evaluations of accuracy, inference cost, and budget overruns, isolating model-selection strategies under fixed prompts, collaboration structure, spending caps, and stopping rules.
---
I'm studying how model-selection strategies trade off accuracy, inference cost and budget overruns in multi-agent LLM systems that run under a fixed spending cap.

I'm designing generator–checker evaluations. They hold the prompts, the collaboration structure, the spending caps and the stopping rules fixed, so the effect of model selection can be isolated.

I'm working with Dr. Eylem Ekici and Atena Nourzad at Ohio State.
```

`src/content/research/epfl.mdx`:
```mdx
---
title: GPU resource sharing for robotic learning
lab: EPFL
labFull: EPFL (École polytechnique fédérale de Lausanne)
people: [Dr. Sanidhya Kashyap, Haodong Zheng]
location: Remote
started: "2026-10"
order: 3
tools: [CUDA, OpenGL, NVIDIA A100, Nsight, GPU scheduling]
cv:
  role: GPU Resource Sharing for Robotic Learning
  bullets:
    - Characterized native OpenGL/CUDA scheduling on an A100 across 60 configurations and 12 Nsight profiles; identified evidence of time-slicing rather than spatial co-execution under the tested standard APIs.
    - Validated all 60 configurations through timestamp replay; added output and latency checks that rejected 8 fault scenarios and passed 10 normal runs.
---
Robotic learning runs graphics rendering and CUDA compute on the same GPU. I'm testing whether OpenGL and CUDA workloads can share one GPU spatially, running at the same time on different parts of it.

On an A100 with the standard APIs, what I see so far points to time-slicing instead: the two workloads take turns.

I'm working with Dr. Sanidhya Kashyap and Haodong Zheng at EPFL. The work is remote.
```

`src/content/research/tum.mdx`:
```mdx
---
title: GPU TLB characterization
lab: TU Munich
labFull: Technical University of Munich
people: [Dr. Martin Schulz, Stepan Vanecek]
location: Remote
started: "2026-10"
order: 4
tools: [CUDA, V100, A100, H100, GPU TLB, Microbenchmarking]
cv:
  role: GPU TLB Characterization
  bullets:
    - Built a standalone CUDA pointer-chasing benchmark on V100, A100, and H100, isolating translation overhead from cache effects through controlled layouts, per-load timing, and fixed-address differential analysis.
    - Observed a 16-to-17-page step at 2 MiB granularity on V100/A100, spacing-dependent H100 behavior, and second-level latency rises beyond approximately 8 GiB/64 GiB on V100/H100 under tested access patterns.
---
I'm building a CUDA benchmark that characterizes GPU TLBs on the V100, A100 and H100, for MT4G.

The benchmark chases pointers through memory with controlled layouts and times each load, so that address-translation overhead can be separated from cache effects.

I'm working with Dr. Martin Schulz and Stepan Vanecek at TU Munich. The work is remote.
```

- [ ] **Step 7: Validate the schemas**

Run: `pnpm exec astro sync && pnpm exec astro check`
Expected: `0 errors, 0 warnings` (hints are fine). A schema error names the file and field.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: content collections with building and research entries"
```

---

### Task 5: Motion layer, diagrams, and the Home page

**Files:**
- Create: `src/styles/motion.css`, `src/lib/diagrams.ts`, `src/scripts/{env,rules,scroll,cursor,preview,main}.ts`, `src/pages/index.astro` (replaces the skeleton), `playwright.config.ts`, `e2e/home.spec.ts`
- Modify: `src/layouts/Base.astro` (import `motion.css`, add the script)

**Interfaces:**
- Consumes: `Base`, `Row`, `SectionHead`, collection helpers, `education`, date helpers.
- Produces:
  - `previewHtml({ diagram?: DiagramName; stat?: { value: string; label: string }; tagline: string }): string` and `figures: Record<DiagramName, { svg: string; caption: string }>`, `type DiagramName = "penumbra" | "leap" | "understudy" | "distill"` from `@/lib/diagrams`.
  - Browser events: `hk:scroll` (dispatched on `document` by Lenis' scroll handler), `hk:modal` (`CustomEvent<boolean>` that a modal dispatches on `document`; the scroll script stops/starts Lenis).
  - DOM contracts: elements with `data-drift="<factor>"` get `translate` drift; `.sh .fill` draws when `.sh` scrolls into view; `.row` elements containing `<template data-preview-tpl>` show the floating `#preview`; `#cur` is the cursor; `html.has-cursor`, `html.modal-open`, `html.lenis`.

- [ ] **Step 1: Write the e2e spec first and see it fail**

`playwright.config.ts`:
```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: [["list"]],
  use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:4321", viewport: { width: 1365, height: 900 } },
  webServer: {
    // CI builds once before running tests; locally build here so the spec runs against fresh output.
    command: process.env.CI ? "pnpm preview --port 4321" : "pnpm build:site && pnpm preview --port 4321",
    url: "http://localhost:4321",
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
```

`e2e/home.spec.ts`:
```ts
import { expect, test } from "@playwright/test";

test.describe("home", () => {
  test("shows the masthead, lede and sections with their rows", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Harikeshav Rameshkumar" })).toBeVisible();
    await expect(page.locator(".lede")).toContainText("I build low-level systems and production AI.");
    await expect(page.locator('section[aria-labelledby="h-building"] .row')).toHaveCount(5);
    await expect(page.locator('section[aria-labelledby="h-research"] .row')).toHaveCount(4);
    await expect(page.getByRole("heading", { level: 2, name: "Writing" })).toBeVisible();
  });

  test("custom cursor changes shape over links, rows and text", async ({ page }) => {
    await page.goto("/");
    const cur = page.locator("#cur");
    await page.mouse.move(600, 400);
    await expect(cur).toHaveClass(/\bon\b/);
    await expect(page.locator("html")).toHaveClass(/has-cursor/);
    await page.getByRole("link", { name: "GitHub" }).first().hover();
    await expect(cur).toHaveClass(/\blink\b/);
    await page.getByRole("link", { name: /^LEAP/ }).hover();
    await expect(cur).toHaveClass(/\brow\b/);
    await page.locator(".lede").hover();
    await expect(cur).toHaveClass(/\btext\b/);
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
    await page.getByRole("link", { name: /^LEAP/ }).hover();
    const pv = page.locator("#preview");
    await expect(pv).toHaveClass(/\bon\b/);
    await expect(pv.locator("svg")).toBeVisible();
    await expect(pv.locator(".stat")).toContainText("4×");
  });

  test("scrolling is inertial, not instant", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(300, 300);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(80);
    const early = await page.evaluate(() => window.scrollY);
    await page.waitForTimeout(2200);
    const final = await page.evaluate(() => window.scrollY);
    expect(final).toBeGreaterThan(200);
    expect(final).toBeLessThan(300);
    expect(early).toBeLessThan(final * 0.75);
  });

  test("section rules draw in when their heading is on screen", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('section[aria-labelledby="h-building"] .fill')).toHaveClass(/\bin\b/);
  });

  test("no horizontal scroll at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("turns off the cursor, preview, smooth scroll and animations", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(600, 400);
    await expect(page.locator("#cur")).toHaveCount(0);
    await expect(page.locator("#preview")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/lenis/);
    await expect(page.locator("html")).not.toHaveClass(/has-cursor/);
    const fill = await page.locator('section[aria-labelledby="h-building"] .fill').evaluate((el) => getComputedStyle(el).transform);
    expect(fill).toBe("none");
    const anim = await page.locator(".lede-wrap").evaluate((el) => getComputedStyle(el).animationName);
    expect(anim).toBe("none");
  });
});

test.describe("touch", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("has no custom cursor or preview", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#cur")).toHaveCount(0);
    await expect(page.locator("#preview")).toHaveCount(0);
  });
});
```

Run: `pnpm exec playwright install chromium && pnpm test:e2e`
Expected: FAIL (the Home page is still the skeleton).

- [ ] **Step 2: Write `src/styles/motion.css`**

```css
:root { --ease: cubic-bezier(0.2, 0.75, 0.1, 1); --ease-io: cubic-bezier(0.6, 0, 0.1, 1); }

/* Page transitions: native cross-document View Transitions. */
@view-transition { navigation: auto; }
::view-transition-old(root), ::view-transition-new(root) { animation-duration: 0.4s; animation-timing-function: var(--ease); }
::view-transition-group(*) { animation-duration: 0.55s; animation-timing-function: var(--ease); }
.strip { view-transition-name: strip; }

/* First-load choreography. Arrivals from another page on this site skip it (html.nav). */
.rise { animation: rise 0.55s var(--ease) both; animation-delay: calc(var(--i, 0) * 70ms); }
@keyframes rise { from { opacity: 0; transform: translateY(6px); } }
.nav .rise, .nav .ln > span, .nav .draw { animation: none; }

/* Masthead: each line of the name rises out of a mask. */
.ln { display: block; overflow: hidden; padding-bottom: 0.14em; margin-bottom: -0.14em; }
.ln > span { display: block; animation: lineup 1s var(--ease) both; animation-delay: calc(var(--d, 0) * 110ms + 100ms); }
@keyframes lineup { from { transform: translateY(105%); } }

/* Rules draw in from the left. */
.draw { transform-origin: left; animation: draw 1.1s var(--ease-io) both; animation-delay: var(--dd, 0ms); }
@keyframes draw { from { transform: scaleX(0); } }

/* Section hairlines draw once when their heading scrolls into view. */
.js .sh .fill { transform: scaleX(0); transform-origin: left; transition: transform 1.2s var(--ease-io); }
.js .sh .fill.in { transform: none; }

/* Nav: underline draws in. */
.strip nav a, .strip nav button {
  background: linear-gradient(var(--ink), var(--ink)) 0 100% / 0 1px no-repeat;
  padding-bottom: 2px;
  transition: color 0.2s, background-size 0.35s var(--ease);
}
.strip nav a:hover, .strip nav a:focus-visible, .strip nav button:hover, .strip nav button:focus-visible { background-size: 100% 1px; }

/* Rows: siblings fade, title nudges, arrow slides, margin figure warms. */
.row { transition: opacity 0.4s var(--ease); }
.rows:hover > .row:not(:hover),
.rows:has(:focus-visible) > .row:not(:has(:focus-visible)) { opacity: 0.4; }
.row .t { display: inline-block; transition: transform 0.45s var(--ease); }
.row:hover .t, .row > a:focus-visible .t { transform: translateX(0.3rem); }
.row .arrow { transition: opacity 0.3s ease, transform 0.45s var(--ease); }
.row .m { transition: color 0.3s ease; }
.row:hover .m { color: var(--accent); }
#preview { transition: opacity 0.25s ease; }

/* Custom cursor: dot, ring on links, larger ring on rows, thin bar over text. */
#cur { position: fixed; left: 0; top: 0; z-index: 100; pointer-events: none; opacity: 0; transition: opacity 0.25s ease; will-change: transform; }
#cur.on { opacity: 1; }
#cur i {
  position: absolute; left: 0; top: 0; display: block;
  width: var(--w, 8px); height: var(--h, 8px); translate: -50% -50%;
  border-radius: var(--r, 50%); background: var(--fill, var(--ink)); border: 1px solid var(--bc, var(--ink));
  transition: width 0.4s var(--ease), height 0.4s var(--ease), border-radius 0.4s var(--ease), background-color 0.3s ease, border-color 0.3s ease, scale 0.25s var(--ease);
}
#cur.link { --w: 28px; --h: 28px; --fill: transparent; --bc: var(--accent); }
#cur.row { --w: 52px; --h: 52px; --fill: transparent; --bc: var(--accent); }
#cur.text { --w: 2px; --h: 26px; --r: 1px; }
#cur.down i { scale: 0.78; }
html.has-cursor, html.has-cursor * { cursor: none !important; }
/* The search dialog lives in the top layer, above #cur: give the native cursor back while it is open. */
html.modal-open #cur { display: none; }
html.modal-open, html.modal-open * { cursor: auto !important; }

@media (prefers-reduced-motion: reduce) {
  .rise, .ln > span, .draw { animation: none; }
  .js .sh .fill { transform: none; transition: none; }
  .row, .row .t, .row .arrow, .row .m, .strip nav a, .strip nav button, #preview { transition: none; }
  .row:hover .t, .row > a:focus-visible .t { transform: none; }
  .u { transition: none; }
  @view-transition { navigation: none; }
}
```

- [ ] **Step 3: Write `src/lib/diagrams.ts`**

```ts
export type DiagramName = "penumbra" | "leap" | "understudy" | "distill";

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

interface Style { head: number; textDy: number }
const SMALL: Style = { head: 3, textDy: 3 };
const LARGE: Style = { head: 5, textDy: 5 };

const box = (st: Style, x: number, y: number, w: number, h: number, label: string, accent = false): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${accent ? ' stroke="var(--accent)"' : ""}/>` +
  `<text x="${x + w / 2}" y="${y + h / 2 + st.textDy}" text-anchor="middle" fill="currentColor" stroke="none">${esc(label)}</text>`;

const arrow = (st: Style, x1: number, y: number, x2: number): string =>
  `<path d="M${x1} ${y}H${x2}M${x2 - st.head - 1} ${y - st.head}L${x2} ${y}L${x2 - st.head - 1} ${y + st.head}"/>`;

const label = (x: number, y: number, text: string, italic = false): string =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="currentColor" stroke="none"${italic ? ' font-style="italic"' : ""}>${esc(text)}</text>`;

const preview = (body: string): string =>
  `<svg viewBox="0 0 280 96" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true" font-family="JetBrains Mono Variable, ui-monospace, monospace" font-size="9">${body}</svg>`;

const figure = (aria: string, body: string): string =>
  `<svg viewBox="0 0 640 170" fill="none" stroke="currentColor" stroke-width="1.25" role="img" aria-label="${esc(aria)}" font-family="Newsreader Variable, serif" font-size="15">${body}</svg>`;

const tokens = (x0: number, y: number, dim: Set<number>, count: number, step: number, w: number, h: number): string =>
  Array.from({ length: count }, (_, i) =>
    dim.has(i)
      ? `<rect x="${x0 + i * step}" y="${y}" width="${w}" height="${h}" stroke-dasharray="1 2" opacity=".45"/>`
      : `<rect x="${x0 + i * step}" y="${y}" width="${w}" height="${h}" fill="var(--accent)" stroke="none"/>`,
  ).join("");

const DIM = new Set([1, 2, 4, 5, 7, 8, 10, 11, 12, 14, 15, 17, 18, 19, 21, 22, 24, 25, 27, 28, 30, 31, 33]);
const KEPT = 34 - DIM.size; // 11 of 34 tokens survive

export const previews: Record<DiagramName, string> = {
  penumbra: preview(
    box(SMALL, 4, 34, 52, 28, "ONNX") + arrow(SMALL, 56, 48, 82) +
      box(SMALL, 82, 34, 52, 28, "IR") + arrow(SMALL, 134, 48, 160) +
      box(SMALL, 160, 34, 62, 28, "tfhe-rs", true) +
      `<path d="M222 48H276" stroke-dasharray="2 3"/>` + label(249, 30, "ciphertext") +
      `<path d="M4 78H276" stroke-dasharray="2 3"/>` + label(140, 92, "inputs never leave ciphertext"),
  ),
  leap: preview(
    [60, 140, 220].map((x, i) => box(SMALL, x - 32, 8, 64, 26, `dev ${i + 1}`, i === 1)).join("") +
      arrow(SMALL, 92, 21, 108) + arrow(SMALL, 172, 21, 188) +
      `<path d="M252 34V70H28V34"/><path d="M24 38L28 34L32 38"/>` + label(140, 86, "pipeline-parallel ring"),
  ),
  understudy: preview(
    box(SMALL, 4, 8, 60, 20, "twin 1") + box(SMALL, 4, 38, 60, 20, "twin 2") + box(SMALL, 4, 68, 60, 20, "twin N") +
      arrow(SMALL, 64, 18, 100) + arrow(SMALL, 64, 48, 100) + arrow(SMALL, 64, 78, 100) +
      box(SMALL, 100, 30, 70, 36, "rubric") + arrow(SMALL, 170, 48, 196) +
      box(SMALL, 196, 30, 52, 36, "Z3", true) + arrow(SMALL, 248, 48, 276) + label(262, 66, "prod"),
  ),
  distill: preview(
    `<text x="4" y="18" fill="currentColor" stroke="none">prompt</text>` + tokens(4, 24, DIM, 34, 8, 6, 14) +
      `<text x="4" y="62" fill="currentColor" stroke="none">kept</text>` + tokens(4, 68, new Set(), KEPT, 8, 6, 14),
  ),
};

export const figures: Record<DiagramName, { svg: string; caption: string }> = {
  penumbra: {
    svg: figure(
      "ONNX graph, versioned IR, tfhe-rs operations on ciphertext",
      box(LARGE, 10, 20, 130, 56, "ONNX graph") + arrow(LARGE, 140, 48, 190) +
        box(LARGE, 190, 20, 130, 56, "Versioned IR") + arrow(LARGE, 320, 48, 370) +
        box(LARGE, 370, 20, 130, 56, "tfhe-rs", true) + arrow(LARGE, 500, 48, 540) + label(583, 53, "ciphertext") +
        `<path d="M10 118H630" stroke-dasharray="2 4"/>` + label(320, 150, "inputs and outputs stay in ciphertext", true),
    ),
    caption: "Figure 1. A model becomes an ONNX graph, then a versioned IR, then tfhe-rs operations on ciphertext.",
  },
  leap: {
    svg: figure(
      "Three devices in a ring passing activations",
      box(LARGE, 40, 20, 130, 50, "device 1") + box(LARGE, 255, 20, 130, 50, "device 2", true) + box(LARGE, 470, 20, 130, 50, "device 3") +
        arrow(LARGE, 170, 45, 255) + arrow(LARGE, 385, 45, 470) +
        `<path d="M535 70V130H105V70M100 78L105 70L110 78"/>` + label(320, 152, "pipeline-parallel ring", true),
    ),
    caption: "Figure 1. Pipeline-parallel ring, three devices shown.",
  },
  understudy: {
    svg: figure(
      "Candidate fixes rehearsed on twins, scored by a rubric, checked by a Z3 safety kernel, then applied to production",
      box(LARGE, 10, 8, 110, 34, "twin 1") + box(LARGE, 10, 56, 110, 34, "twin 2") + box(LARGE, 10, 104, 110, 34, "twin N") +
        `<path d="M120 25H160M120 73H160M120 121H160M160 25V121"/>` + arrow(LARGE, 160, 73, 200) +
        box(LARGE, 200, 53, 110, 40, "rubric") + arrow(LARGE, 310, 73, 350) +
        box(LARGE, 350, 43, 120, 60, "Z3 safety kernel", true) + arrow(LARGE, 470, 73, 510) +
        box(LARGE, 510, 53, 120, 40, "production") + label(320, 162, "rehearse on twins, then a formal veto", true),
    ),
    caption: "Figure 1. Candidate fixes are rehearsed on twins and scored, then checked by the Z3 safety kernel before production.",
  },
  distill: {
    svg: figure(
      "A classifier scores each prompt token and only the necessary tokens are kept",
      `<text x="10" y="24" fill="currentColor" stroke="none">prompt</text>` + tokens(10, 34, DIM, 34, 15, 11, 22) +
        `<path d="M320 56V70M315 65L320 70L325 65"/>` + box(LARGE, 220, 72, 200, 32, "BERT scores each token") +
        `<path d="M320 104V120M315 115L320 120L325 115"/>` +
        `<text x="10" y="148" fill="currentColor" stroke="none">kept</text>` + tokens(60, 128, new Set(), KEPT, 15, 11, 22) +
        label(320, 164, "illustrative", true),
    ),
    caption: "Figure 1. A classifier scores each token and only the necessary ones are kept (illustrative).",
  },
};

export interface PreviewInput {
  diagram?: DiagramName;
  stat?: { value: string; label: string };
  tagline: string;
}

/** HTML placed inside <template data-preview-tpl>; the browser script copies it into #preview. */
export function previewHtml({ diagram, stat, tagline }: PreviewInput): string {
  if (diagram && stat) {
    return `${previews[diagram]}<div class="stat"><b>${esc(stat.value)}</b> ${esc(stat.label)}</div>`;
  }
  return `<div class="tag">${esc(tagline)}</div>`;
}
```

- [ ] **Step 4: Write the browser scripts**

`src/scripts/env.ts`:
```ts
export const reduceMotion = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = (): boolean => matchMedia("(hover: hover) and (pointer: fine)").matches;
```

`src/scripts/rules.ts`:
```ts
import { reduceMotion } from "./env";

/** Section hairlines draw once when their heading enters the viewport. */
export function initRules(): void {
  const heads = [...document.querySelectorAll<HTMLElement>(".sh")];
  const reveal = (h: Element) => h.querySelector(".fill")?.classList.add("in");
  if (reduceMotion() || !("IntersectionObserver" in window)) {
    heads.forEach(reveal);
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        reveal(e.target);
        io.unobserve(e.target);
      }
    },
    { threshold: 0.9, rootMargin: "0px 0px -8% 0px" },
  );
  heads.forEach((h) => io.observe(h));
}
```

`src/scripts/scroll.ts`:
```ts
import Lenis from "lenis";
import { reduceMotion } from "./env";

/** Heavy, smooth scroll. Native touch scrolling is untouched; skipped under reduced motion. */
export function initSmoothScroll(): void {
  if (reduceMotion()) return;
  const lenis = new Lenis({
    autoRaf: true,
    lerp: 0.055,
    wheelMultiplier: 0.85,
    anchors: true,
    stopInertiaOnNavigate: true,
  });
  const drift = [...document.querySelectorAll<HTMLElement>("[data-drift]")];
  const preview = document.getElementById("preview");
  lenis.on("scroll", ({ scroll, velocity }: { scroll: number; velocity: number }) => {
    for (const el of drift) el.style.translate = `0 ${(scroll * Number(el.dataset.drift)).toFixed(2)}px`;
    if (Math.abs(velocity) > 0.4) preview?.classList.remove("on");
    document.dispatchEvent(new CustomEvent("hk:scroll"));
  });
  document.addEventListener("hk:modal", (e) => {
    if ((e as CustomEvent<boolean>).detail) lenis.stop();
    else lenis.start();
  });
}
```

`src/scripts/cursor.ts`:
```ts
import { finePointer, reduceMotion } from "./env";

type Mode = "" | "link" | "row" | "text";

function modeOf(target: EventTarget | null): Mode {
  if (!(target instanceof Element)) return "";
  if (target.closest(".row")) return "row";
  if (target.closest("a, button, summary, [role=button], [role=option]")) return "link";
  if (target.closest("p, h1, h2, h3, li, .deck")) return "text";
  return "";
}

export function initCursor(): void {
  if (!finePointer() || reduceMotion()) return;
  const root = document.documentElement;
  const cur = document.createElement("div");
  cur.id = "cur";
  cur.setAttribute("aria-hidden", "true");
  cur.innerHTML = "<i></i>";
  document.body.append(cur);

  let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
  let shown = false, down = false, mode: Mode = "";

  const paint = () => {
    cur.className = [shown ? "on" : "", mode, down ? "down" : ""].filter(Boolean).join(" ");
  };
  const place = () => {
    cur.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
  };
  const frame = () => {
    cx += (x - cx) * 0.3;
    cy += (y - cy) * 0.3;
    place();
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(frame) : 0;
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const show = () => {
    if (shown) return;
    shown = true;
    cx = x; cy = y;
    place();
    root.classList.add("has-cursor");
    paint();
  };
  const hide = () => {
    shown = false;
    root.classList.remove("has-cursor");
    paint();
  };

  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    x = e.clientX; y = e.clientY;
    show();
    mode = modeOf(e.target);
    paint();
    kick();
  }, { passive: true });
  addEventListener("pointerdown", () => { down = true; paint(); });
  addEventListener("pointerup", () => { down = false; paint(); });
  root.addEventListener("pointerleave", hide);
  addEventListener("blur", hide);

  // Inertial scrolling moves content under a still pointer: re-evaluate what is there.
  document.addEventListener("hk:scroll", () => {
    if (!shown) return;
    mode = modeOf(document.elementFromPoint(x, y));
    paint();
  });

  // Keep the cursor continuous across page transitions.
  addEventListener("pagehide", () => {
    if (shown) sessionStorage.setItem("hk-cur", `${x},${y}`);
    else sessionStorage.removeItem("hk-cur");
  });
  const last = sessionStorage.getItem("hk-cur");
  if (last) {
    const [lx, ly] = last.split(",").map(Number);
    if (Number.isFinite(lx) && Number.isFinite(ly)) {
      x = lx; y = ly;
      show();
      kick();
    }
  }
}
```

`src/scripts/preview.ts`:
```ts
import { finePointer, reduceMotion } from "./env";

export function initPreview(): void {
  if (!finePointer() || reduceMotion()) return;
  const rows = [...document.querySelectorAll<HTMLElement>(".row")].filter((r) =>
    r.querySelector("template[data-preview-tpl]"),
  );
  if (rows.length === 0) return;

  const pv = document.createElement("div");
  pv.id = "preview";
  pv.setAttribute("aria-hidden", "true");
  document.body.append(pv);

  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const tick = () => {
    x += (tx - x) * 0.22;
    y += (ty - y) * 0.22;
    pv.style.transform = `translate(${x}px, ${y}px)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
  };
  const place = (e: PointerEvent) => {
    const w = pv.offsetWidth, h = pv.offsetHeight;
    tx = Math.min(e.clientX + 44, innerWidth - w - 16);
    ty = Math.min(Math.max(e.clientY - h / 2, 12), innerHeight - h - 12);
    if (!raf) raf = requestAnimationFrame(tick);
  };

  for (const row of rows) {
    const tpl = row.querySelector<HTMLTemplateElement>("template[data-preview-tpl]");
    if (!tpl) continue;
    row.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      pv.innerHTML = tpl.innerHTML;
      place(e);
      x = tx; y = ty;
      pv.style.transform = `translate(${x}px, ${y}px)`;
      pv.classList.add("on");
    });
    row.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      place(e);
      pv.classList.add("on"); // returns after inertial scrolling hid it
    });
    row.addEventListener("pointerleave", () => pv.classList.remove("on"));
  }
}
```

`src/scripts/main.ts`:
```ts
import { initCursor } from "./cursor";
import { initPreview } from "./preview";
import { initRules } from "./rules";
import { initSmoothScroll } from "./scroll";

// Order matters: preview creates #preview, which the scroll handler looks up.
initRules();
initPreview();
initCursor();
initSmoothScroll();
```

- [ ] **Step 5: Wire styles and script into `Base.astro`**

After `import "@/styles/global.css";` add `import "@/styles/motion.css";`. Immediately before `</body>` add:
```astro
    <script>
      import "@/scripts/main";
    </script>
```

- [ ] **Step 6: Write the Home page** (`src/pages/index.astro`, replacing the skeleton)

```astro
---
import Base from "@/layouts/Base.astro";
import Row from "@/components/Row.astro";
import SectionHead from "@/components/SectionHead.astro";
import { SITE } from "@/lib/site";
import { education } from "@/data/education";
import { getBuilding, getResearch, getUpdates, getWriting } from "@/lib/collections";
import { latestByThread } from "@/lib/updates";
import { formatShortDay, formatShortMonthYear } from "@/lib/dates";
import { previewHtml } from "@/lib/diagrams";

const [building, research, updates, writing] = await Promise.all([
  getBuilding(), getResearch(), getUpdates(), getWriting(),
]);
const latest = latestByThread(updates);
const since = (started: string) => `since ${formatShortMonthYear(new Date(`${started}-01T00:00:00Z`))}`;
const recent = writing.slice(0, 5);
---
<Base home description={SITE.description}>
  <header class="mast">
    <h1 data-drift="0.14"><span class="ln" style="--d:0"><span>Harikeshav</span></span>{" "}<span class="ln" style="--d:1"><span>Rameshkumar</span></span></h1>
    <p class="deck rise" data-drift="0.08" style="--i:2">Low-level systems, production AI, and research on GPU and machine-learning systems.</p>
  </header>
  <hr class="thin draw" style="--dd:500ms" />

  <div class="lede-wrap rise" style="--i:3">
    <p class="lede"><span class="sc">I build low-level</span> systems and production AI. I also do research on GPU systems, distributed graph learning and multi-agent LLMs, with groups at MPI-SWS, EPFL, TU Munich and Ohio State, where I’m an undergraduate in computer science.<sup aria-hidden="true">1</sup></p>
    <p class="sidenote"><b aria-hidden="true">1</b>{education.degree}, expected {education.graduation}. GPA {education.gpa}.</p>
  </div>
  <p class="links rise" style="--i:4">
    <a class="u" href="/cv/">CV</a>
    <a class="u" href={SITE.github}>GitHub</a>
    <a class="u" href={SITE.linkedin}>LinkedIn</a>
    <a class="u" href={`mailto:${SITE.email}`}>Email</a>
    <a class="u" href="/rss.xml">RSS</a>
  </p>

  <section class="section rise" style="--i:5" aria-labelledby="h-building">
    <SectionHead id="h-building" title="Building" href="/building/" label="All projects" />
    <ul class="rows">
      {building.map((b) => (
        <Row
          href={`/building/${b.id}/`}
          title={b.data.title}
          desc={b.data.deck}
          margin={b.data.marginFigure}
          vt={`t-${b.id}`}
          preview={{ html: previewHtml({ diagram: b.data.diagram, stat: b.data.previewStat, tagline: b.data.deck }) }}
        />
      ))}
    </ul>
  </section>

  <section class="section rise" style="--i:6" aria-labelledby="h-research">
    <SectionHead id="h-research" title="Research" href="/research/" label="All research" />
    <ul class="rows">
      {research.map((t) => {
        const last = latest.get(t.id);
        return (
          <Row
            href={`/research/${t.id}/`}
            title={t.data.title}
            desc={`${t.data.lab} · ${t.data.people.join(", ")}`}
            margin={last ? `updated ${formatShortDay(last)}` : since(t.data.started)}
            vt={`t-${t.id}`}
          />
        );
      })}
    </ul>
  </section>

  <section class="section rise" style="--i:7" aria-labelledby="h-writing">
    <SectionHead id="h-writing" title="Writing" href="/rss.xml" label="RSS" />
    {recent.length === 0
      ? <p class="empty">The first post is coming soon.</p>
      : (
        <ul class="rows">
          {recent.map((p) => (
            <Row href={`/writing/${p.id}/`} title={p.data.title} desc={p.data.summary} margin={formatShortDay(p.data.date)} vt={`t-${p.id}`} />
          ))}
        </ul>
      )}
  </section>
</Base>
```

- [ ] **Step 7: Build and run the e2e spec**

Run: `pnpm build:site && pnpm test:e2e e2e/home.spec.ts`
Expected: all home tests PASS. If the "no horizontal scroll at 320px" test fails, the offender is usually the `h1`; check `overflow-wrap` and the `.ln` blocks.

- [ ] **Step 8: Lint**

Run: `pnpm lint`
Expected: exit 0.

- [ ] **Step 9: Visual comparison against the mockup**

Serve the mockups (`cd docs/superpowers/mockups && python3 -m http.server 4322`), run `pnpm dev`, and compare `http://localhost:4321/` with `http://localhost:4322/a3-motion.html` at 1365px and 390px, light and dark. Check: masthead mask reveal on first load, rules drawing, row hover fade/nudge/arrow, cursor rings, preview card diagrams (all four), sidenote in the right margin, margin figures in the left margin. Stop both servers.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: motion layer, diagrams and Home page"
```

---

### Task 6: Prose styles and the Building pages

**Files:**
- Create: `src/styles/prose.css`, `src/components/Figure.astro`, `src/pages/building/index.astro`, `src/pages/building/[slug].astro`, `e2e/building.spec.ts`
- Modify: `src/layouts/Base.astro` (import `prose.css`)

**Interfaces:**
- Consumes: `getBuilding`, `figures`, `previewHtml`, `PageHead`, `Row`.
- Produces: CSS classes `.prose`, `.body`, `.facts`, `.built`, `.toc`, `.entry`, `.next` reused by Tasks 7 to 10; `Figure.astro` props `{ name: DiagramName }`.

- [ ] **Step 1: Write the e2e spec first**

`e2e/building.spec.ts`:
```ts
import { expect, test } from "@playwright/test";

test("building index lists the five projects", async ({ page }) => {
  await page.goto("/building/");
  await expect(page.getByRole("heading", { level: 1, name: "Building" })).toBeVisible();
  await expect(page.locator(".row")).toHaveCount(5);
});

test("a project page shows title, facts, prose, figure and stack", async ({ page }) => {
  await page.goto("/building/leap/");
  await expect(page.getByRole("heading", { level: 1, name: "LEAP" })).toBeVisible();
  await expect(page.locator(".facts")).toContainText("4× smaller footprint with INT8");
  await expect(page.locator(".prose")).toContainText("pipeline parallelism");
  await expect(page.locator("figure svg")).toBeVisible();
  await expect(page.locator("figcaption")).toContainText("Figure 1.");
  await expect(page.locator(".built")).toContainText("C++20");
  await expect(page.getByRole("link", { name: /Building/ }).first()).toBeVisible();
});

test("a project without a diagram has no figure", async ({ page }) => {
  await page.goto("/building/rssi-prediction/");
  await expect(page.locator("figure")).toHaveCount(0);
});

test("the home row title and the page title share a view-transition name", async ({ page }) => {
  await page.goto("/");
  const row = await page.getByRole("link", { name: /^LEAP/ }).locator(".t").evaluate((el) => (el as HTMLElement).style.viewTransitionName);
  await page.goto("/building/leap/");
  const h1 = await page.locator("h1").evaluate((el) => (el as HTMLElement).style.viewTransitionName);
  expect(row).toBe("t-leap");
  expect(h1).toBe(row);
});
```
Run: `pnpm test:e2e e2e/building.spec.ts` → Expected: FAIL (404s).

- [ ] **Step 2: Write `src/styles/prose.css`**

```css
.body { position: relative; }
.prose p { font-size: 1.1875rem; line-height: 1.6; max-width: 34rem; }
.prose p + p, .prose ul + p, .prose ol + p { margin-top: 1.1rem; }
.prose h2 { margin: 2.5rem 0 0.7rem; font-size: 1.1rem; font-weight: 520; font-variant-caps: all-small-caps; letter-spacing: 0.09em; }
.prose h3 { margin: 1.8rem 0 0.5rem; font-size: 1.2rem; font-weight: 520; }
.prose ul, .prose ol { max-width: 34rem; padding-left: 1.25rem; margin: 1rem 0; }
.prose li { margin-top: 0.3rem; }
.prose a { color: var(--accent); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
.prose a:hover { text-decoration-color: transparent; }
.prose blockquote { margin: 1.5rem 0; padding-left: 1rem; border-left: 1px solid var(--rule); font-style: italic; color: var(--muted); max-width: 34rem; }
.prose hr { border: 0; border-top: 1px solid var(--rule); margin: 2.5rem 0; }
.prose :not(pre) > code { font: 0.85em var(--mono); padding: 0 0.15em; background: color-mix(in srgb, var(--ink) 6%, transparent); }
.prose img { display: block; height: auto; margin: 1.75rem 0; }
.prose figure { margin: 2rem 0; }
.prose figcaption { margin-top: 0.5rem; font-size: 0.9rem; font-style: italic; color: var(--muted); }
.prose table { border-collapse: collapse; font-size: 1rem; margin: 1.5rem 0; max-width: 100%; display: block; overflow-x: auto; }
.prose th, .prose td { padding: 0.35rem 0.9rem 0.35rem 0; border-bottom: 1px solid var(--rule); text-align: left; font-variant-numeric: tabular-nums; }

/* Shiki dual theme: light by default, dark follows the system. */
.prose pre.astro-code { margin: 1.5rem 0; padding: 0.9rem 1rem; overflow-x: auto; border: 1px solid var(--rule); background: transparent !important; font: 0.85rem/1.55 var(--mono); }
.prose pre.astro-code code { font: inherit; }
@media (prefers-color-scheme: dark) {
  .astro-code, .astro-code span { color: var(--shiki-dark) !important; }
}

/* GFM footnotes */
.prose section[data-footnotes] { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid var(--rule); font-size: 0.95rem; color: var(--muted); }
.prose section[data-footnotes] h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.prose section[data-footnotes] ol { padding-left: 1.1rem; }
.prose sup a { text-decoration: none; }

/* Key facts in the left margin on wide screens, above the prose otherwise. */
.facts { list-style: none; padding: 0; margin-bottom: 1.25rem; }
.facts .m { display: block; font-style: italic; font-size: 0.9375rem; color: var(--muted); }
@media (min-width: 66rem) {
  .facts { position: absolute; right: calc(100% + 1.75rem); width: 9rem; text-align: right; top: 0.35rem; margin: 0; }
  .facts .m + .m { margin-top: 1.1rem; }
}

.built { margin-top: 3rem; }
.built h2 { font-size: 1.1rem; font-weight: 520; font-variant-caps: all-small-caps; letter-spacing: 0.09em; margin-bottom: 0.5rem; }
.built p { font-size: 1rem; color: var(--muted); }
.next { margin-top: 2.5rem; font-size: 1.0625rem; }
.next em { color: var(--muted); }

/* Table of contents: right margin (sticky) on wide screens, inline list otherwise. */
.toc { margin-bottom: 2rem; font-size: 0.95rem; }
.toc h2 { font-size: 1rem; font-weight: 520; font-variant-caps: all-small-caps; letter-spacing: 0.09em; margin-bottom: 0.4rem; }
.toc ol { list-style: none; padding: 0; margin: 0; }
.toc li { margin-top: 0.25rem; }
.toc li.sub { padding-left: 0.9rem; }
.toc a { color: var(--muted); }
.toc a:hover { color: var(--ink); }
@media (min-width: 66rem) {
  .toc { position: absolute; top: 0; bottom: 0; left: calc(100% + 2rem); width: 11rem; margin: 0; }
  .toc-inner { position: sticky; top: 2rem; }
}
```
In `Base.astro` add `import "@/styles/prose.css";` after the motion import.

- [ ] **Step 3: Write `Figure.astro`, the index page and the detail page**

`src/components/Figure.astro`:
```astro
---
import { figures, type DiagramName } from "@/lib/diagrams";
interface Props { name: DiagramName }
const { svg, caption } = figures[Astro.props.name];
---
<figure class="rise" style="--i:5">
  <Fragment set:html={svg} />
  <figcaption>{caption}</figcaption>
</figure>
```

`src/pages/building/index.astro`:
```astro
---
import Base from "@/layouts/Base.astro";
import PageHead from "@/components/PageHead.astro";
import Row from "@/components/Row.astro";
import { getBuilding } from "@/lib/collections";
import { previewHtml } from "@/lib/diagrams";

const building = await getBuilding();
---
<Base title="Building" section="building" description="Selected projects: encrypted machine-learning inference, distributed LLM inference, safe incident response, prompt compression and wireless signal prediction.">
  <PageHead title="Building" deck="Selected projects." />
  <ul class="rows rise" style="--i:3">
    {building.map((b) => (
      <Row
        href={`/building/${b.id}/`}
        title={b.data.title}
        desc={b.data.deck}
        margin={b.data.marginFigure}
        vt={`t-${b.id}`}
        preview={{ html: previewHtml({ diagram: b.data.diagram, stat: b.data.previewStat, tagline: b.data.deck }) }}
      />
    ))}
  </ul>
</Base>
```

`src/pages/building/[slug].astro`:
```astro
---
import { render } from "astro:content";
import Base from "@/layouts/Base.astro";
import PageHead from "@/components/PageHead.astro";
import Figure from "@/components/Figure.astro";
import { getBuilding } from "@/lib/collections";

export async function getStaticPaths() {
  const building = await getBuilding();
  return building.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
}

const { entry } = Astro.props;
const { Content } = await render(entry);
const d = entry.data;
const facts = [...d.facts, ...(d.award ? [d.award] : [])];
---
<Base title={d.title} description={d.deck} section="building" type="article" ogImage={`/og/building/${entry.id}.png`}>
  <PageHead title={d.title} deck={d.deck} back={{ href: "/building/", label: "Building" }} vt={`t-${entry.id}`} />
  <div class="body">
    <ul class="facts rise" style="--i:3">{facts.map((f) => <li class="m">{f}</li>)}</ul>
    <div class="prose rise" style="--i:3"><Content /></div>
    {d.diagram && <Figure name={d.diagram} />}
    <section class="built rise" style="--i:6">
      <h2>Built with</h2>
      <p>{d.stack.join(", ")}.</p>
    </section>
  </div>
</Base>
```

- [ ] **Step 4: Run the spec**

Run: `pnpm build:site && pnpm test:e2e e2e/building.spec.ts`
Expected: PASS (4 tests). The OG image path is referenced but not generated until Task 12; that does not fail the build.

- [ ] **Step 5: Visual check and commit**

Compare `/building/leap/` with `docs/superpowers/mockups/a3-leap.html` (facts in the left margin, deck, figure). Open `/building/distill/` and confirm the award appears as the last margin fact and the figure looks right (see the Distill note in Task 5 Step 3).

```bash
pnpm lint && git add -A && git commit -m "feat: building index and project pages with prose styles"
```

---

### Task 7: Research pages, update entries, and the `new:update` scaffold

**Files:**
- Create: `scripts/lib/scaffold.mjs`, `scripts/lib/scaffold.test.mjs`, `scripts/new-update.mjs`, `src/components/Toc.astro`, `src/layouts/Entry.astro`, `src/pages/research/index.astro`, `src/pages/research/[thread]/index.astro`, `src/pages/research/[thread]/[update].astro`, `e2e/research.spec.ts`

**Interfaces:**
- Consumes: `getResearch`, `getUpdates`, `forThread`, `threadOf`, `updateSlug`, `latestByThread`, `readingMinutes`, `showUpdateReadingTime`, date helpers, `Row`, `PageHead`, `SectionHead`.
- Produces:
  - `scaffold.mjs` exports `slugify(input: string): string`, `today(): string`, `threadIds(researchDir: string): Promise<string[]>`, `scaffoldUpdate({ root, thread, title?, date? }): Promise<string>` (absolute path written), `scaffoldNote({ root, title?, date? }): Promise<string>` (used by Task 8).
  - `Entry.astro` props `{ title: string; deck?: string; back: { href: string; label: string }; meta?: string[]; headings?: { depth: number; slug: string; text: string }[]; description: string; ogImage: string; section: SectionKey; vt?: string }` with default slot = prose body and named slot `after`.
  - `Toc.astro` props `{ headings }`; renders only when it has >= 3 depth-2/3 headings.

- [ ] **Step 1: Write the scaffold tests first**

`scripts/lib/scaffold.test.mjs`:
```js
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { scaffoldNote, scaffoldUpdate, slugify, threadIds } from "./scaffold.mjs";

let root;
beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "scaffold-"));
  await mkdir(path.join(root, "src/content/research"), { recursive: true });
  for (const id of ["epfl", "tum"]) await writeFile(path.join(root, `src/content/research/${id}.mdx`), "---\n---\n");
});

describe("slugify", () => {
  it("lowercases and hyphenates", () => expect(slugify("Hello, World!")).toBe("hello-world"));
  it("strips accents", () => expect(slugify("Café déjà vu")).toBe("cafe-deja-vu"));
  it("returns an empty string when nothing survives", () => expect(slugify("¿?!")).toBe(""));
  it("caps the length without a trailing hyphen", () => {
    const s = slugify("word ".repeat(40));
    expect(s.length).toBeLessThanOrEqual(60);
    expect(s.endsWith("-")).toBe(false);
  });
});

describe("threadIds", () => {
  it("lists research thread ids sorted", async () => {
    expect(await threadIds(path.join(root, "src/content/research"))).toEqual(["epfl", "tum"]);
  });
});

describe("scaffoldUpdate", () => {
  it("writes a dated file with the title in the front matter", async () => {
    const file = await scaffoldUpdate({ root, thread: "epfl", title: "First look", date: "2026-12-20" });
    expect(path.relative(root, file)).toBe("src/content/updates/epfl/2026-12-20-first-look.mdx");
    const text = await readFile(file, "utf8");
    expect(text).toContain("date: 2026-12-20");
    expect(text).toContain('title: "First look"');
    expect(text.startsWith("---\n")).toBe(true);
  });
  it("comments out the optional fields when there is no title", async () => {
    const file = await scaffoldUpdate({ root, thread: "tum", date: "2026-12-20" });
    expect(path.basename(file)).toBe("2026-12-20-update.mdx");
    const text = await readFile(file, "utf8");
    expect(text).toContain('# title: "Optional title"');
    expect(text).not.toMatch(/^title:/m);
  });
  it("never overwrites: a second file for the same day gets a numeric suffix", async () => {
    const a = await scaffoldUpdate({ root, thread: "epfl", title: "Same", date: "2026-12-20" });
    const b = await scaffoldUpdate({ root, thread: "epfl", title: "Same", date: "2026-12-20" });
    expect(path.basename(a)).toBe("2026-12-20-same.mdx");
    expect(path.basename(b)).toBe("2026-12-20-same-2.mdx");
  });
  it("rejects an unknown thread and lists the known ones", async () => {
    await expect(scaffoldUpdate({ root, thread: "mpi-sw", date: "2026-12-20" })).rejects.toThrow(/epfl, tum/);
  });
  it("rejects a malformed date", async () => {
    await expect(scaffoldUpdate({ root, thread: "epfl", date: "12/20/2026" })).rejects.toThrow(/YYYY-MM-DD/);
  });
  it("quotes titles that contain YAML-significant characters", async () => {
    const file = await scaffoldUpdate({ root, thread: "epfl", title: 'Time-slicing: "it" works', date: "2026-12-20" });
    expect(await readFile(file, "utf8")).toContain('title: "Time-slicing: \\"it\\" works"');
  });
});

describe("scaffoldNote", () => {
  it("writes into the notebook folder", async () => {
    const file = await scaffoldNote({ root, title: "A walk", date: "2026-12-20" });
    expect(path.relative(root, file)).toBe("src/content/notebook/2026-12-20-a-walk.mdx");
  });
  it("uses 'note' when there is no title", async () => {
    const file = await scaffoldNote({ root, date: "2026-12-20" });
    expect(path.basename(file)).toBe("2026-12-20-note.mdx");
  });
});
```
Run: `pnpm test` → Expected: FAIL ("Failed to resolve import ./scaffold.mjs").

- [ ] **Step 2: Implement `scripts/lib/scaffold.mjs`, `scripts/new-update.mjs`**

```js
// scripts/lib/scaffold.mjs
import { access, mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

export function slugify(input) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}

export const today = () => new Date().toISOString().slice(0, 10);

const exists = async (p) => {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
};

function assertDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Date must be YYYY-MM-DD, got "${date}"`);
}

async function uniquePath(dir, base) {
  let n = 1;
  let file = path.join(dir, `${base}.mdx`);
  while (await exists(file)) {
    n += 1;
    file = path.join(dir, `${base}-${n}.mdx`);
  }
  return file;
}

export async function threadIds(researchDir) {
  return (await readdir(researchDir))
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => f.slice(0, -4))
    .sort();
}

const titleLine = (title, optionalText) => (title ? `title: ${JSON.stringify(title)}` : `# title: "${optionalText}"`);

export async function scaffoldUpdate({ root, thread, title = "", date = today() }) {
  assertDate(date);
  const ids = await threadIds(path.join(root, "src/content/research"));
  if (!ids.includes(thread)) throw new Error(`Unknown thread "${thread}". Known threads: ${ids.join(", ")}`);
  const dir = path.join(root, "src/content/updates", thread);
  await mkdir(dir, { recursive: true });
  const file = await uniquePath(dir, `${date}-${slugify(title) || "update"}`);
  const text = [
    "---",
    `date: ${date}`,
    titleLine(title, "Optional title"),
    '# next: "Optional line about what comes next"',
    "---",
    "",
    "What I worked on, in a few sentences.",
    "",
  ].join("\n");
  await writeFile(file, text, "utf8");
  return file;
}

export async function scaffoldNote({ root, title = "", date = today() }) {
  assertDate(date);
  const dir = path.join(root, "src/content/notebook");
  await mkdir(dir, { recursive: true });
  const file = await uniquePath(dir, `${date}-${slugify(title) || "note"}`);
  const text = ["---", `date: ${date}`, titleLine(title, "Optional title"), "---", "", ""].join("\n");
  await writeFile(file, text, "utf8");
  return file;
}
```

```js
// scripts/new-update.mjs
import { scaffoldUpdate } from "./lib/scaffold.mjs";

const [thread, ...rest] = process.argv.slice(2);
if (!thread) {
  console.error("Usage: pnpm new:update <thread> [title words...]");
  process.exit(1);
}
try {
  const file = await scaffoldUpdate({ root: process.cwd(), thread, title: rest.join(" ") });
  console.log(file);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
```

Run: `pnpm test` → Expected: PASS.

- [ ] **Step 3: Write the e2e spec first (launch-state parts run now; update parts need a temp entry in Step 6)**

`e2e/research.spec.ts`:
```ts
import { readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

const hasUpdates = readdirSync("src/content/updates", { recursive: true }).some((f) => String(f).endsWith(".mdx"));

test("research index lists the four threads", async ({ page }) => {
  await page.goto("/research/");
  await expect(page.getByRole("heading", { level: 1, name: "Research" })).toBeVisible();
  await expect(page.locator('section[aria-labelledby="h-threads"] .row')).toHaveCount(4);
});

test("a thread page shows its summary, people and tools", async ({ page }) => {
  await page.goto("/research/tum/");
  await expect(page.getByRole("heading", { level: 1, name: "GPU TLB characterization" })).toBeVisible();
  await expect(page.locator(".deck")).toContainText("TU Munich");
  await expect(page.locator(".prose")).toContainText("pointers");
  await expect(page.locator(".built")).toContainText("CUDA");
});

test.describe("launch state (no updates yet)", () => {
  test.skip(hasUpdates, "updates exist");
  test("shows intentional empty states", async ({ page }) => {
    await page.goto("/research/");
    await expect(page.getByText("No updates yet.")).toBeVisible();
    await page.goto("/research/epfl/");
    await expect(page.getByText("No updates yet.")).toBeVisible();
    await page.goto("/");
    await expect(page.getByText("since Oct 2026")).toHaveCount(2);
  });
});
```
(`since Oct 2026` appears for EPFL and TUM. Both `epfl` and `tum` started 2026-10.)

- [ ] **Step 4: Write the shared Entry layout and Toc**

`src/components/Toc.astro`:
```astro
---
interface Props { headings: { depth: number; slug: string; text: string }[] }
const items = Astro.props.headings.filter((h) => h.depth === 2 || h.depth === 3);
---
{items.length >= 3 && (
  <nav class="toc rise" style="--i:3" aria-label="Contents">
    <div class="toc-inner">
      <h2>Contents</h2>
      <ol>
        {items.map((h) => (
          <li class={h.depth === 3 ? "sub" : undefined}><a href={`#${h.slug}`}>{h.text}</a></li>
        ))}
      </ol>
    </div>
  </nav>
)}
```

`src/layouts/Entry.astro`:
```astro
---
import Base from "@/layouts/Base.astro";
import PageHead from "@/components/PageHead.astro";
import Toc from "@/components/Toc.astro";
import type { SectionKey } from "@/lib/site";

interface Props {
  title: string;
  deck?: string;
  back: { href: string; label: string };
  meta?: string[];
  headings?: { depth: number; slug: string; text: string }[];
  description: string;
  ogImage: string;
  section: SectionKey;
  vt?: string;
}
const { title, deck, back, meta, headings = [], description, ogImage, section, vt } = Astro.props;
---
<Base title={title} description={description} section={section} type="article" ogImage={ogImage}>
  <PageHead title={title} deck={deck} back={back} meta={meta} vt={vt} />
  <article class="body entry">
    <Toc headings={headings} />
    <div class="prose rise" style="--i:3"><slot /></div>
    <slot name="after" />
  </article>
</Base>
```

- [ ] **Step 5: Write the research pages**

`src/pages/research/index.astro`:
```astro
---
import Base from "@/layouts/Base.astro";
import PageHead from "@/components/PageHead.astro";
import SectionHead from "@/components/SectionHead.astro";
import Row from "@/components/Row.astro";
import { getResearch, getUpdates } from "@/lib/collections";
import { latestByThread, threadOf, updateSlug } from "@/lib/updates";
import { formatShortDay, formatShortMonthYear } from "@/lib/dates";

const [threads, updates] = await Promise.all([getResearch(), getUpdates()]);
const latest = latestByThread(updates);
const byId = new Map(threads.map((t) => [t.id, t]));
const since = (s: string) => `since ${formatShortMonthYear(new Date(`${s}-01T00:00:00Z`))}`;
---
<Base title="Research" section="research" description="Active research threads in GPU systems, distributed graph learning and multi-agent LLMs, with progress updates.">
  <PageHead title="Research" deck="Active research threads, with progress updates below." />

  <section class="section rise" style="--i:3" aria-labelledby="h-threads">
    <SectionHead id="h-threads" title="Threads" />
    <ul class="rows">
      {threads.map((t) => {
        const last = latest.get(t.id);
        return (
          <Row
            href={`/research/${t.id}/`}
            title={t.data.title}
            desc={`${t.data.lab} · ${t.data.people.join(", ")}`}
            margin={last ? `updated ${formatShortDay(last)}` : since(t.data.started)}
            vt={`t-${t.id}`}
          />
        );
      })}
    </ul>
  </section>

  <section class="section rise" style="--i:4" aria-labelledby="h-updates">
    <SectionHead id="h-updates" title="Updates" href="/rss.xml" label="RSS" />
    {updates.length === 0
      ? <p class="empty">No updates yet. The first one is coming soon.</p>
      : (
        <ul class="rows">
          {updates.map((u) => {
            const t = byId.get(threadOf(u.id))!;
            return (
              <Row
                href={`/research/${threadOf(u.id)}/${updateSlug(u.id)}/`}
                title={u.data.title ?? t.data.title}
                desc={u.data.title ? `${t.data.title} · ${t.data.lab}` : t.data.lab}
                margin={formatShortDay(u.data.date)}
              />
            );
          })}
        </ul>
      )}
  </section>
</Base>
```

`src/pages/research/[thread]/index.astro`:
```astro
---
import { render } from "astro:content";
import Base from "@/layouts/Base.astro";
import PageHead from "@/components/PageHead.astro";
import SectionHead from "@/components/SectionHead.astro";
import Row from "@/components/Row.astro";
import { getResearch, getUpdates } from "@/lib/collections";
import { forThread, updateSlug } from "@/lib/updates";
import { formatShortDay, formatShortMonthYear } from "@/lib/dates";

export async function getStaticPaths() {
  const threads = await getResearch();
  return threads.map((entry) => ({ params: { thread: entry.id }, props: { entry } }));
}

const { entry } = Astro.props;
const { Content } = await render(entry);
const d = entry.data;
const updates = forThread(await getUpdates(), entry.id);
const started = formatShortMonthYear(new Date(`${d.started}-01T00:00:00Z`));
---
<Base title={d.title} description={`${d.lab}: ${d.title}.`} section="research" type="article" ogImage={`/og/research/${entry.id}.png`}>
  <PageHead
    title={d.title}
    deck={`${d.lab} · ${d.people.join(", ")}`}
    back={{ href: "/research/", label: "Research" }}
    vt={`t-${entry.id}`}
    meta={[d.location, `since ${started}`]}
  />
  <div class="body">
    <div class="prose rise" style="--i:3"><Content /></div>
    <section class="built rise" style="--i:4">
      <h2>Tools</h2>
      <p>{d.tools.join(", ")}.</p>
    </section>
    <section class="section rise" style="--i:5" aria-labelledby="h-updates">
      <SectionHead id="h-updates" title="Updates" href="/rss.xml" label="RSS" />
      {updates.length === 0
        ? <p class="empty">No updates yet. The first one is coming soon.</p>
        : (
          <ul class="rows">
            {updates.map((u) => (
              <Row
                href={`/research/${entry.id}/${updateSlug(u.id)}/`}
                title={u.data.title ?? `Update, ${formatShortDay(u.data.date)}`}
                margin={formatShortDay(u.data.date)}
              />
            ))}
          </ul>
        )}
    </section>
  </div>
</Base>
```

`src/pages/research/[thread]/[update].astro`:
```astro
---
import { render } from "astro:content";
import Entry from "@/layouts/Entry.astro";
import { getResearch, getUpdates } from "@/lib/collections";
import { threadOf, updateSlug } from "@/lib/updates";
import { formatDay, formatShortDay } from "@/lib/dates";
import { excerpt, readingMinutes, showUpdateReadingTime } from "@/lib/text";

export async function getStaticPaths() {
  const [updates, threads] = await Promise.all([getUpdates(), getResearch()]);
  const byId = new Map(threads.map((t) => [t.id, t]));
  return updates.map((entry) => {
    const thread = threadOf(entry.id);
    return { params: { thread, update: updateSlug(entry.id) }, props: { entry, threadEntry: byId.get(thread)! } };
  });
}

const { entry, threadEntry } = Astro.props;
const { Content, headings } = await render(entry);
const d = entry.data;
const minutes = readingMinutes(entry.body ?? "");
const title = d.title ?? `Update, ${formatShortDay(d.date)}`;
const meta = [formatDay(d.date), ...(showUpdateReadingTime(minutes) ? [`${minutes} min read`] : [])];
const description = excerpt(entry.body ?? "", 160) || threadEntry.data.title;
---
<Entry
  title={title}
  deck={`${threadEntry.data.title} · ${threadEntry.data.lab}`}
  back={{ href: `/research/${threadEntry.id}/`, label: threadEntry.data.title }}
  meta={meta}
  headings={headings}
  description={description}
  section="research"
  ogImage={`/og/research/${entry.id}.png`}
>
  <Content />
  {d.next && <p class="next" slot="after"><em>Next:</em> {d.next}</p>}
</Entry>
```
(Update ids contain the thread folder, so `/og/research/${entry.id}.png` is `/og/research/<thread>/<slug>.png`, matching Task 12.)

- [ ] **Step 6: Verify with a temporary update, then remove it** (covers Review Focus 1 and 2)

```bash
pnpm new:update epfl "First look"
# Make it long enough to show a reading time: skip; just check the page renders.
pnpm build:site
test -f dist/research/epfl/$(date -u +%F)-first-look/index.html && echo "update page built"
grep -c "updated" dist/index.html
```
Expected: `update page built`; Home contains `updated <today's date>` in the EPFL row. Now check the draft and future filters:
```bash
f=$(ls src/content/updates/epfl/*.mdx); sed -i.bak 's/^date: .*/date: 2999-01-01/' "$f" && rm "$f.bak"
pnpm build:site && [ -z "$(ls -d dist/research/epfl/*/ 2>/dev/null)" ] && grep -q "No updates yet" dist/research/epfl/index.html && echo "future-dated update hidden"
```
Expected: `future-dated update hidden`. Then check the typo guard:
```bash
mkdir -p src/content/updates/mpi-sw && mv "$f" src/content/updates/mpi-sw/x.mdx
pnpm build:site; echo "exit=$?"
```
Expected: build FAILS with `Updates reference unknown research thread(s): mpi-sw` and `exit=1`. Clean up: `rm -rf src/content/updates/mpi-sw src/content/updates/epfl && git status --short src/content/updates` (should show nothing but `.gitkeep`).

- [ ] **Step 7: Run all tests and commit**

Run: `pnpm lint && pnpm test && pnpm build:site && pnpm test:e2e e2e/research.spec.ts`
Expected: all PASS.

```bash
git add -A
git commit -m "feat: research pages, update entries and new:update scaffold"
```

---

### Task 8: Writing and Notebook

**Files:**
- Create: `src/pages/writing/index.astro`, `src/pages/writing/[slug].astro`, `src/pages/notebook/index.astro`, `src/pages/notebook/[slug].astro`, `scripts/new-note.mjs`, `e2e/writing-notebook.spec.ts`

**Interfaces:**
- Consumes: `getWriting`, `getNotebook`, `Entry`, `Row`, `SectionHead`, `scaffoldNote`, `excerpt`, `readingMinutes`, date helpers.
- Produces: routes `/writing/`, `/writing/<slug>/`, `/notebook/`, `/notebook/<slug>/`; `pnpm new:note`. Notebook entries without a title are listed using their excerpt.

- [ ] **Step 1: Write the empty-state e2e spec first**

`e2e/writing-notebook.spec.ts`:
```ts
import { readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

const has = (dir: string) => readdirSync(dir).some((f) => f.endsWith(".mdx"));

test.describe("launch state", () => {
  test.skip(has("src/content/writing"), "posts exist");
  test("Writing shows an intentional empty state with the feed link", async ({ page }) => {
    await page.goto("/writing/");
    await expect(page.getByRole("heading", { level: 1, name: "Writing" })).toBeVisible();
    await expect(page.getByText("The first post is coming soon.")).toBeVisible();
    await expect(page.getByRole("link", { name: "RSS" }).first()).toHaveAttribute("href", "/rss.xml");
  });
});

test.describe("notebook launch state", () => {
  test.skip(has("src/content/notebook"), "notes exist");
  test("Notebook shows an intentional empty state", async ({ page }) => {
    await page.goto("/notebook/");
    await expect(page.getByRole("heading", { level: 1, name: "Notebook" })).toBeVisible();
    await expect(page.getByText("Nothing here yet.")).toBeVisible();
  });
});
```
Run: `pnpm test:e2e e2e/writing-notebook.spec.ts` → Expected: FAIL (404).

- [ ] **Step 2: Write the Writing pages**

`src/pages/writing/index.astro`:
```astro
---
import Base from "@/layouts/Base.astro";
import PageHead from "@/components/PageHead.astro";
import SectionHead from "@/components/SectionHead.astro";
import Row from "@/components/Row.astro";
import { getWriting } from "@/lib/collections";
import { formatShortDay } from "@/lib/dates";

const posts = await getWriting();
const years = [...new Set(posts.map((p) => p.data.date.getUTCFullYear()))];
---
<Base title="Writing" section="writing" description="Posts, in reverse chronological order.">
  <PageHead title="Writing" deck="Posts, in reverse chronological order." />
  {posts.length === 0
    ? (
      <p class="empty rise" style="--i:3">
        The first post is coming soon. <a class="u" href="/rss.xml">Subscribe to the feed</a> to hear about it.
      </p>
    )
    : years.map((year, i) => (
      <section class="section rise" style={`--i:${3 + i}`} aria-labelledby={`h-${year}`}>
        <SectionHead id={`h-${year}`} title={String(year)} />
        <ul class="rows">
          {posts.filter((p) => p.data.date.getUTCFullYear() === year).map((p) => (
            <Row href={`/writing/${p.id}/`} title={p.data.title} desc={p.data.summary} margin={formatShortDay(p.data.date)} vt={`t-${p.id}`} />
          ))}
        </ul>
      </section>
    ))}
</Base>
```

`src/pages/writing/[slug].astro`:
```astro
---
import { render } from "astro:content";
import Entry from "@/layouts/Entry.astro";
import { getWriting } from "@/lib/collections";
import { formatDay } from "@/lib/dates";
import { readingMinutes } from "@/lib/text";

export async function getStaticPaths() {
  const posts = await getWriting();
  return posts.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
}

const { entry } = Astro.props;
const { Content, headings } = await render(entry);
const d = entry.data;
---
<Entry
  title={d.title}
  deck={d.summary}
  back={{ href: "/writing/", label: "Writing" }}
  meta={[formatDay(d.date), `${readingMinutes(entry.body ?? "")} min read`]}
  headings={headings}
  description={d.summary}
  section="writing"
  ogImage={`/og/writing/${entry.id}.png`}
  vt={`t-${entry.id}`}
>
  <Content />
</Entry>
```

- [ ] **Step 3: Write the Notebook pages and the CLI**

`src/pages/notebook/index.astro`:
```astro
---
import Base from "@/layouts/Base.astro";
import PageHead from "@/components/PageHead.astro";
import SectionHead from "@/components/SectionHead.astro";
import Row from "@/components/Row.astro";
import { getNotebook } from "@/lib/collections";
import { formatShortDay } from "@/lib/dates";
import { excerpt } from "@/lib/text";

const notes = await getNotebook();
const years = [...new Set(notes.map((n) => n.data.date.getUTCFullYear()))];
---
<Base title="Notebook" section="notebook" description="Notes that are not about work.">
  <PageHead title="Notebook" deck="Notes that are not about work." />
  {notes.length === 0
    ? <p class="empty rise" style="--i:3">Nothing here yet.</p>
    : years.map((year, i) => (
      <section class="section rise" style={`--i:${3 + i}`} aria-labelledby={`h-${year}`}>
        <SectionHead id={`h-${year}`} title={String(year)} />
        <ul class="rows">
          {notes.filter((n) => n.data.date.getUTCFullYear() === year).map((n) => (
            <Row
              href={`/notebook/${n.id}/`}
              title={n.data.title ?? (excerpt(n.body ?? "", 70) || formatShortDay(n.data.date))}
              margin={formatShortDay(n.data.date)}
              vt={`t-${n.id}`}
            />
          ))}
        </ul>
      </section>
    ))}
</Base>
```

`src/pages/notebook/[slug].astro`:
```astro
---
import { render } from "astro:content";
import Entry from "@/layouts/Entry.astro";
import { getNotebook } from "@/lib/collections";
import { formatDay } from "@/lib/dates";
import { excerpt } from "@/lib/text";

export async function getStaticPaths() {
  const notes = await getNotebook();
  return notes.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
}

const { entry } = Astro.props;
const { Content } = await render(entry);
const d = entry.data;
const title = d.title ?? formatDay(d.date);
---
<Entry
  title={title}
  back={{ href: "/notebook/", label: "Notebook" }}
  meta={d.title ? [formatDay(d.date)] : undefined}
  description={excerpt(entry.body ?? "", 160) || "A note from my notebook."}
  section="notebook"
  ogImage={`/og/notebook/${entry.id}.png`}
  vt={`t-${entry.id}`}
>
  <Content />
</Entry>
```

`scripts/new-note.mjs`:
```js
import { scaffoldNote } from "./lib/scaffold.mjs";

try {
  const file = await scaffoldNote({ root: process.cwd(), title: process.argv.slice(2).join(" ") });
  console.log(file);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
```

- [ ] **Step 4: Verify with temporary entries (images, footnotes, code, TOC, drafts)**

~~~bash
cat > src/content/writing/2026-12-01-temp-post.mdx <<'EOF'
---
title: Temp post
summary: A temporary post used to check the layout.
date: 2026-12-01
---
## First section

Some text with a footnote.[^1]

## Second section

```ts
const x: number = 1;
```

### Sub section

More text.

[^1]: The footnote.
EOF
cat > src/content/writing/2026-12-02-draft-post.mdx <<'EOF'
---
title: Draft post
summary: Must not appear.
date: 2026-12-02
draft: true
---
Hidden.
EOF
pnpm new:note "Temp note"
pnpm build:site
test -f dist/writing/2026-12-01-temp-post/index.html && echo "post built"
! test -d dist/writing/2026-12-02-draft-post && echo "draft hidden"
grep -q 'class="toc' dist/writing/2026-12-01-temp-post/index.html && echo "toc present"
grep -q 'data-footnotes' dist/writing/2026-12-01-temp-post/index.html && echo "footnotes present"
grep -q 'astro-code' dist/writing/2026-12-01-temp-post/index.html && echo "shiki present"
grep -q "Temp note" dist/notebook/index.html && echo "note listed"
~~~
Expected: all six confirmation lines print. Open `/writing/2026-12-01-temp-post/` in the dev server at 1365px: TOC in the right margin (sticky), footnote section styled, code block bordered with no background; check dark mode code colors. Then remove the temporary files: `rm src/content/writing/2026-12-0*.mdx src/content/notebook/*.mdx`.

- [ ] **Step 5: Run tests and commit**

Run: `pnpm lint && pnpm build:site && pnpm test:e2e e2e/writing-notebook.spec.ts`
Expected: PASS.

```bash
git add -A
git commit -m "feat: writing and notebook sections with empty states"
```

---

### Task 9: CV data, CV page, and the generated PDF

**Files:**
- Create: `src/lib/cv.ts`, `src/lib/cv.test.ts`, `src/data/cv.ts`, `src/components/CvRole.astro`, `src/styles/cv.css`, `src/pages/cv.astro`, `scripts/lib/serve.mjs`, `scripts/make-pdf.mjs`, `e2e/cv.spec.ts`

**Interfaces:**
- Consumes: `formatRange` (`@/lib/dates`), `education`, `getBuilding`, `getResearch`, `SITE`.
- Produces:
  - `Role` type `{ id: string; org: string; role: string; team?: string; location: string; start: string /* YYYY-MM */; end?: string; bullets: readonly string[]; tech: readonly string[] }`.
  - `sortRoles(roles)`, `datesOf(role)`, `researchRoles(threads, past)` from `@/lib/cv`.
  - `industry`, `pastResearch`, `awards`, `skills` from `@/data/cv`.
  - `serve(dir: string): Promise<{ url: string; close(): Promise<void> }>` from `scripts/lib/serve.mjs` (also used by `check-a11y.mjs`).
  - After `pnpm build`: `dist/CV.pdf` and `dist/Resume.pdf`, byte-identical.

- [ ] **Step 1: Write `src/lib/cv.test.ts` and watch it fail**

```ts
import { describe, expect, it } from "vitest";
import { datesOf, researchRoles, sortRoles, type Role } from "./cv";

const role = (over: Partial<Role>): Role => ({
  id: "x", org: "Org", role: "R", location: "L", start: "2026-01", bullets: ["b"], tech: ["t"], ...over,
});

describe("sortRoles", () => {
  it("orders by start month, newest first", () => {
    const out = sortRoles([role({ id: "a", start: "2025-06" }), role({ id: "b", start: "2026-06" }), role({ id: "c", start: "2025-12" })]);
    expect(out.map((r) => r.id)).toEqual(["b", "c", "a"]);
  });
  it("breaks ties by organisation name", () => {
    const out = sortRoles([role({ id: "z", org: "Zed", start: "2026-10" }), role({ id: "a", org: "Alpha", start: "2026-10" })]);
    expect(out.map((r) => r.id)).toEqual(["a", "z"]);
  });
  it("does not mutate its input", () => {
    const input = [role({ id: "a", start: "2025-01" }), role({ id: "b", start: "2026-01" })];
    sortRoles(input);
    expect(input[0].id).toBe("a");
  });
});

describe("datesOf", () => {
  it("shows Present for an open end", () => expect(datesOf(role({ start: "2026-10" }))).toBe("Oct 2026 – Present"));
  it("shows a closed range", () => expect(datesOf(role({ start: "2023-06", end: "2023-10" }))).toBe("Jun 2023 – Oct 2023"));
});

describe("researchRoles", () => {
  const thread = (id: string, labFull: string, started: string) => ({
    id,
    data: { labFull, location: "Remote", started, people: ["Dr. A", "B"], tools: ["CUDA"], cv: { role: `${id} role`, bullets: ["x"] } },
  });
  it("merges current threads with past roles, newest first", () => {
    const threads = [
      thread("tum", "Technical University of Munich", "2026-10"),
      thread("osu", "The Ohio State University", "2026-11"),
      thread("epfl", "EPFL (École polytechnique fédérale de Lausanne)", "2026-10"),
      thread("mpi-sws", "Max Planck Institute for Software Systems", "2026-11"),
    ];
    const past = [role({ id: "iit-madras", org: "Indian Institute of Technology, Madras", start: "2023-06", end: "2023-10" })];
    expect(researchRoles(threads, past).map((r) => r.id)).toEqual(["mpi-sws", "osu", "epfl", "tum", "iit-madras"]);
  });
  it("maps thread fields onto the role shape", () => {
    const [r] = researchRoles([thread("tum", "Technical University of Munich", "2026-10")], []);
    expect(r).toMatchObject({ org: "Technical University of Munich", role: "tum role", team: "Dr. A, B", start: "2026-10", tech: ["CUDA"] });
    expect(r.end).toBeUndefined();
  });
});
```
Run: `pnpm test` → Expected: FAIL (cannot resolve `./cv`).

- [ ] **Step 2: Implement `src/lib/cv.ts`**

```ts
import { formatRange } from "./dates";

export interface Role {
  id: string;
  org: string;
  role: string;
  team?: string;
  location: string;
  /** YYYY-MM */
  start: string;
  /** YYYY-MM; omitted while ongoing */
  end?: string;
  bullets: readonly string[];
  tech: readonly string[];
}

export function sortRoles<T extends { start: string; org: string }>(roles: readonly T[]): T[] {
  return [...roles].sort((a, b) => b.start.localeCompare(a.start) || a.org.localeCompare(b.org));
}

export const datesOf = (r: Pick<Role, "start" | "end">): string => formatRange(r.start, r.end);

export interface ResearchThreadLike {
  id: string;
  data: {
    labFull: string;
    location: string;
    started: string;
    people: string[];
    tools: string[];
    cv: { role: string; bullets: string[] };
  };
}

export function researchRoles(threads: readonly ResearchThreadLike[], past: readonly Role[]): Role[] {
  const current: Role[] = threads.map((t) => ({
    id: t.id,
    org: t.data.labFull,
    role: t.data.cv.role,
    team: t.data.people.join(", "),
    location: t.data.location,
    start: t.data.started,
    bullets: t.data.cv.bullets,
    tech: t.data.tools,
  }));
  return sortRoles([...current, ...past]);
}
```
Run: `pnpm test` → Expected: PASS.

- [ ] **Step 3: Write `src/data/cv.ts`** (copied from the pre-redesign `experience.ts`, `awards.ts` and `profile.ts`; bullets are resume text and stay verbatim)

```ts
import type { Role } from "@/lib/cv";

export const industry: Role[] = [
  {
    id: "ge-aerospace",
    org: "GE Aerospace",
    role: "Software Engineering Intern",
    team: "AI / FinFlow Team",
    location: "Bengaluru, India",
    start: "2026-06",
    end: "2026-08",
    bullets: [
      "Cut production FinFlow contract-extraction latency 74% (1,957s to 505s) by building an AWS Bedrock/Claude pipeline with streaming and rate-limiting to extract pricing, milestones, and business rules.",
      "Supported 448-page, $101M contracts beyond Claude's 100-page limit with content-hash-cached page splitting, reducing API calls 55% and runtime 37%.",
      "Built a plain-English financial-lineage assistant with FastAPI/Amazon Neptune; closed a code-execution vulnerability, eliminated 93 strict-mypy errors across 31 modules, and expanded tests from 29 to 78.",
      "Processed 726K+ logs in 15s using Python, Polars, and DuckDB for adoption analytics covering 100K+ employees; traced and corrected inflated figures presented to leadership.",
    ],
    tech: ["AWS Bedrock", "Claude", "Amazon Neptune", "FastAPI", "Polars", "DuckDB", "Python 3.12"],
  },
  {
    id: "wayfair",
    org: "Wayfair",
    role: "AI Automation Apprenticeship",
    location: "Remote",
    start: "2025-12",
    end: "2026-02",
    bullets: [
      "Cut trend-research time 70% with n8n agents scanning Amazon and design blogs; automated price, launch, and review tracking across 50+ products in a Rugs-team Market Intelligence Dashboard to surface emerging trends and whitespace opportunities.",
    ],
    tech: ["n8n", "AI Agents", "Automated Pipelines", "Market Intelligence", "Python"],
  },
  {
    id: "palantir",
    org: "Palantir Technologies",
    role: "Technical Fellow",
    location: "Remote",
    start: "2025-11",
    end: "2026-01",
    bullets: [
      "Built Foundry ingestion pipelines, transformations, and Ontology objects processing 10K+ records; cut data-discovery time 50% through interactive apps with Object Tables, filters, and visualizations.",
    ],
    tech: ["Palantir Foundry", "Ontology", "Data Pipelines", "Object Tables", "Data Visualization"],
  },
  {
    id: "siage",
    org: "Siage Solutions",
    role: "Software Engineering Intern",
    location: "Bengaluru, India",
    start: "2025-06",
    end: "2025-08",
    bullets: [
      "Cut search latency 92% (4.2s to 350ms) across 100+ manuals/15M+ tokens by building a daily-use RAG assistant with LangChain, Qdrant, and OpenAI embeddings, replacing manual PDF search.",
      "Reduced duplicate tickets 42% and resolution time from 14.2 to 4.0 hours by building a triage engine with fine-tuned BERT and a vector index.",
      "Increased token throughput 4.8× for a real-time sentiment service supporting 2,500+ users by deploying a vLLM microservice on AWS EKS.",
    ],
    tech: ["LangChain", "Qdrant", "OpenAI", "vLLM", "AWS EKS", "BERT", "Python"],
  },
];

/** Research that is finished and therefore appears on the CV only. */
export const pastResearch: Role[] = [
  {
    id: "iit-madras",
    org: "Indian Institute of Technology, Madras",
    role: "Research Intern",
    team: "Wireless Networks & Spatial AI Group",
    location: "Remote",
    start: "2023-06",
    end: "2023-10",
    bullets: [
      "Cut manual site-survey effort 86% by predicting indoor Wi-Fi signal strength anywhere in a building (R^2 = 0.975, 100,000+ synthetic points), benchmarking 6 ML models (incl. GPR, SVR, CNN, LSTM) in Python/TensorFlow.",
    ],
    tech: ["Python", "TensorFlow", "Scikit-Learn", "Gaussian Process Regression", "CNN", "LSTM"],
  },
];

/** Plain award lines: event and result, no project links. */
export const awards: { year: string; line: string }[] = [
  { year: "2026", line: "RevolutionUC, University of Cincinnati: 2nd place, Medpace track" },
  { year: "2026", line: "TartanHacks, Carnegie Mellon University: 3rd place, Visa track" },
  { year: "2026", line: "NextHacks, Carnegie Mellon University: 3rd place, The Token Company track" },
  { year: "2025", line: "HackOHI/O, The Ohio State University: Best AI Hack, runner-up" },
  { year: "2025", line: "World Language Appathon, OSU Department of Linguistics (sponsored by Meta): Game Development track winner" },
  { year: "2022–2024", line: "TISBHacks, NPSKRM Hacks and regional summits: multiple podium finishes across 5+ events" },
];

export const skills: { category: string; items: string[] }[] = [
  { category: "Languages", items: ["Python", "C++20", "Rust", "TypeScript", "C", "C#", "Kotlin", "SQL"] },
  { category: "AI / LLM", items: ["AWS Bedrock", "Anthropic Claude", "LangChain / LangGraph", "PyTorch", "RAG", "vLLM", "Hugging Face", "pgvector / Qdrant"] },
  { category: "Systems", items: ["SIMD (AVX2/NEON)", "Linux kernel modules", "FHE (tfhe-rs)", "OpenMP", "Distributed systems", "POSIX sockets"] },
  { category: "Cloud & Infra", items: ["AWS (ECS/Lambda/Neptune)", "Docker", "Kubernetes", "PostgreSQL", "Redis", "GitHub Actions"] },
  { category: "Backend & Data", items: ["FastAPI", "Polars", "DuckDB", "SQLAlchemy", "Celery", "Playwright"] },
];
```

- [ ] **Step 4: Write the e2e spec first and see it fail**

`e2e/cv.spec.ts`:
```ts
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
  await expect(page.locator("main")).not.toContainText(/phone|address/i);
});

test("GPA and graduation date are present, awards have no project links, five projects are listed", async ({ page }) => {
  await page.goto("/cv/");
  await expect(page.locator("#education")).toContainText("3.9 / 4.0");
  await expect(page.locator("#education")).toContainText("May 2028");
  await expect(page.locator("#awards a")).toHaveCount(0);
  await expect(page.locator("#projects li")).toHaveCount(5);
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
```
Run: `pnpm test:e2e e2e/cv.spec.ts` → Expected: FAIL (404).

- [ ] **Step 5: Write the CV components, styles and page**

`src/components/CvRole.astro`:
```astro
---
import { datesOf, type Role } from "@/lib/cv";
interface Props { role: Role }
const { role: r } = Astro.props;
const where = [r.team, r.location].filter(Boolean).join(" · ");
---
<article class="role">
  <span class="dates">{datesOf(r)}</span>
  <h3>{r.role}, {r.org}</h3>
  <p class="where">{where}</p>
  <ul>{r.bullets.map((b) => <li>{b}</li>)}</ul>
  <p class="tech">{r.tech.join(", ")}</p>
</article>
```

`src/styles/cv.css`:
```css
@page { size: Letter; margin: 0.6in; }

.cv-head h1 { font-size: clamp(2.25rem, 1.4rem + 4vw, 3.25rem); }
.contact { margin-top: 0.9rem; font-size: 1rem; color: var(--muted); display: flex; flex-wrap: wrap; gap: 0.15rem 1.1rem; }
.contact a { color: var(--ink); text-decoration: underline; text-decoration-color: var(--accent); text-decoration-thickness: 1px; text-underline-offset: 3px; }
.dl { margin-top: 0.75rem; font-size: 0.95rem; }

.role { position: relative; padding-block: 0.6rem 1rem; break-inside: avoid; }
.role h3 { font-size: 1.1875rem; font-weight: 520; }
.role .where { font-size: 0.95rem; font-style: italic; color: var(--muted); }
.role .dates { display: block; font-style: italic; font-size: 0.9375rem; color: var(--muted); }
.role ul { margin: 0.5rem 0 0; padding-left: 1.1rem; font-size: 1rem; line-height: 1.5; }
.role li + li { margin-top: 0.3rem; }
.role .tech { margin-top: 0.5rem; font-size: 0.875rem; color: var(--muted); }
@media (min-width: 66rem) {
  .role .dates { position: absolute; right: calc(100% + 1.75rem); width: 8rem; text-align: right; top: 0.7rem; }
}

.cv-list { list-style: none; padding: 0; margin: 0; font-size: 1rem; line-height: 1.5; }
.cv-list li { padding-block: 0.3rem; break-inside: avoid; }
.cv-list .yr { font-style: italic; color: var(--muted); margin-right: 0.5em; font-variant-numeric: tabular-nums; }
.cv-list a { color: var(--accent); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
.cv-list .sub { display: block; font-size: 0.875rem; color: var(--muted); }
.skills { margin: 0; font-size: 1rem; line-height: 1.5; }
.skills dt { font-weight: 520; margin-top: 0.5rem; }
.skills dd { margin: 0; color: var(--muted); }

@media print {
  .cv-head h1 { font-size: 26pt; }
  .section { margin-top: 1.3rem; }
  .role { padding-block: 0.3rem 0.5rem; }
  .role ul, .cv-list, .skills { font-size: 10pt; }
  .role h3 { font-size: 11.5pt; }
}
```

`src/pages/cv.astro`:
```astro
---
import "@/styles/cv.css";
import Base from "@/layouts/Base.astro";
import SectionHead from "@/components/SectionHead.astro";
import CvRole from "@/components/CvRole.astro";
import { SITE } from "@/lib/site";
import { education } from "@/data/education";
import { industry, pastResearch, awards, skills } from "@/data/cv";
import { researchRoles, sortRoles } from "@/lib/cv";
import { getBuilding, getResearch } from "@/lib/collections";

const [building, threads] = await Promise.all([getBuilding(), getResearch()]);
const industryRoles = sortRoles(industry);
const researchList = researchRoles(threads, pastResearch);
---
<Base
  title="CV"
  section="cv"
  col="44rem"
  description="Curriculum vitae of Harikeshav Rameshkumar: industry experience, research, education, selected projects, awards and skills."
  ogImage="/og/cv.png"
>
  <header class="mast cv-head">
    <h1 data-drift="0.14">{SITE.name}</h1>
    <p class="deck rise" data-drift="0.08" style="--i:2">Curriculum vitae</p>
    <p class="contact rise" style="--i:3">
      <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
      <a href={SITE.github}>github.com/Harikeshav-R</a>
      <a href={SITE.linkedin}>linkedin.com/in/harikeshav-rameshkumar</a>
      <a href={SITE.url}>harikeshav.me</a>
    </p>
    <p class="dl rise no-print" style="--i:3"><a class="u" href="/CV.pdf" download>Download PDF</a></p>
  </header>
  <hr class="thin draw" style="--dd:400ms" />

  <section class="section" id="industry" aria-labelledby="h-industry">
    <SectionHead id="h-industry" title="Industry experience" />
    {industryRoles.map((r) => <CvRole role={r} />)}
  </section>

  <section class="section" id="research" aria-labelledby="h-research">
    <SectionHead id="h-research" title="Research" />
    {researchList.map((r) => <CvRole role={r} />)}
  </section>

  <section class="section" id="education" aria-labelledby="h-education">
    <SectionHead id="h-education" title="Education" />
    <article class="role">
      <span class="dates">Expected {education.graduation}</span>
      <h3>{education.degree}, {education.school}</h3>
      <p class="where">{education.location} · GPA {education.gpa}</p>
      <ul>{education.honors.map((h) => <li>{h}</li>)}</ul>
      <p class="tech">Coursework: {education.coursework.join(", ")}.</p>
    </article>
  </section>

  <section class="section" id="projects" aria-labelledby="h-projects">
    <SectionHead id="h-projects" title="Selected projects" />
    <ul class="cv-list">
      {building.map((b) => (
        <li>
          <a href={`/building/${b.id}/`}>{b.data.title}</a>. {b.data.deck}.
          <span class="sub">{b.data.stack.join(", ")}</span>
        </li>
      ))}
    </ul>
  </section>

  <section class="section" id="awards" aria-labelledby="h-awards">
    <SectionHead id="h-awards" title="Awards" />
    <ul class="cv-list">
      {awards.map((a) => <li><span class="yr">{a.year}</span>{a.line}</li>)}
    </ul>
  </section>

  <section class="section" id="skills" aria-labelledby="h-skills">
    <SectionHead id="h-skills" title="Skills" />
    <dl class="skills">
      {skills.map((s) => (<><dt>{s.category}</dt><dd>{s.items.join(", ")}</dd></>))}
    </dl>
  </section>
</Base>
```
In `src/styles/print.css`, add `.no-print` to the selector list that is hidden in print, so it reads:
```css
  .strip nav, .skip, .back, .toc, #cur, #preview, .search-open, .foot .l, .no-print { display: none !important; }
```

- [ ] **Step 6: Write the static server and PDF script**

`scripts/lib/serve.mjs`:
```js
import http from "node:http";
import sirv from "sirv";

/** Serve a built directory on a random local port. */
export function serve(dir) {
  const handler = sirv(dir, { dev: false });
  const server = http.createServer((req, res) =>
    handler(req, res, () => {
      res.statusCode = 404;
      res.end("Not found");
    }),
  );
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        url: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}
```

`scripts/make-pdf.mjs`:
```js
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
```

- [ ] **Step 7: Build, run the spec, inspect the PDF**

```bash
pnpm exec playwright install chromium
pnpm build
cmp dist/CV.pdf dist/Resume.pdf && echo "identical"
pnpm test:e2e e2e/cv.spec.ts
```
Expected: `pnpm build` ends with `Wrote dist/CV.pdf and dist/Resume.pdf (...)`; `identical`; all CV tests PASS. Then read the PDF: `pdftotext -layout dist/CV.pdf - | head -60` (install with `brew install poppler` if missing) and `pdfinfo dist/CV.pdf | grep -E "Pages|Page size"` — expect `Page size: 612 x 792 pts (letter)` and a small page count (2 or 3). Open `dist/CV.pdf` and confirm: name and contact on page 1, sections in order, bullets not clipped, no phone/address, links clickable. Fix spacing in `cv.css` `@media print` if a role splits awkwardly.

- [ ] **Step 8: Commit**

```bash
pnpm lint && pnpm test
git add -A
git commit -m "feat: CV page and generated PDF (CV.pdf and Resume.pdf)"
```

---

### Task 10: /now

**Files:**
- Create: `src/pages/now.astro`, `e2e/now.spec.ts`

**Interfaces:**
- Consumes: `getResearch`, `education`, `formatMonthYear`.
- Produces: route `/now/`. The `UPDATED` constant in the file is the only thing the owner edits when refreshing the page.

- [ ] **Step 1: Write the spec first**

`e2e/now.spec.ts`:
```ts
import { expect, test } from "@playwright/test";

test("/now lists the research threads and carries an updated line", async ({ page }) => {
  await page.goto("/now/");
  await expect(page.getByRole("heading", { level: 1, name: "Now" })).toBeVisible();
  await expect(page.locator(".deck")).toContainText(/Updated \w+ \d{4}\./);
  await expect(page.locator(".prose li")).toHaveCount(4);
  await expect(page.getByRole("link", { name: /GPU TLB characterization/ })).toHaveAttribute("href", "/research/tum/");
});
```
Run → Expected: FAIL (404).

- [ ] **Step 2: Write the page**

`src/pages/now.astro`:
```astro
---
import Base from "@/layouts/Base.astro";
import PageHead from "@/components/PageHead.astro";
import { getResearch } from "@/lib/collections";
import { education } from "@/data/education";
import { formatMonthYear } from "@/lib/dates";

/** Update this date whenever the text below changes. */
const UPDATED = new Date("2026-12-14T00:00:00Z");
const threads = await getResearch();
---
<Base title="Now" description="What I am working on right now.">
  <PageHead title="Now" deck={`Updated ${formatMonthYear(UPDATED)}.`} />
  <div class="prose rise" style="--i:3">
    <p>I'm a computer science undergraduate at Ohio State, expected to graduate in {education.graduation}.</p>
    <p>I'm doing research with these groups:</p>
    <ul>
      {threads.map((t) => (
        <li><a href={`/research/${t.id}/`}>{t.data.title}</a> at {t.data.lab}</li>
      ))}
    </ul>
    <p>I'm also working on my first posts for <a href="/writing/">Writing</a>.</p>
  </div>
</Base>
```

- [ ] **Step 3: Verify and commit**

Run: `pnpm lint && pnpm build:site && pnpm test:e2e e2e/now.spec.ts` → Expected: PASS.

```bash
git add -A
git commit -m "feat: add /now page"
```

---

### Task 11: Search

**Files:**
- Create: `src/lib/search.ts`, `src/lib/search.test.ts`, `src/pages/search.json.ts`, `src/components/SearchDialog.astro`, `src/styles/search.css`, `src/scripts/search.ts`, `e2e/search.spec.ts`
- Modify: `src/layouts/Base.astro` (render the dialog, import `search.css`), `src/scripts/main.ts` (call `initSearch`)

**Interfaces:**
- Consumes: all collection helpers, `SITE`, `industry`/`pastResearch` data for CV keywords, `excerpt`, date helpers.
- Produces:
  - `type SearchKind = "Page" | "Building" | "Research" | "Update" | "Writing" | "Notebook" | "CV" | "Action"`; `interface SearchEntry { title: string; url: string; kind: SearchKind; hint?: string; keywords?: string }`; `rank(entries: SearchEntry[], query: string, limit?: number): SearchEntry[]`.
  - Route `/search.json` (JSON array of `SearchEntry`).
  - Events: the dialog dispatches `hk:modal` (`CustomEvent<boolean>`) on `document` and toggles `html.modal-open`.

- [ ] **Step 1: Write `src/lib/search.test.ts` and watch it fail**

```ts
import { describe, expect, it } from "vitest";
import { rank, type SearchEntry } from "./search";

const e = (title: string, extra: Partial<SearchEntry> = {}): SearchEntry => ({ title, url: `/${title}`, kind: "Page", ...extra });
const entries: SearchEntry[] = [
  e("Home"),
  e("LEAP", { kind: "Building", hint: "Runs Llama 3 70B", keywords: "C++20 distributed inference" }),
  e("Penumbra-FHE", { kind: "Building", keywords: "Rust encryption" }),
  e("GPU TLB characterization", { kind: "Research", hint: "TU Munich", keywords: "CUDA benchmark" }),
  e("GPU resource sharing for robotic learning", { kind: "Research", hint: "EPFL" }),
  e("Download CV", { kind: "Action", keywords: "resume pdf" }),
];

describe("rank", () => {
  it("returns the first entries for an empty query, honoring the limit", () => {
    expect(rank(entries, "  ", 3).map((x) => x.title)).toEqual(["Home", "LEAP", "Penumbra-FHE"]);
  });
  it("finds a title by prefix, ignoring case", () => expect(rank(entries, "leap")[0].title).toBe("LEAP"));
  it("matches words inside a title", () => expect(rank(entries, "fhe")[0].title).toBe("Penumbra-FHE"));
  it("requires every token to match somewhere", () => {
    expect(rank(entries, "gpu tlb").map((x) => x.title)).toEqual(["GPU TLB characterization"]);
    expect(rank(entries, "gpu zzz")).toEqual([]);
  });
  it("matches hints and keywords below title matches", () => {
    expect(rank(entries, "cuda").map((x) => x.title)).toEqual(["GPU TLB characterization"]);
    expect(rank(entries, "resume")[0].title).toBe("Download CV");
  });
  it("ranks a title-prefix match above a keyword-only match", () => {
    const list = [e("Other", { keywords: "gpu" }), e("GPU notes")];
    expect(rank(list, "gpu").map((x) => x.title)).toEqual(["GPU notes", "Other"]);
  });
  it("ignores accents", () => expect(rank([e("Café notes")], "cafe")).toHaveLength(1));
  it("keeps original order for equal scores", () => {
    const list = [e("Alpha one"), e("Alpha two")];
    expect(rank(list, "alpha").map((x) => x.title)).toEqual(["Alpha one", "Alpha two"]);
  });
  it("respects the limit", () => expect(rank(entries, "g", 1)).toHaveLength(1));
});
```
Run: `pnpm test` → Expected: FAIL (cannot resolve `./search`).

- [ ] **Step 2: Implement `src/lib/search.ts`**

```ts
export type SearchKind = "Page" | "Building" | "Research" | "Update" | "Writing" | "Notebook" | "CV" | "Action";

export interface SearchEntry {
  title: string;
  url: string;
  kind: SearchKind;
  hint?: string;
  keywords?: string;
}

const norm = (s: string): string => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

export function rank(entries: SearchEntry[], query: string, limit = 8): SearchEntry[] {
  const tokens = norm(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return entries.slice(0, limit);

  const scored: { entry: SearchEntry; score: number; index: number }[] = [];
  entries.forEach((entry, index) => {
    const title = norm(entry.title);
    const words = title.split(/[\s\-·:]+/);
    const rest = norm(`${entry.hint ?? ""} ${entry.keywords ?? ""} ${entry.kind}`);
    let score = 0;
    for (const t of tokens) {
      if (title.startsWith(t)) score += 4;
      else if (words.some((w) => w.startsWith(t))) score += 3;
      else if (title.includes(t)) score += 2;
      else if (rest.includes(t)) score += 1;
      else return; // every token must match
    }
    scored.push({ entry, score, index });
  });
  return scored
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((s) => s.entry);
}
```
Run: `pnpm test` → Expected: PASS.

- [ ] **Step 3: Write the e2e spec first**

`e2e/search.spec.ts`:
```ts
import { expect, test } from "@playwright/test";

test("Ctrl+K opens search, typing filters, Enter navigates", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search" });
  await expect(dialog).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/modal-open/);
  await page.getByRole("combobox", { name: "Search the site" }).fill("leap");
  await expect(page.getByRole("option").first()).toContainText("LEAP");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/building\/leap\/$/);
});

test("slash opens search and Escape closes it, restoring the native cursor", async ({ page }) => {
  await page.goto("/");
  await page.mouse.move(500, 400);
  await expect(page.locator("html")).toHaveClass(/has-cursor/);
  await page.keyboard.press("/");
  await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
  await expect(page.locator("#cur i")).toBeHidden();
  expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toBe("auto");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Search" })).toBeHidden();
  await expect(page.locator("html")).not.toHaveClass(/modal-open/);
  await expect(page.locator("#cur i")).toBeVisible();
});

test("the header Search button opens it and focus returns to the button on close", async ({ page }) => {
  await page.goto("/cv/");
  const button = page.getByRole("button", { name: "Search" });
  await button.click();
  await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});

test("an empty query lists pages and actions, including Download CV", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("option")).not.toHaveCount(0);
  await page.getByRole("combobox").fill("cv");
  await expect(page.getByRole("option", { name: /Download CV/ })).toBeVisible();
});

test("finds a research thread by lab and shows a message when nothing matches", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox");
  await box.fill("tum");
  await expect(page.getByRole("option").first()).toContainText("GPU TLB characterization");
  await box.fill("zzzzqqq");
  await expect(page.getByText("No matches.")).toBeVisible();
});

test("arrow keys move the active option", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox");
  await box.fill("gpu");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option").nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
});

test("typing a slash into the field does not reopen or break anything", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("a/b");
  await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible();
});
```
Run → Expected: FAIL.

- [ ] **Step 4: Write the search index endpoint**

`src/pages/search.json.ts`:
```ts
import type { APIRoute } from "astro";
import { getBuilding, getNotebook, getResearch, getUpdates, getWriting } from "@/lib/collections";
import { industry, pastResearch } from "@/data/cv";
import { SITE } from "@/lib/site";
import { excerpt } from "@/lib/text";
import { formatShortDay } from "@/lib/dates";
import { threadOf, updateSlug } from "@/lib/updates";
import type { SearchEntry } from "@/lib/search";

export const GET: APIRoute = async () => {
  const [building, research, updates, writing, notebook] = await Promise.all([
    getBuilding(), getResearch(), getUpdates(), getWriting(), getNotebook(),
  ]);
  const threadById = new Map(research.map((t) => [t.id, t]));
  const orgs = [...industry, ...pastResearch].map((r) => r.org).join(" ");

  const entries: SearchEntry[] = [
    { title: "Home", url: "/", kind: "Page" },
    { title: "Building", url: "/building/", kind: "Page", keywords: "projects" },
    { title: "Research", url: "/research/", kind: "Page", keywords: "threads updates" },
    { title: "Writing", url: "/writing/", kind: "Page", keywords: "blog posts" },
    { title: "Notebook", url: "/notebook/", kind: "Page", keywords: "notes" },
    { title: "CV", url: "/cv/", kind: "Page", keywords: "resume curriculum vitae" },
    { title: "Now", url: "/now/", kind: "Page" },
    { title: "Download CV", url: "/CV.pdf", kind: "Action", hint: "PDF", keywords: "resume pdf" },
    { title: "RSS feed", url: "/rss.xml", kind: "Action", keywords: "subscribe" },
    { title: "Email me", url: `mailto:${SITE.email}`, kind: "Action", hint: SITE.email, keywords: "contact" },
    { title: "GitHub", url: SITE.github, kind: "Action" },
    { title: "LinkedIn", url: SITE.linkedin, kind: "Action" },
    { title: "Industry experience", url: "/cv/#industry", kind: "CV", keywords: orgs },
    { title: "Research experience", url: "/cv/#research", kind: "CV" },
    { title: "Education", url: "/cv/#education", kind: "CV", keywords: "Ohio State GPA coursework" },
    { title: "Selected projects", url: "/cv/#projects", kind: "CV" },
    { title: "Awards", url: "/cv/#awards", kind: "CV", keywords: "hackathon" },
    { title: "Skills", url: "/cv/#skills", kind: "CV", keywords: "languages tools" },
    ...building.map((b) => ({
      title: b.data.title, url: `/building/${b.id}/`, kind: "Building" as const,
      hint: b.data.deck, keywords: b.data.stack.join(" "),
    })),
    ...research.map((t) => ({
      title: t.data.title, url: `/research/${t.id}/`, kind: "Research" as const,
      hint: t.data.lab, keywords: [t.id, ...t.data.tools, ...t.data.people, t.data.labFull].join(" "),
    })),
    ...updates.map((u) => {
      const thread = threadById.get(threadOf(u.id))!;
      return {
        title: u.data.title ?? `${thread.data.title}: update`,
        url: `/research/${threadOf(u.id)}/${updateSlug(u.id)}/`,
        kind: "Update" as const,
        hint: `${thread.data.lab} · ${formatShortDay(u.data.date)}`,
        keywords: excerpt(u.body ?? "", 300),
      };
    }),
    ...writing.map((p) => ({
      title: p.data.title, url: `/writing/${p.id}/`, kind: "Writing" as const,
      hint: p.data.summary, keywords: excerpt(p.body ?? "", 300),
    })),
    ...notebook.map((n) => ({
      title: n.data.title ?? (excerpt(n.body ?? "", 60) || formatShortDay(n.data.date)),
      url: `/notebook/${n.id}/`, kind: "Notebook" as const, hint: formatShortDay(n.data.date),
    })),
  ];

  return new Response(JSON.stringify(entries), { headers: { "Content-Type": "application/json" } });
};
```

- [ ] **Step 5: Write the dialog, styles and script**

`src/components/SearchDialog.astro`:
```astro
<dialog id="search" class="search" aria-label="Search">
  <input
    id="search-input"
    type="text"
    role="combobox"
    aria-label="Search the site"
    aria-expanded="true"
    aria-controls="search-list"
    aria-autocomplete="list"
    autocomplete="off"
    spellcheck="false"
    placeholder="Search pages, projects, research and writing"
  />
  <ul id="search-list" role="listbox" aria-label="Results" data-lenis-prevent></ul>
  <p class="search-help" aria-hidden="true"><span>↑↓ move</span><span>↵ open</span><span>esc close</span></p>
</dialog>
```

`src/styles/search.css`:
```css
.search {
  width: min(36rem, calc(100% - 2rem)); margin: 12vh auto auto; padding: 0;
  background: var(--bg); color: var(--ink); border: 1px solid var(--ink);
}
.search::backdrop { background: color-mix(in srgb, var(--bg) 85%, transparent); }
.search input {
  width: 100%; padding: 1rem 1.1rem; font: 1.25rem var(--serif); color: inherit;
  background: transparent; border: 0; border-bottom: 1px solid var(--rule);
}
.search input:focus-visible { outline-offset: -2px; }
.search ul { list-style: none; margin: 0; padding: 0.35rem 0; max-height: 50vh; overflow-y: auto; }
.search li a { display: flex; justify-content: space-between; gap: 1rem; padding: 0.5rem 1.1rem; }
.search li[aria-selected="true"] { background: color-mix(in srgb, var(--ink) 7%, transparent); }
.search li .k { color: var(--muted); font-style: italic; font-size: 0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 55%; }
.search li.none { padding: 0.6rem 1.1rem; color: var(--muted); font-style: italic; }
.search-help { margin: 0; padding: 0.55rem 1.1rem; border-top: 1px solid var(--rule); display: flex; gap: 1.25rem; font: 0.7rem var(--mono); color: var(--muted); }
```

`src/scripts/search.ts`:
```ts
import { rank, type SearchEntry } from "@/lib/search";

export function initSearch(): void {
  const dlg = document.getElementById("search") as HTMLDialogElement | null;
  if (!dlg) return;
  const input = dlg.querySelector<HTMLInputElement>("#search-input")!;
  const list = dlg.querySelector<HTMLUListElement>("#search-list")!;
  const root = document.documentElement;

  const isMac = /mac|iphone|ipad/i.test(navigator.userAgent);
  document.querySelectorAll(".search-open kbd").forEach((k) => (k.textContent = isMac ? "⌘K" : "Ctrl K"));

  let entries: SearchEntry[] = [];
  let loading: Promise<void> | null = null;
  let results: SearchEntry[] = [];
  let active = 0;

  const load = (): Promise<void> =>
    (loading ??= fetch("/search.json")
      .then((r) => r.json())
      .then((data: SearchEntry[]) => {
        entries = data;
      }));

  const render = () => {
    if (results.length === 0) {
      const li = document.createElement("li");
      li.className = "none";
      li.setAttribute("role", "presentation");
      li.textContent = "No matches.";
      list.replaceChildren(li);
      input.removeAttribute("aria-activedescendant");
      return;
    }
    list.replaceChildren(
      ...results.map((r, i) => {
        const li = document.createElement("li");
        li.id = `s-${i}`;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", String(i === active));
        const a = document.createElement("a");
        a.href = r.url;
        a.tabIndex = -1;
        const t = document.createElement("span");
        t.textContent = r.title;
        const k = document.createElement("span");
        k.className = "k";
        k.textContent = r.hint ? `${r.kind} · ${r.hint}` : r.kind;
        a.append(t, k);
        li.append(a);
        li.addEventListener("pointermove", () => select(i));
        return li;
      }),
    );
    input.setAttribute("aria-activedescendant", `s-${active}`);
  };

  const select = (i: number) => {
    if (i === active || results.length === 0) return;
    active = (i + results.length) % results.length;
    list.querySelectorAll("li").forEach((li, n) => li.setAttribute("aria-selected", String(n === active)));
    input.setAttribute("aria-activedescendant", `s-${active}`);
    list.children[active]?.scrollIntoView({ block: "nearest" });
  };

  const update = () => {
    results = rank(entries, input.value);
    active = 0;
    render();
  };

  const open = async () => {
    if (dlg.open) return;
    dlg.showModal();
    root.classList.add("modal-open");
    document.dispatchEvent(new CustomEvent("hk:modal", { detail: true }));
    input.value = "";
    results = [];
    render();
    await load();
    update();
  };

  dlg.addEventListener("close", () => {
    root.classList.remove("modal-open");
    document.dispatchEvent(new CustomEvent("hk:modal", { detail: false }));
  });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close(); // click on the backdrop
  });

  document.querySelectorAll("[data-search-open]").forEach((b) => b.addEventListener("click", open));

  addEventListener("keydown", (e) => {
    if (dlg.open) return;
    const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      void open();
    } else if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      void open();
    }
  });

  input.addEventListener("input", update);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      select(active + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      select(active - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      list.children[active]?.querySelector("a")?.click();
    }
  });
}
```
Note on `select`: it early-returns when `i === active`; for wrap-around the modulo runs after the check, so `select(active + 1)` with one result is a no-op, which is correct.

Wire it up:
- `src/scripts/main.ts`: add `import { initSearch } from "./search";` and call `initSearch();` after `initCursor();`.
- `src/layouts/Base.astro`: add `import SearchDialog from "@/components/SearchDialog.astro"; import "@/styles/search.css";` and render `<SearchDialog />` just before the closing `</body>` (before the `<script>`).

- [ ] **Step 6: Build and run**

Run: `pnpm lint && pnpm test && pnpm build:site && pnpm test:e2e e2e/search.spec.ts e2e/home.spec.ts`
Expected: all PASS. Also confirm `curl -s localhost:4321/search.json | head -c 300` (with `pnpm preview` running) starts with `[{"title":"Home"`.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: site search dialog with build-time index"
```

---

### Task 12: RSS feed, OG images, robots and sitemap

**Files:**
- Create: `src/pages/rss.xml.ts`, `src/lib/og.ts`, `src/lib/ogTargets.ts`, `src/pages/og/[...slug].png.ts`, `e2e/feeds.spec.ts`
- Modify: `public/robots.txt`

**Interfaces:**
- Consumes: collection helpers, `excerpt`, `threadOf`, `updateSlug`, `SITE`.
- Produces: `/rss.xml` (categories `writing` and `research-update`, newest first; Notebook excluded), `/og/<slug>.png` for every slug listed below, `/sitemap-index.xml`.
  - OG slugs (must match the `ogImage` props already set in earlier tasks): `index`, `cv`, `building/<id>`, `research/<thread>`, `research/<thread>/<update-slug>`, `writing/<id>`, `notebook/<id>`.

- [ ] **Step 1: Write the spec first**

`e2e/feeds.spec.ts`:
```ts
import { expect, test } from "@playwright/test";

test("rss.xml is a valid channel, newest first, without notebook entries", async ({ request }) => {
  const res = await request.get("/rss.xml");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("xml");
  const xml = await res.text();
  expect(xml).toContain("<channel>");
  expect(xml).toMatch(/<title>(<!\[CDATA\[)?Harikeshav Rameshkumar/);
  expect(xml).not.toContain("/notebook/");
  const dates = [...xml.matchAll(/<pubDate>([^<]+)<\/pubDate>/g)].map((m) => Date.parse(m[1]));
  expect(dates).toEqual([...dates].sort((a, b) => b - a));
});

test("sitemap lists the main pages and not the 404", async ({ request }) => {
  const index = await (await request.get("/sitemap-index.xml")).text();
  expect(index).toContain("sitemap-0.xml");
  const sm = await (await request.get("/sitemap-0.xml")).text();
  for (const p of ["/cv/", "/building/leap/", "/research/tum/", "/now/", "/writing/", "/notebook/"]) {
    expect(sm).toContain(`https://harikeshav.me${p}`);
  }
  expect(sm).not.toContain("/404");
});

test("robots.txt points at the sitemap", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toContain("Sitemap: https://harikeshav.me/sitemap-index.xml");
});

test("OG images exist for the paths pages reference", async ({ request }) => {
  for (const p of ["/og/index.png", "/og/cv.png", "/og/building/leap.png", "/og/research/epfl.png"]) {
    const res = await request.get(p);
    expect(res.status(), p).toBe(200);
    expect(res.headers()["content-type"], p).toBe("image/png");
    const body = await res.body();
    expect([...body.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  }
});

test("every page declares an og:image that resolves", async ({ page, request }) => {
  for (const p of ["/", "/cv/", "/building/leap/", "/research/epfl/"]) {
    await page.goto(p);
    const url = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(url, p).toMatch(/^https:\/\/harikeshav\.me\/og\//);
    expect((await request.get(new URL(url!).pathname)).status(), p).toBe(200);
  }
});
```
Run → Expected: FAIL.

- [ ] **Step 2: Write the feed**

`src/pages/rss.xml.ts`:
```ts
import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getResearch, getUpdates, getWriting } from "@/lib/collections";
import { SITE } from "@/lib/site";
import { excerpt } from "@/lib/text";
import { threadOf, updateSlug } from "@/lib/updates";

export async function GET(context: APIContext) {
  const [updates, writing, research] = await Promise.all([getUpdates(), getWriting(), getResearch()]);
  const threads = new Map(research.map((t) => [t.id, t]));

  const items = [
    ...writing.map((p) => ({
      title: p.data.title,
      pubDate: p.data.date,
      description: p.data.summary,
      link: `/writing/${p.id}/`,
      categories: ["writing"],
    })),
    ...updates.map((u) => {
      const thread = threads.get(threadOf(u.id))!;
      return {
        title: u.data.title ?? `${thread.data.title}: update`,
        pubDate: u.data.date,
        description: excerpt(u.body ?? "", 240) || u.data.next || thread.data.title,
        link: `/research/${threadOf(u.id)}/${updateSlug(u.id)}/`,
        categories: ["research-update"],
      };
    }),
  ].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());

  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site!,
    items,
    customData: "<language>en-us</language>",
  });
}
```

- [ ] **Step 3: Write the OG generator and endpoint**

`src/lib/og.ts`:
```ts
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

const fontDir = path.resolve("node_modules/@fontsource/newsreader/files");
let fonts: { regular: Buffer; italic: Buffer } | undefined;

async function loadFonts() {
  fonts ??= {
    regular: await readFile(path.join(fontDir, "newsreader-latin-400-normal.woff")),
    italic: await readFile(path.join(fontDir, "newsreader-latin-400-italic.woff")),
  };
  return fonts;
}

const el = (style: Record<string, string | number>, children: unknown) => ({ type: "div", props: { style, children } });

export async function renderOg({ title, kicker }: { title: string; kicker: string }): Promise<Uint8Array> {
  const f = await loadFonts();
  const tree = el(
    { display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", background: "#f6f2e9", color: "#1d1a15", padding: "72px 80px", fontFamily: "Newsreader" },
    [
      el({ display: "flex", fontSize: 30, fontStyle: "italic", color: "#6a6358" }, kicker),
      el({ display: "flex", fontSize: title.length > 48 ? 64 : 84, lineHeight: 1.05, letterSpacing: "-0.02em" }, title),
      el(
        { display: "flex", justifyContent: "space-between", fontSize: 28, color: "#6a6358", borderTop: "2px solid #1d1a15", paddingTop: 24 },
        [el({ display: "flex" }, "Harikeshav Rameshkumar"), el({ display: "flex" }, "harikeshav.me")],
      ),
    ],
  );
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Newsreader", data: f.regular, weight: 400, style: "normal" },
      { name: "Newsreader", data: f.italic, weight: 400, style: "italic" },
    ],
  });
  return new Resvg(svg).render().asPng();
}
```

`src/lib/ogTargets.ts`:
```ts
import { getBuilding, getNotebook, getResearch, getUpdates, getWriting } from "./collections";
import { excerpt } from "./text";
import { formatDay } from "./dates";
import { threadOf } from "./updates";

export interface OgTarget {
  slug: string;
  title: string;
  kicker: string;
}

export async function ogTargets(): Promise<OgTarget[]> {
  const [building, research, updates, writing, notebook] = await Promise.all([
    getBuilding(), getResearch(), getUpdates(), getWriting(), getNotebook(),
  ]);
  const threads = new Map(research.map((t) => [t.id, t]));
  return [
    { slug: "index", title: "Harikeshav Rameshkumar", kicker: "Low-level systems, production AI and research" },
    { slug: "cv", title: "Curriculum vitae", kicker: "Harikeshav Rameshkumar" },
    ...building.map((b) => ({ slug: `building/${b.id}`, title: b.data.title, kicker: "Building" })),
    ...research.map((t) => ({ slug: `research/${t.id}`, title: t.data.title, kicker: `Research · ${t.data.lab}` })),
    ...updates.map((u) => {
      const t = threads.get(threadOf(u.id))!;
      return { slug: `research/${u.id}`, title: u.data.title ?? `${t.data.title}: update`, kicker: `Research update · ${t.data.lab}` };
    }),
    ...writing.map((p) => ({ slug: `writing/${p.id}`, title: p.data.title, kicker: "Writing" })),
    ...notebook.map((n) => ({
      slug: `notebook/${n.id}`,
      title: n.data.title ?? (excerpt(n.body ?? "", 80) || formatDay(n.data.date)),
      kicker: "Notebook",
    })),
  ];
}
```

`src/pages/og/[...slug].png.ts`:
```ts
import type { APIRoute, GetStaticPaths } from "astro";
import { renderOg } from "@/lib/og";
import { ogTargets, type OgTarget } from "@/lib/ogTargets";

export const getStaticPaths: GetStaticPaths = async () =>
  (await ogTargets()).map((t) => ({ params: { slug: t.slug }, props: t }));

export const GET: APIRoute = async ({ props }) => {
  const { title, kicker } = props as OgTarget;
  const png = await renderOg({ title, kicker });
  return new Response(png as BodyInit, { headers: { "Content-Type": "image/png" } });
};
```
If a `.woff` file name differs, list the folder (`ls node_modules/@fontsource/newsreader/files | grep latin-400`) and use the real names.

- [ ] **Step 4: Point robots.txt at the sitemap**

Replace `public/robots.txt` with:
```
User-agent: *
Allow: /

Sitemap: https://harikeshav.me/sitemap-index.xml
```

- [ ] **Step 5: Build, run the spec, eyeball one image**

Run: `pnpm build:site && pnpm test:e2e e2e/feeds.spec.ts`
Expected: PASS. Open `dist/og/building/leap.png` and `dist/og/index.png`: paper background, serif title, kicker on top, name and domain in the footer rule, no clipped text. (Empty feed note: at launch `rss.xml` has no `<item>`; the pubDate-order test passes vacuously. Task 7/8 temp entries covered the non-empty path; re-run the check from Task 7 Step 6 once and confirm an item appears with `research-update`.)

- [ ] **Step 6: Commit**

```bash
pnpm lint && git add -A && git commit -m "feat: rss feed, generated OG images, robots and sitemap"
```

---

### Task 13: Quality gates (links, accessibility, Lighthouse), layout checks, CI, README

**Files:**
- Create: `scripts/lib/links.mjs`, `scripts/lib/links.test.mjs`, `scripts/check-links.mjs`, `scripts/check-a11y.mjs`, `lighthouserc.json`, `e2e/site.spec.ts`, `.github/workflows/deploy.yml` (rewrite), `README.md` (rewrite)

**Interfaces:**
- Consumes: built `dist/`, `serve`.
- Produces: `htmlFiles(dir)`, `pagePathOf(dist, file)`, `extractRefs(html)`, `internalTarget(ref, pagePath)`, `resolveFile(dist, pathname)`, `checkSite(dist): Promise<string[]>` from `scripts/lib/links.mjs`; scripts `pnpm check:links`, `pnpm check:a11y`, `pnpm check:lighthouse`.

- [ ] **Step 1: Write `scripts/lib/links.test.mjs` first**

```js
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { checkSite, extractRefs, internalTarget, pagePathOf } from "./links.mjs";

let dist;
const put = async (rel, body = "") => {
  await mkdir(path.dirname(path.join(dist, rel)), { recursive: true });
  await writeFile(path.join(dist, rel), body);
};

beforeEach(async () => {
  dist = await mkdtemp(path.join(os.tmpdir(), "dist-"));
});

describe("pagePathOf", () => {
  it("maps files to URL paths", () => {
    expect(pagePathOf("/d", "/d/index.html")).toBe("/");
    expect(pagePathOf("/d", "/d/cv/index.html")).toBe("/cv/");
    expect(pagePathOf("/d", "/d/404.html")).toBe("/404.html");
  });
});

describe("extractRefs", () => {
  it("collects href, src and og:image", () => {
    const refs = extractRefs(
      '<a href="/a/">x</a><img src="/i.png"><meta property="og:image" content="https://harikeshav.me/og/a.png"><template><a href="/t/">t</a></template>',
    );
    expect(refs).toEqual(expect.arrayContaining(["/a/", "/i.png", "https://harikeshav.me/og/a.png", "/t/"]));
  });
});

describe("internalTarget", () => {
  it("ignores external, mailto and data refs", () => {
    expect(internalTarget("https://example.com/x", "/")).toBeNull();
    expect(internalTarget("mailto:a@b.c", "/")).toBeNull();
    expect(internalTarget("data:image/png;base64,AAAA", "/")).toBeNull();
  });
  it("resolves site URLs, relative paths and fragments", () => {
    expect(internalTarget("https://harikeshav.me/cv/#skills", "/")).toEqual({ pathname: "/cv/", hash: "skills" });
    expect(internalTarget("#top", "/now/")).toEqual({ pathname: "/now/", hash: "top" });
    expect(internalTarget("../cv/", "/now/")).toEqual({ pathname: "/cv/", hash: "" });
  });
});

describe("checkSite", () => {
  it("passes a consistent site", async () => {
    await put("index.html", '<a href="/cv/">cv</a><a href="/cv/#industry">i</a><a href="#here" id="here">h</a><a href="/CV.pdf">p</a><a href="https://x.dev">e</a>');
    await put("cv/index.html", '<h2 id="industry">Industry</h2>');
    await put("CV.pdf", "%PDF-");
    expect(await checkSite(dist)).toEqual([]);
  });
  it("reports a missing page, a missing fragment and a missing og image", async () => {
    await put("index.html", '<a href="/missing/">m</a><a href="/cv/#nope">f</a><meta property="og:image" content="https://harikeshav.me/og/index.png">');
    await put("cv/index.html", '<h2 id="industry">Industry</h2>');
    const errors = await checkSite(dist);
    expect(errors).toEqual([
      "index.html: broken link /missing/",
      "index.html: broken link https://harikeshav.me/og/index.png",
      "index.html: missing fragment /cv/#nope",
    ].sort());
  });
  it("accepts extensionless URLs that map to a directory index", async () => {
    await put("index.html", '<a href="/cv">cv</a>');
    await put("cv/index.html", "<h1>cv</h1>");
    expect(await checkSite(dist)).toEqual([]);
  });
});
```
Run: `pnpm test` → Expected: FAIL (cannot resolve `./links.mjs`).

- [ ] **Step 2: Implement `scripts/lib/links.mjs`, `scripts/check-links.mjs`**

```js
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
    for (const attr of ["href", "src"]) {
      const v = el.getAttribute(attr);
      if (v) refs.push(v);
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
```
Note the test expects `index.html: missing fragment /cv/#nope` and the two `broken link` entries sorted lexicographically; `Array.prototype.sort` on both sides keeps the comparison consistent.

```js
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
```
Run: `pnpm test` → Expected: PASS. Then `pnpm build && pnpm check:links` → Expected: `Checked N pages: all internal links, assets and fragments resolve`. Fix any reported broken link at its source.

- [ ] **Step 3: Write the accessibility check**

`scripts/check-a11y.mjs`:
```js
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
```
Run: `pnpm build && pnpm check:a11y`. Expected: `axe: no violations`. Likely first-run findings and their fixes: `link-in-text-block` (inline links must be underlined with real `text-decoration`; `.prose a` already is) ; `color-contrast` on muted italic text (darken `--muted` slightly in both schemes rather than adding exceptions); `region`/landmark complaints (all content is inside `<main>`, strip nav has `aria-label`). Fix the cause, never disable a rule.

- [ ] **Step 4: Write the layout/keyboard e2e and Lighthouse config**

`e2e/site.spec.ts`:
```ts
import path from "node:path";
import { expect, test } from "@playwright/test";
import { htmlFiles, pagePathOf } from "../scripts/lib/links.mjs";

const routes = async () => {
  const dist = path.resolve("dist");
  return (await htmlFiles(dist)).map((f) => pagePathOf(dist, f)).filter((p) => p !== "/404.html");
};

test("no page scrolls horizontally at 320px and each has exactly one h1", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const p of await routes()) {
    await page.goto(p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${p} overflows`).toBe(true);
    await expect(page.locator("h1"), p).toHaveCount(1);
  }
});

test("the skip link is the first tab stop and focus is always visible", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
  expect(outline).not.toBe("none");
});

test("the current section is marked in the navigation", async ({ page }) => {
  for (const [p, name] of [["/building/", "Building"], ["/research/epfl/", "Research"], ["/cv/", "CV"]] as const) {
    await page.goto(p);
    await expect(page.locator('nav[aria-label="Primary"] a[aria-current="page"]')).toHaveText(name);
  }
});

test("the 404 page keeps the layout", async ({ page }) => {
  const res = await page.goto("/definitely-not-here/");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
});
```
`lighthouserc.json`:
```json
{
  "ci": {
    "collect": {
      "staticDistDir": "./dist",
      "numberOfRuns": 1,
      "settings": { "chromeFlags": "--no-sandbox" }
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.9 }],
        "categories:accessibility": ["error", { "minScore": 1 }],
        "categories:best-practices": ["error", { "minScore": 0.95 }],
        "categories:seo": ["error", { "minScore": 0.95 }],
        "resource-summary:script:size": ["error", { "maxNumericValue": 90000 }],
        "resource-summary:font:size": ["error", { "maxNumericValue": 450000 }]
      }
    },
    "upload": { "target": "filesystem", "outputDir": ".lighthouseci" }
  }
}
```
Run: `pnpm build && pnpm test:e2e e2e/site.spec.ts && pnpm check:lighthouse`. Expected: e2e PASS; Lighthouse prints all assertions passing. If performance misses 0.9 because the masthead reveal delays LCP, keep the choreography but shorten the `.ln > span` delay; do not weaken the budget without telling the owner.

- [ ] **Step 5: Rewrite the CI workflow**

`.github/workflows/deploy.yml`:
```yaml
name: Verify and deploy

on:
  push:
    branches: [main, redesign]
  pull_request:
  workflow_dispatch:
  # Future-dated posts and updates are filtered against the build time, so a nightly
  # rebuild publishes them on their date.
  schedule:
    - cron: "0 7 * * *"

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages-${{ github.ref }}
  cancel-in-progress: false

jobs:
  verify:
    runs-on: ubuntu-latest
    env:
      CI: "1"
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v6
        with:
          version: 12
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm exec playwright install --with-deps chromium
      - run: pnpm lint
      - run: pnpm test
      - run: pnpm build
      - run: pnpm test:e2e
      - run: pnpm check:links
      - run: pnpm check:a11y
      - run: pnpm check:lighthouse
      - name: Configure Pages
        if: github.ref == 'refs/heads/main'
        uses: actions/configure-pages@v6
        with:
          enablement: true
      - name: Upload artifact
        if: github.ref == 'refs/heads/main'
        uses: actions/upload-pages-artifact@v5
        with:
          path: dist

  deploy:
    needs: verify
    if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```
Check the YAML parses: `pnpm dlx yaml-lint .github/workflows/deploy.yml` or `node -e "console.log(require('node:fs').readFileSync('.github/workflows/deploy.yml','utf8').length)"` and a visual pass; the action versions are copied from the previous workflow.

- [ ] **Step 6: Rewrite `README.md`**

```markdown
# harikeshav.me

Personal site: projects, research notes, writing, a notebook and a CV. Built with Astro and plain CSS, deployed to GitHub Pages.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Dev server at http://localhost:4321 |
| `pnpm build` | Type-check, build, then generate `dist/CV.pdf` and `dist/Resume.pdf` (needs `pnpm exec playwright install chromium` once) |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | Browser tests (Playwright) |
| `pnpm check:links` / `check:a11y` / `check:lighthouse` | Quality gates run in CI |
| `pnpm new:update <thread> [title]` | New research update, e.g. `pnpm new:update epfl "First look"` |
| `pnpm new:note [title]` | New notebook entry |

## Writing content

- **Research update:** `pnpm new:update <thread> [title]` creates `src/content/updates/<thread>/<date>-<slug>.mdx`. Threads are the file names in `src/content/research/` (`mpi-sws`, `osu`, `epfl`, `tum`). Write MDX, commit, push. A mistyped thread folder fails the build.
- **Blog post:** add `src/content/writing/<date>-<slug>.mdx` with `title`, `summary`, `date`.
- **Notebook entry:** `pnpm new:note`. Images next to the file are optimized when referenced as `![alt](./photo.jpg)`.
- **Project or research page:** edit `src/content/building/*.mdx` or `src/content/research/*.mdx`.
- **CV:** industry roles, awards and skills live in `src/data/cv.ts`; education in `src/data/education.ts`. Research roles come from `src/content/research/*.mdx` (`cv:` block) and projects from `src/content/building/*.mdx`.
- **/now:** edit `src/pages/now.astro` and bump `UPDATED`.
- `draft: true` or a future `date` hides an entry everywhere; a nightly rebuild publishes future-dated entries on their day.

## Notes

- `/Resume.pdf` is the same file as `/CV.pdf` (older emailed links keep working).
- Motion (smooth scroll, custom cursor, page transitions, row preview) switches off under `prefers-reduced-motion`; the cursor and preview are fine-pointer only.
- Deploys: every push to `main` builds, runs all checks and publishes to GitHub Pages (`public/CNAME`).
```

- [ ] **Step 7: Run everything and commit**

Run: `pnpm lint && pnpm test && pnpm build && pnpm test:e2e && pnpm check:links && pnpm check:a11y && pnpm check:lighthouse`
Expected: every command exits 0.

```bash
git add -A
git commit -m "chore: link, accessibility and Lighthouse gates, CI workflow and README"
```

---

### Task 14: Final verification and hand-off

**Files:** none (verification only; fix defects in the file that owns them and re-run the relevant task's checks).

- [ ] **Step 1: Clean full run from a fresh install**

```bash
rm -rf node_modules dist .astro
pnpm install --frozen-lockfile
pnpm lint && pnpm test && pnpm build && pnpm test:e2e && pnpm check:links && pnpm check:a11y && pnpm check:lighthouse
cmp dist/CV.pdf dist/Resume.pdf && echo "pdfs identical"
```
Expected: everything exits 0 and prints `pdfs identical`.

- [ ] **Step 2: Real-browser pass with `pnpm preview`** (desktop 1365px and mobile 390px; light and dark each)

Check and note anything that differs from `docs/superpowers/mockups/a3-motion.html` / `a3-leap.html`:
- Home: first-load choreography (name lines rise, rules draw, blocks fade up in order); sidenote in the right margin; margin figures in the left margin; hover fade/nudge/arrow; cursor dot→rings→bar; preview card with diagram and stat for four projects and tagline for RSSI.
- Click LEAP: View Transition morphs the title; strip persists; no first-load replay on the destination; cursor stays continuous.
- Heavy scroll: wheel flick coasts about 1.5 s; masthead drifts slower than the page; anchors (`/cv/#skills`, TOC links) scroll smoothly.
- Keyboard only: Tab order starts with the skip link; focus ring visible on nav, rows, search; `Ctrl/Cmd+K` and `/` open search, arrows/Enter/Esc work; focus returns to the opener.
- Reduced motion (DevTools rendering emulation): no cursor, no preview, no smooth scroll, no animations, hairlines visible.
- Touch emulation: no cursor or preview, native scrolling, nav wraps cleanly.
- Print preview of `/cv/` and of a temporary post: Letter size, no nav, links readable, no clipped bullets. Open `dist/CV.pdf` itself and read every page.
- `view-source` of `/`: `<title>`, description, canonical, OG and Twitter tags present.
- Firefox and Safari spot check (View Transitions may simply not animate there; everything else must work).

- [ ] **Step 3: Content review list for the owner** (these claims were carried over from the old site; none were invented, but the owner must confirm they are current and acceptable to publish)

Deliver this list verbatim in the hand-off message:
1. CV dates and roles (GE Aerospace Jun–Aug 2026, Wayfair Dec 2025–Feb 2026, Palantir Nov 2025–Jan 2026, Siage Jun–Aug 2025, IIT Madras Jun–Oct 2023) and the four research start months.
2. GPA 3.9 / 4.0 and "expected May 2028" (sidenote and CV).
3. The CV research bullets include numbers (60 configurations, 8 fault scenarios, 16-to-17-page step, 8 GiB/64 GiB). They were already public on the old site. Remove them from `src/content/research/*.mdx` if unpublished work should stay private.
4. Research thread pages name people exactly as the old site listed them ("Dr. X, Y") without saying who is advisor and who is collaborator.
5. Project copy comes from the old project descriptions; "RSSI Prediction" is not linked to the IIT Madras internship because the old data did not say so.
6. The Honda Challenge win at HackOHI/O appeared only on a dropped project (`DriveDataDollars`) and has no year, so it is not in CV Awards. Add it to `src/data/cv.ts` if wanted.
7. The `/now` text and the home deck/lede are drafts for the owner to edit.
8. `/Resume.pdf` now serves the full CV including industry roles (accepted in the spec).
9. Old URLs (`/blog/*`, `/Resume-Research.pdf`, `/Resume-Corporate.pdf`) no longer exist.

- [ ] **Step 4: Stop and hand off**

Do not merge to `main` and do not push `main`. Report: the branch name and last commit, the verification commands that passed with their results, any deviation from the spec (search is vanilla TypeScript with no React; `trailingSlash: "always"`; `status` field dropped from research; headings come from Astro's `render()`), and the content review list above. The owner decides when to merge `redesign` into `main`, which triggers the production deploy.

---

## Self-Review (completed by the plan author)

**Spec coverage**

| Spec requirement | Task |
|---|---|
| Routes, nav, removed content, `/Resume.pdf` = CV | 1 (deletions), 2, 5, 6, 7, 8, 9, 10 |
| Editorial visual language, tokens, strip, masthead, sidenote, section heads, footer | 2, 5 |
| Ban list respected, tech tags plain text | 2 (CSS), 6 (`Built with` plain text) |
| Page transitions, load-in, drawn rules, hover, cursor, preview, reduced motion | 5 (+ e2e) |
| Heavy inertial scroll + drift | 5 |
| Search (⌘K and `/`, header button, build-time index) | 11 |
| Copy rewritten from sourced facts; no invented claims | 4, 9, 10, 14 (review list) |
| Research threads, updates, per-update pages, global feed on index, `pnpm new:update`, reading time > 3 min | 3, 4, 7 |
| Writing (year groups, TOC, footnotes, Shiki, reading time), Notebook (not on Home, not in feed), `pnpm new:note` | 3, 6, 8, 12 |
| CV data, order, contact rules, PDF at `/CV.pdf` and `/Resume.pdf` | 9 |
| One feed with categories, sitemap, robots, OG images, print CSS | 2 (print), 9, 12 |
| Build, links, axe, Lighthouse in CI; real-browser pass | 13, 14 |
| Branch `redesign`, nothing to production | Global Constraints, 14 |

**Placeholder scan:** no TBD/TODO; every code step carries code. The only judgement calls are named: font file names in Task 12 Step 3, and fixes for first-run axe/Lighthouse findings in Task 13 (the cause is fixed, never the rule).

**Type consistency:** `Role` (Task 9) is used by `data/cv.ts`, `CvRole.astro`, `cv.test.ts`. `SearchEntry`/`rank` (Task 11) match `search.json.ts` and `search.ts`. `scaffoldNote`/`scaffoldUpdate` signatures (Task 7) match their CLIs and tests. `PageHead`'s `meta` prop (Task 2) is used in Tasks 7 and 8. OG slugs in Task 12 match the `ogImage` props set in Tasks 6 to 9 (`/og/building/<id>.png`, `/og/research/<thread>.png`, `/og/research/<thread>/<slug>.png`, `/og/writing/<id>.png`, `/og/notebook/<id>.png`, `/og/cv.png`, default `/og/index.png`).

**Review Focus coverage:** (1) Task 3 unit tests + Task 7 Step 6; (2) Task 3 + Task 7 Step 6; (3) Tasks 7, 8 empty-state specs and Task 12 empty feed; (4) Task 5 and Task 11 e2e; (5) Task 9 script guards + spec; (6) Task 5 and Task 13 `site.spec.ts`.
