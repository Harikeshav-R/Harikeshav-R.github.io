# Illustrated portfolio implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the approved illustrated engineering portfolio on all routes.

**Architecture:** Render linked, layered inline SVG in Astro. Keep curated features and archives on existing content queries; share CSS ink and paper variables across illustrations and page templates.

**Tech Stack:** Astro, MDX, CSS, Playwright.

**Spec:** docs/superpowers/specs/2026-12-31-illustrated-portfolio-design.md

## Global Constraints

Preserve URLs, feeds, PDFs, search, publication rules, custom cursor and scroll effects. No new app dependencies, pushes or deployment.

## Review Focus

- Touch navigation works in one tap.
- Keyboard focus reveals labels without motion.
- Dark-mode hatching contrasts with paper.
- 320px viewport fits long names.
- Empty collections remain accessible but unfeatured.

---

### Task 1: Cover
- [ ] In `e2e/home.spec.ts` assert GPU destinations, touch activation and reduced-motion keyboard navigation alongside existing cursor and width checks.
- [ ] Create `src/components/Gpu.astro` with native Projects, Research and CV links and CSS transforms; use in `src/pages/index.astro` alongside “I build systems for training and inference.”
- [ ] Check `playwright test e2e/home.spec.ts` for navigation and no overflow.

### Task 2: Illustrated stories
- [ ] Create `src/components/Plate.astro` receiving `id: string` for five project slugs and research, writing, notebook, now and 404 art. Use shared ink/paper colors.
- [ ] Feature LEAP then GPU research on home. Keep all work linked and suppress empty writing/notebook promotions; test visibility in `e2e/home.spec.ts`.
- [ ] Integrate plates into `src/pages/building/`, `src/pages/research/`, `src/layouts/Entry.astro`, `src/pages/now.astro` and `src/pages/404.astro`. Inspect light/dark renders.

### Task 3: Shell and verification
- [ ] Redesign `src/components/Strip.astro`, `Footer.astro`, `PageHead.astro` and `src/styles/` for responsive navigation, indexes, articles, search and CV. Keep print independent.
- [ ] Run `pnpm build`, browser tests across affected pages, links and accessibility checks. Inspect representative renders, PDF layout and performance. Require passing checks and independent review before delivery.
