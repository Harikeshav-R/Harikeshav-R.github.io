# harikeshav.me redesign — design spec

Date: 2026-12-14. Branch: `redesign` (worktree `../Harikeshav-R.github.io-redesign`). Production (`main`) is untouched until the owner approves a merge; pushes to `main` auto-deploy to GitHub Pages.

## 1. Goal

Replace the Neovim-themed portfolio with a super-minimalist, editorial personal site that does not look AI-generated.

- Audience: research labs, industry recruiters, engineers (all three, equal).
- Primary action within ~10 seconds: understand who the owner is and open the CV.
- Why: the editor chrome is a gimmick that is hard to scan, the look is dated, and the content/story changed.

Success criteria:
- A visitor reaches the CV, a research thread, or a project from Home in one click.
- No item on the ban list (section 3) appears anywhere.
- All checks in section 9 pass in CI.
- The owner can post a research update with one command and one push.

## 2. Information architecture

| Route | Purpose |
|---|---|
| `/` | Intro (name, one tagline sentence, link row: CV · GitHub · LinkedIn · Email · RSS) → Selected work (all 5 Building pages) → Research (threads with "latest update: date") → Writing (hidden section logic, see below) |
| `/building` | Index of 5 project pages |
| `/building/<slug>` | Case study: Penumbra-FHE, LEAP, Understudy, Distill, RSSI Prediction |
| `/research` | Active threads (MPI-SWS, OSU, EPFL, TUM) + global chronological feed of all updates |
| `/research/<thread>` | Fixed summary on top, reverse-chron update log below |
| `/research/<thread>/<update>` | One update (sub-page) |
| `/writing`, `/writing/<slug>` | Blog. Launch state: empty-state page ("First post coming soon", RSS link). All four existing posts are deleted |
| `/notebook`, `/notebook/<slug>` | Non-work space for anything: thoughts, photos, music, links, hobbies. Reverse-chron list (date, title or first line). Empty state at launch. Not shown on Home |
| `/cv` | HTML CV with print stylesheet; downloadable PDF |
| `/CV.pdf`, `/Resume.pdf` | Generated CV PDF (same bytes). `/Resume.pdf` kept so previously emailed links keep working |
| `/now` | Drafted by the agent from current research threads/coursework; carries "Updated <month year>" |
| `/rss.xml` | One feed, categorized: `writing` + `research-update`. Notebook entries are not in the feed at launch |
| `404` | Designed 404 |

Header nav: plain text links — Building · Research · Writing · Notebook · CV · Search. Name (wordmark) links home. Writing stays in nav and Home with an empty state at launch (owner decision).

Removed: 17 projects (everywhere on the site and CV project list), IIT Madras as a Research entry (CV only), three of four blog posts plus the Spartan post (all four deleted), old URLs (not preserved, no redirects), splash, Neovim chrome, ASCII headshot, `public/Headshot.jpg`, `public/Resume-Research.pdf`, `public/Resume-Corporate.pdf`.

Hackathon wins remain as plain lines in CV "Awards" (event + placement), with no link to a project page.

## 3. Visual language

- Type: Newsreader (text and headings), JetBrains Mono (code, small metadata). Self-hosted; no third-party font requests.
- Color: warm off-white paper, near-black ink, one muted rust accent used for links and small marks only. Dark mode follows `prefers-color-scheme`; no toggle.
- Layout: single reading column (~40rem). On wide screens, dates and metadata sit in the left margin. Header is plain text links with no bar or background. Generous whitespace.
- Imagery: no photograph. Authored inline SVG diagrams (ink/rust palette) where a project or thread warrants one.
- Ban list (never used): gradients/glows, bento grids, soft-shadow rounded cards, glass blur, pill/chip badges, icon-in-circle, emoji, counter/stat tickers, fade-up on scroll for every block, purple/blue accents, sparkles, three-column feature grids, centered hero with two CTA buttons, dotted/grid textures. Tech tags are plain text lists.

## 4. Motion and interaction

- View Transitions between pages (shared title element morph where natural).
- Home: one short ordered load-in on first paint. No scroll-triggered effects.
- List rows: hovered row stays at full ink, siblings fade; arrow slides in; link underlines draw in; `:focus-visible` mirrors hover.
- Floating preview over project rows: authored SVG diagram + one headline stat; rows without a diagram show tagline only. Pointer-only; touch devices get none.
- Everything above is disabled under `prefers-reduced-motion`.
- Search: Cmd/Ctrl+K and `/` open a minimal modal over pages, projects, research threads/updates, posts, CV sections, and actions ("Download CV"). A visible "Search" text button sits in the header. Index is generated at build time.

