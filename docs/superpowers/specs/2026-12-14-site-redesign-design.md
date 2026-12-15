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
- Editorial treatment (chosen mockup: `docs/superpowers/mockups/a3-motion.html`, derived from A "Index"; reference `a2-editorial.html` for the static version):
  - Strip: italic dateline (place and month/year) left, nav right, then a thick-over-thin rule.
  - Home masthead: name in large Newsreader (up to ~4.25rem, weight ~380, tight tracking), italic one-line deck, hairline rule, then a lede paragraph whose first words are in small caps. A numbered sidenote sits in the right margin on wide screens and moves inline under the paragraph on narrow ones.
  - Section heads: small caps, a hairline running to an italic "All …" link.
  - Margin figures and dates (left margin) are italic serif, not monospace. Monospace is used only for code and the ⌘K hint.
  - Project and research pages repeat the strip and rule, then a "← Building" link, a large title, an italic deck, body text with key facts in the left margin, and figures with italic captions.
  - Footer: rule, contact links, copyright line, colophon naming the typefaces.
- Imagery: no photograph. Authored inline SVG diagrams (ink/rust palette) where a project or thread warrants one.
- Ban list (never used): gradients/glows, bento grids, soft-shadow rounded cards, glass blur, pill/chip badges, icon-in-circle, emoji, counter/stat tickers, fade-up on scroll for every block, purple/blue accents, sparkles, three-column feature grids, centered hero with two CTA buttons, dotted/grid textures. Tech tags are plain text lists.

## 4. Motion and interaction

- Page transitions: cross-document View Transitions (`@view-transition { navigation: auto }`). The strip persists; a row title morphs into the destination page's title (`view-transition-name` per project). Arrivals from another page on the site skip the first-load choreography.
- First load on Home: each line of the name rises out of a mask, rules draw in from the left, other blocks fade up in order (about 70 ms apart). No other block-level scroll effects.
- The one scroll-linked effect: section hairlines draw in once when their heading enters the viewport.
- Hover: nav and link underlines draw in; hovered row stays at full ink, siblings fade; the title nudges right, the arrow slides in, the margin figure turns rust; `:focus-visible` mirrors hover. All easing is a single slow-out curve (~0.4–0.5 s).
- Custom cursor (fine pointers only, never on touch): an 8px ink dot with slight lag; a 28px rust ring over links; a 52px rust ring over rows; a 2×26px bar over text. Scales down on press. Native cursor hidden only after the first real pointer move, restored when the pointer leaves the window, and position is carried across page transitions.
- Floating preview over project rows: authored SVG diagram + one headline stat; rows without a diagram show tagline only. Pointer-only; touch devices get none. Offset ~44px from the pointer so it clears the cursor ring.
- Under `prefers-reduced-motion` all of the above is off: no animations or transitions, no page transitions, no preview, no custom cursor (native cursor), section hairlines shown statically.
- Heavy, smooth scroll (owner request, overrides the earlier "no smooth scroll" stance): Lenis (MIT) with `lerp` ≈ 0.055 and `wheelMultiplier` ≈ 0.85, so the page keeps coasting about 1.5 s after the wheel stops. It uses the native scroll position and scrollbar, so keyboard, find-in-page, anchors and fragment links keep working (`anchors: true`). Native touch scrolling is left alone. Masthead title and deck drift slower than the page (`data-drift` 0.14 and 0.08) via the independent `translate` property. While scrolling, the row preview hides and the cursor re-evaluates what is under the pointer. Off entirely under `prefers-reduced-motion` (native scrolling, no drift).
- Search: Cmd/Ctrl+K and `/` open a minimal modal over pages, projects, research threads/updates, posts, CV sections, and actions ("Download CV"). A visible "Search" text button sits in the header. Index is generated at build time.

## 5. Content

- All copy rewritten in plain first person, specific, dry; no buzzwords or superlatives. Sources: existing `src/data/*`, public repo READMEs, and owner statements. Nothing is invented; claims that cannot be sourced are listed for the owner to verify.
- Home deck: "Low-level systems, production AI, and research on GPU and machine-learning systems." Lede: "I build low-level systems and production AI. I also do research on GPU systems, distributed graph learning and multi-agent LLMs, with groups at MPI-SWS, EPFL, TU Munich and Ohio State, where I'm an undergraduate in computer science." (The earlier draft said "cryptography"; the research threads are not cryptography, so it was dropped.)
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

- Framework: Astro 7 (static output, `trailingSlash: "always"`), MDX, content collections (`building`, `research`, `updates`, `writing`, `notebook`), Shiki dual theme, GitHub Pages, pnpm. Plain CSS (no Tailwind) and plain TypeScript for the few browser scripts; no React and no `motion` library (the preview, cursor, rules and search are small vanilla modules; Lenis provides the scroll). Page transitions are native cross-document View Transitions (CSS only).
- Replaces the custom Vite router, prerender script, Tailwind setup and `vite/*` MDX plugins. The table of contents uses the `headings` array that Astro's `render()` returns.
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
