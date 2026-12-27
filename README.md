# harikeshav.me

Personal site: projects, research notes, writing, a notebook and a CV. Built with Astro and plain CSS, deployed to GitHub Pages.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Dev server at http://localhost:4321 |
| `pnpm build` | Type-check, build, then generate `dist/CV.pdf` and `dist/Resume.pdf` (needs `pnpm exec playwright install chromium` once) |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | Browser tests (Playwright); locally builds the site and PDFs before preview unless a server is already running |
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
- Motion (scroll-linked effects, custom cursor, page transitions, row preview) switches off under `prefers-reduced-motion`; the cursor and preview are fine-pointer only.
- Deploys: every push to `main` builds, runs all checks and publishes to GitHub Pages (`public/CNAME`).