## 5. Content

- All copy rewritten in plain first person, specific, dry; no buzzwords or superlatives. Sources: existing `src/data/*`, public repo READMEs, and owner statements. Nothing is invented; claims that cannot be sourced are listed for the owner to verify.
- Tagline draft: "I'm Harikeshav. I build low-level systems and production AI, and I do research in systems, cryptography and ML at MPI-SWS, EPFL, TU Munich and Ohio State." (tuned during mockups)
- Research detail depth: problem statement, role, tools, collaborators/advisors as named on the current site; no unpublished results or numbers. No publications section (none exist).
- Research updates: owner posts roughly every two weeks. No disclosure gate is built (owner's decision; content safety stays with the owner).
- Update format: date, optional title, freeform MDX body (code, SVG, images allowed), optional "Next" line. No tags, no comments. Reading time shown only when > 3 min.
- Authoring: `pnpm new:update <thread>` scaffolds `src/content/research/<thread>/<date>-<slug>.mdx`.
- Blog post features: date, reading time, desktop-margin TOC, footnotes, Shiki code. No tags, comments, or newsletter. Year-grouped list.
- Notebook entries: date, optional title, freeform MDX body (text, images, embeds as plain links). Images go through Astro's image pipeline. Same typography and column as Writing; no reading time, TOC, or tags. Authoring: `pnpm new:note [slug]` scaffolds `src/content/notebook/<date>-<slug>.mdx`. Name chosen as plain and unlabeled-by-topic; renaming is a one-line route/nav change.

## 6. CV

- Single source of truth: structured data in `src/data/` (experience, education, awards, skills, selected projects).
- HTML page at `/cv`; PDF generated at build time by printing that page (headless Chromium, US Letter), published as `/CV.pdf` and `/Resume.pdf`.
- Order: Industry experience → Research → Education → Selected projects (the 5) → Awards → Skills. Each section reverse-chronological. Industry before research is the owner's choice.
- Contact on CV and site: email, GitHub, LinkedIn, harikeshav.me. No phone or address. GPA and graduation date stay.
- Note: `/Resume.pdf` previously served only the research resume; it now shows industry roles too. Owner accepted this.

## 7. Technical design

- Framework: Astro (static output), MDX, content collections (`building`, `research`, `updates`, `writing`, `notebook`), Shiki, GitHub Pages, pnpm. React island for search only. Motion library (`motion`, not `framer-motion`) only where a hover preview needs it; prefer CSS/View Transitions otherwise.
- Replaces the custom Vite router, prerender script, and `vite/*` MDX plugins. The existing remark TOC and heading-slug logic is reused where Astro's defaults do not cover it.
- Build outputs: static pages, `rss.xml`, `sitemap.xml`, `robots.txt`, `CNAME`, per-page generated typographic OG images, `CV.pdf`, `Resume.pdf`.
- Print stylesheet applies to `/cv` and to posts.
- Search index: JSON generated at build time.
- Deployment: existing GitHub Actions Pages workflow, adapted for Astro and for the Chromium PDF step.

## 8. Process

1. Spec (this file) reviewed and approved by the owner.
2. Three static Home mockups (A "Index" plain lists with left-margin dates; B "Letter" large prose intro carries the page; C "Ledger" ruled rows with mono metadata), each light and dark. The owner picks or mixes.
3. Implementation plan (writing-plans skill), then execution on `redesign`, commit per phase.
4. Verification, then the owner approves the merge to `main`. Nothing is pushed to production before that.

## 9. Verification

- `pnpm build` clean; TypeScript clean.
- Internal link check over the built site.
- axe accessibility check on key pages (Home, Building index + one page, Research index + thread + update, Writing, CV, 404).
- Lighthouse budget in CI.
- Manual: real browser at desktop and mobile widths, light and dark, keyboard-only pass, reduced-motion pass, `/cv` print preview, generated PDF inspected.
- No visual-regression baselines (not requested).

## 10. Assumptions (not discussed explicitly)

- Domain and `public/CNAME` unchanged. No analytics. No tags anywhere.
- Home "Selected work" lists all five Building pages.
- Advisor and collaborator names appear as on the current site.
- `/now` is drafted by the agent and corrected by the owner.

## 11. Open items for the owner

- Review that CV data (dates, roles, GPA) is current; `experience.ts` shows 2026 dates that the agent has not verified.
- Final tagline wording.
- First research updates and first blog posts are authored by the owner.
