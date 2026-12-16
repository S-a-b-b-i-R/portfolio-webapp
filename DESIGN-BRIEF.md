# Portfolio design brief 

## Goal
Sabbir Ahmed's personal portfolio, to demonstrate his skills and projects. MERN stack with an admin panel.

## Scope
- Public: home, projects, project case study, blog, about, contact
- Admin (single user): login, CRUD for projects and blog posts, draft/publish, contact messages (proposed)

## Research (2026-11-30)
Sabbir reviewed 22 portfolios; notes and a take/adapt/leave verdict per site are in `D:\dev\PortfolioResearches.xlsx`. The sites he liked most share our base: warm paper, dark ink, one hot accent, often Instrument Serif. What they add is four layers we lacked:
1. Oversized display type with tension: heavy against light, upright against italic, solid against outline.
2. An editorial metadata layer: mono labels (`01 About`, `// SECTION`, `FIG. 01`, `INDEX 01/07`), live local time, status strips.
3. Numbered, ruled structure: hairline rules, outline numerals, big serif years.
4. A few deliberate motion moments, not motion everywhere.

## Direction (confirmed)
Warm editorial: paper and ink, one deep accent, very large type, a mono metadata layer. **Light and dark themes**.

### Signature elements (decided 2026-11-30)
- **Intro counter**: a short 000→100 count over the already-rendered page, under 1 s. Skipped on repeat visits (session) and with reduced motion, and never hides content from crawlers or screen readers.
- **Hero**: the name revealed letter by letter, "Sabbir" upright and "Ahmed" in italic. Above it, a mono metadata strip (role, Dhaka local time, availability) and a rotating circular "available for work" badge.
- **Projects as folders**: each project is a folder; on hover or focus its resources (cover, screenshots, case-study link) fan out. Keyboard-operable; a fixed half-open state on touch.
- **Horizontal scroll section**: "Selected work" is pinned, and vertical scrolling moves the projects left to right (native scroll drives it; no smooth-scroll library hijacking the wheel). On mobile and with reduced motion it is a normal vertical list.
- **One paper-to-ink section shift** while scrolling (light theme), and the mirror image in dark.
- **Scroll-drawn lines**: hairline rules, dividers and the experience timeline draw in the accent as they enter the view.
- **Later, smaller**: a Ctrl+K command palette, a GitHub contribution graph (fetched at build time, SVG), at most one ASCII surprise (e.g. the 404 page).
- **GitHub graph as an isometric city** (decided 2026-12-09): one block per day on the About page, taller for busier days, built up week by week on first view, hover/tap/arrow keys name a day. Isometric drawing in plain SVG is allowed; WebGL and 3D libraries stay out.
- **Home hero options** (decided 2026-12-11): the admin's Settings choose what stands beside the name: nothing, a halftone portrait in ink dots, an isometric drawing of the business (warehouse, counter, approvals desk, lit in step with the rotating word; its stations steer the word on hover, click or the key's buttons, a parcel travels the route in step, and the layers shift a few pixels with the mouse), or both; plus a wider name and a proof card with one sourced figure.
- **Mouse lens over the portrait** (approved 2026-12-11 as the first exception to "transform/opacity only"): the portrait's dots are redrawn on a canvas; those near the pointer swell, stopping where they touch so the face stays readable, and a small zoom lens (a thin accent ring with four ticks) magnifies the dots right under the pointer. It starts over the figure, not the paper around it. The system cursor stays (no cursor replacement). Only with a mouse or pen and motion allowed; it redraws only while the swell moves and never off screen, and the static portrait is what touch screens, reduced motion and no-JS visitors see.
- **Ink filings behind the hero** (approved 2026-12-16, our own take on Google Antigravity's cursor field; the second exception to "transform/opacity only"): a fixed grid of faint ink dots, like dotted paper, from the rule under the navigation to the edge of Selected work. Around the pointer the dots stretch into hairlines pointing away from it, strongest in a ring a little way out (quiet right under the pointer), and the strongest on open paper turn clay; it follows with a short lag and settles back to dots. Grid-bound, ink-on-paper and one accent: not floating particles. Small text, links and buttons keep clear paper, display type gets only faint dots, and it cuts around the portrait's own outline (the lens owns the figure). Plain 2D canvas behind the page (no WebGL), only with a mouse or pen and motion allowed, loaded after the page, drawn only while the pointer moves or the field settles, never off screen. Touch screens, reduced motion and no-JS visitors see plain paper. Also behind the title of Projects, Blog, About and Contact and the home page's closing "Get in touch" (decided 2026-12-16), where it fades in and out at its top and bottom instead of ending on a rule; reading pages (case studies, posts), Selected work, the case-file scene, the colophon and the 404 stay plain.

### Left out on purpose
OS or app interface clones (macOS desktop, Windows 98, chat UIs), WebGL/3D (globes, scenes; isometric SVG drawings are fine), starfields and floating particle fields (the grid-bound ink filings in the hero are the one agreed exception), custom cursors that replace the system cursor, sound, chatbots, testimonial carousels, skill bars or icon walls, and multi-second boot loaders.

## Quality bar
Motion supports reading, animates transform/opacity only (agreed exceptions: the mouse lens over the hero portrait and the ink filings behind the hero), and respects reduced motion. WCAG AA in both themes. Fast on mobile (keep the slice-11 Lighthouse figures in the high 90s). The intro counter is the only intro, and it never blocks content. Tie-breaker: if an effect makes a page slower or harder to read, it loses.

## Technical (confirmed)
Stay with MERN and prerender public pages (React Router framework mode, Express + MongoDB API).
New or edited blog posts and case studies appear in prerendered HTML after a rebuild.
Motion: GSAP with `useGSAP`, ScrollTrigger and SplitText.
Theme: follows the system setting, with a toggle that is remembered; an inline script sets it before first paint so prerendered pages don't flash.

## Decided (was open)
- Accent and fonts: pair A, burnt clay `#A63D1F` on `#F6F1E9`, Instrument Serif + Hanken Grotesk. A mono for the metadata layer is added in the design-system slice. The dark theme gets its own lighter clay so it passes AA on ink.
- Rendering: `ssr: false` + prerender; static host forwards `/api` to the Express host
- Content: Markdown; images on Cloudinary; contact saved to MongoDB + emailed via Resend
