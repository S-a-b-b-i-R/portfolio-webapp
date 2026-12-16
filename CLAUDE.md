# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal portfolio (MERN) with a single-user admin panel. Product and design direction: @DESIGN-BRIEF.md

Follow DESIGN-BRIEF.md for product and technical decisions. For design it is the starting point, not the final word: the best design wins. When a better design departs from the brief, propose it with the reason (and screenshots where it helps), and update the brief once the owner agrees. If a request conflicts with the brief, say so before proceeding.

Every UI feature or change uses the UI UX Pro Max skill (`ui-ux-pro-max@ui-ux-pro-max-skill`), with Impeccable (`impeccable@impeccable`) for critique, audit and polish. Check layouts at real laptop browser windows (e.g. 1280×590, 1366×638, 1536×734, after display scaling and browser chrome), not only full screen sizes.

## Layout and commands

Two independent npm packages, no root package.json or workspaces — run commands inside `client/` or `server/`.

- `client/` — React 19 + React Router v8 framework mode with `ssr: false` + `prerender` (static site, no Node server in prod), Vite, Tailwind v4, TypeScript (strict), ESM.
  - `npm run dev` (port 5173), `npm run build` (static output in `build/client`), `npm run typecheck`, `npm run lint`, `npm run format` / `format:check`.
  - Verify client changes with `npm run lint && npm run typecheck`. Prettier sorts Tailwind classes.
  - `npm run lighthouse` (~15 min, needs Chrome): measures every page in the live sitemap, mobile and desktop, median of 3 runs (`LH_RUNS`), publishes the median HTML reports to `public/lighthouse/<date>/` (older dates removed) and writes `app/content/lighthouse.json`, which the footer (lowest mobile score per category, on every page) and the `/colophon` page (each figure linked to its report, plus the per-page table) show. Commit both. `LH_BASE=http://localhost:4173` measures a local build instead. Rerun after changes that could affect the figures; the figures must match the reports.
  - `npm run a11y` (~10 min): accessibility audit of every page in the sitemap plus the 404, admin login and the open command palette, in both themes; exits 1 on any problem. axe-core (WCAG 2.2 AA + best practices; desktop and phone Chromium, phone WebKit), a Tab walk (visible focus, in view, uncovered), 320px layout with and without reduced motion (no sideways scroll, no invisible text, one `h1`, no skipped levels) and WCAG text spacing. `A11Y_BASE=http://localhost:4173` checks a `vite preview` build. Needs Playwright's browsers: `npx playwright install chromium webkit` (same version as `playwright-core`). Run it after UI changes.
  - `py scripts/halftone.py <photo.HEIC>` (Python, `pip install pillow pillow-heif`): makes the hero portrait's two dot masks (`public/portrait/halftone-{light,dark}.webp`) and the mouse lens's dot sizes (`halftone-dots.png`) from an iPhone portrait-mode photo, cut out with the photo's own portrait matte. Run once per photo; commit only those three files, never the photo. The crop and matte clean-up in the script are set for the current photo.
- `server/` — Express 5 + Mongoose, **ESM + TypeScript**, run with `tsx` in dev.
  - `npm run dev` (port 4000, reads `.env`), `npm run build` (→ `dist/`), `npm start`, `npm run typecheck`, `npm run lint`, `npm run format` / `format:check`, `npm run seed`, `npm run set-admin -- <email>` (creates or resets the single admin; prompts for the password, signs out all sessions).
  - Needs `MONGODB_URI` (Atlas) in `server/.env`; see `server/.env.example`. `/api/health` returns 503 until the DB is connected.
  - Relative imports inside `src/` use explicit `.ts` extensions (NodeNext; rewritten to `.js` on build).
  - `scripts/` has its own tsconfig with bundler resolution because `seed.ts` imports client content (extensionless imports). `npm run typecheck` checks both.
- No test framework is set up.
- ESLint: prefix intentionally unused args/vars with `_`.

## Client gotchas

- `Route.*` types come from `./+types/<route>`, generated into `.react-router/` (gitignored). Run `npm run typecheck` (does `react-router typegen`) after adding routes.
- `verbatimModuleSyntax` is on: type-only imports must use `import type`.
- `~/*` aliases `client/app/*`. Routes are registered in `app/routes.ts`.
- Tailwind v4 has no config file; theme tokens live in `app/app.css` under `@theme`.
- Use the theme tokens (`paper`, `ink`, `muted`, `accent`, `rule`, `font-display`, `font-sans`, `font-mono`; type sizes `text-hero`, `text-display`, `text-title`, `text-lead`, `text-meta`), never raw hex. Colour tokens are roles (`paper` = surface, `ink` = text) and switch with `<html data-theme>`, so never write `dark:` colours. `.scheme-inverse` gives a section the other theme's palette.
- Theme: `lib/theme.ts` (`THEME_SCRIPT` inlined in `<head>` before paint, `useTheme()` is null until hydrated, so theme-dependent markup is decided by CSS on `data-theme`, not by React state).
- `meta` utility = the mono metadata layer (small, uppercase, tabular numerals). Use it for data only (dates, times, counts, IDs), never as a label above a heading.
- Motion: import `gsap`, `ScrollTrigger`, `SplitText`, `useGSAP` from `~/lib/motion`, wrap animations in `gsap.matchMedia().add(MOTION_OK, …)`, and keep the rendered page complete without them (`components/motion/draw-rule.tsx` is the pattern).
- Public pages read content from the API at build time via `app/lib/api.server.ts` (`BUILD_API_URL`; defaults to `http://localhost:4000` locally, may be set in `client/.env`). Run the server for `npm run dev`/`build`, or point `BUILD_API_URL` at the deployed API.
- `app/content/projects/` is only the seed source: metadata in `<slug>.ts` (registered in `meta.ts`, which must stay free of Vite-only imports because the server seed imports it), body in `<slug>.md`. `npm run seed` in `server/` inserts missing projects into MongoDB; `-- --force` overwrites existing content (never run it after admin edits you want to keep).
- Ink filings (`components/ink-field.tsx` + `lib/ink-field.ts`): a page-level canvas (portalled to `<body>`, `-z-10`) behind its children. In the home hero it runs from `[data-ink-start]` (the strip under the nav) to the hero's bottom; dots skip small text/links/buttons inside `[data-ink-quiet]`, dim behind display type, skip `[data-ink-off]` boxes and the portrait's outline (from its `.halftone` mask). `soft` fields (page titles via `PAGE_HEAD`, home's Get in touch) fade at top and bottom and treat all their text as quiet. Fine pointer + motion allowed only.
- Home hero options (Settings `hero`, read with `heroOf()`): `visual` is `none`, `portrait`, `drawing` or `both`, plus `lens`, `wideName`, `proofCard`. The portrait (`components/home/hero-portrait.tsx`) is a CSS mask per theme (`.halftone` in `app.css`); the lens (`lib/portrait-lens.ts`) is loaded only for a fine pointer with motion allowed and redraws the dots on a canvas. The drawing (`components/home/business-drawing.tsx`) is lazy-loaded and lit by the `hero-word` event from the rotating word. It can also steer the word: `hoverWord()`/`pinWord()` in `rotating-word.tsx` (a station under the mouse previews, a click/tap or a key button in `drawing-legend.tsx` pins; `hero-steer` event, the cycle pauses while held). A parcel rides the route in step with the word, and with a fine pointer the layers (`data-depth`) shift a few pixels.
- Home intro: `lib/intro.ts` (`INTRO_SCRIPT` in `<head>` marks `<html data-intro>` on the first home visit per session, motion allowed; it releases itself after 2.5 s if the app never hydrates). Selected work (`components/home/selected-work.tsx`) pins and scrolls sideways only at `min-width: 64rem` with motion allowed; otherwise it is a vertical list.
- GitHub contribution graph (About page): `lib/github.server.ts` calls GitHub's GraphQL API at build time with `GITHUB_TOKEN` (no-scope token; Vercel env or `client/.env`) for the login in the Settings GitHub profile, and `components/contribution-graph.tsx` draws it as an isometric SVG city (one `<use>` per day referencing five level blocks in `<defs>`, painted back to front; GSAP build-up; hover/tap/arrow keys drive the readout). Unlike our API it is non-fatal: no token or a GitHub error leaves the graph out with a build warning.
- Site-wide details that change (role, availability, résumé link, email, profiles) are the `Settings` document (`_id: "site"`), edited at `/admin/settings` and read at build time with `getSettings()`; saving a change rebuilds the site. `content/site.ts` keeps only fixed details (name, location). `content/settings.ts` is the seed source (`npm run seed` creates the document if missing). About page copy lives in `content/about.ts`.
- Public routes use `loader` (runs only at build time). Admin routes must use `clientLoader`/`clientAction` only: with `ssr: false`, a `loader` on a non-prerendered route fails the build.
- New public routes must be added to the `prerender` function in `react-router.config.ts` (project and post slugs come from the API) and to the sitemap in `lib/feeds.server.ts`. `/sitemap.xml` and `/rss.xml` are resource routes prerendered to static files; absolute URLs use `site.url`. Every route with a `loader` needs at least one prerendered path, so an empty list prerenders the placeholder slug from `lib/prerender.ts` (`/blog/_empty`), whose loader redirects to the list.

## Architecture decisions

- Production: https://sabbir-ahmed-dev.vercel.app (Vercel project `sabbir-ahmed`).
- Hosting: `build/client` on Vercel (project root `client/`, config in `client/vercel.json`, Node 24), Express on Render (free plan, `render.yaml`, https://portfolio-api-8hxc.onrender.com; sleeps when idle, so build-time fetches retry). Unmatched paths rewrite to `__spa-fallback.html`, except `/assets/*`: a missing asset must 404, never get the fallback HTML. `/assets/*` keeps Vercel's default caching (browsers revalidate): a custom immutable header would also apply to a 404 or fallback and pin it in browsers for a year. The static host forwards `/api/*` to the API (same-origin, so session cookies stay first-party) and serves `__spa-fallback.html` for `/admin/*`. In dev a Vite proxy does the `/api` forwarding.
- Public pages are **prerendered** at build time from `BUILD_API_URL`; the build must fail if the API is unreachable. New/edited posts and case studies appear after a rebuild, which the API triggers via `DEPLOY_HOOK_URL` (`services/deploy.ts`): any save that publishes, unpublishes, edits or deletes a published item calls `requestDeploy()`, which pushes one rebuild `DEPLOY_DEBOUNCE_SECONDS` (default 60) past the last change. The pending rebuild is stored in MongoDB (`DeployState`) and re-armed on startup; failures stay pending and show on the admin projects page with "Rebuild site now". Unset hook = no automatic rebuilds. Never log the hook URL.
- Content is Markdown, rendered to HTML at build time (no Markdown parser in public bundles). Images live on Cloudinary: the API signs (`POST /api/admin/projects/:id/uploads`, `lib/cloudinary.ts`, no SDK), the browser uploads directly into `portfolio/projects/<id>`. Store `publicId`, `alt`, `width`, `height`; images get `f_auto/q_auto` URLs and a `srcSet` (transformations chained with `/`, never commas, because srcset is split on commas). Deleting a project deletes its uploaded files unless another project uses them; replaced or abandoned uploads stay in Cloudinary.
- Contact form (`POST /api/contact`, `services/contact.ts`): saved to MongoDB (`Message`) first, then emailed via Resend's HTTP API (`lib/resend.ts`, no SDK); a failed email must not lose the message, it is stored with `emailStatus: "failed"` and the reason. Free Resend plan, no domain: sends from `onboarding@resend.dev`, only to the Resend account's own address (`CONTACT_TO`). Without `RESEND_API_KEY`/`CONTACT_TO` messages are saved and `emailStatus` is `"skipped"`. A hidden `website` field is a honeypot (accepted, not stored). Limits: 5 per 10 min per IP (checked first), 50 a day overall. Messages store no IP or user agent.
- Case-study metrics require a `source`; no unsourced claims.
- Admin is a single user: hashed password, httpOnly cookie session, CSRF protection, rate-limited login and contact endpoints, auth enforced server-side on every admin route. Drafts and password hashes must never reach public responses.
- Rate-limit client IP (`clientIp()` in `middleware/rate-limit.ts`): `x-real-ip` if present, else `req.ip` with `TRUST_PROXY=0`. Measured 2026-11-30: the Vercel → Render hop count varies and client-sent `X-Forwarded-For` entries pass through, so hop counting is spoofable; Vercel does not forward `x-real-ip` to the Render rewrite and strips client-sent ones. Through Vercel all visitors therefore share one per-IP bucket (5 failures / 15 min). Calls straight to the Render host can fake headers; the global login limit caps that.
- Indexes: `autoIndex` is off (with `bufferCommands` off it fails silently before the connection opens); `ensureIndexes()` in `db.ts` creates every registered model's indexes at startup. Declare indexes in the schema, never by hand.
- Keep Express routes thin; put logic in services. Public responses use explicit field allow-lists (`PUBLIC_*_FIELDS` in the model) and only `state: "published"` documents. `mongoose.set("sanitizeFilter", true)` is on.
- Motion uses GSAP with `useGSAP`, ScrollTrigger and SplitText. Animate transform/opacity only, respect `prefers-reduced-motion`. Native scroll always drives motion: pinned or horizontal sections are scrubbed by ScrollTrigger, and no smooth-scroll library takes over the wheel.
- Env vars go in `.env` (gitignored); document names in a committed `.env.example`.

## Build slices

Small slices, one PR each. Update the status here when a slice merges.

After each slice, also update `D:\dev\PortfolioResearches.xlsx` (outside the repo; the owner's research on 22 portfolio sites): in the "Whats done" column (I), record per site what that slice shipped from it (slice and PR number) and what is still "Not yet". Touch only that column; check the file isn't open in Excel (`~$PortfolioResearches.xlsx`) before writing.

| # | Slice | Status |
|---|---|---|
| 1 | Foundation: layout, theme tokens, fonts, lint/format | Done |
| 2 | PlantFlow case study (Markdown, media, sourced metrics) | Done |
| 3 | Home page: hero, availability, resume, selected work | Done |
| – | Vercel deploy, SPA-fallback fixes, Lighthouse fixes (PR #4) | Done |
| 4 | Express + TS API, Project model, seed (PR #5) | Done |
| 5 | Pages built from the API, `/projects`, Render API, `/api` rewrite (PRs #6, #7) | Done |
| 6 | Admin auth: hashed password, cookie session, CSRF, rate-limited login (PR #9) | Done |
| 7a | Admin projects CRUD, draft/publish (PR #11) | Done |
| 7b | Cloudinary signed uploads in the project editor (PR #12) | Done |
| 8 | Publish triggers the Vercel deploy hook (debounced) (PR #13) | Done |
| D1 | Design system: light/dark tokens + toggle (no flash), type scale, mono metadata layer, GSAP setup and motion utilities (PR #15) | Done |
| D2 | Home redesign: intro counter, hero name reveal + metadata strip + badge, pinned horizontal "Selected work" (the paper-to-ink section), project folders (PR #16) | Done |
| D3 | Projects index and case study redesign: folders, scroll-drawn rules and timeline (PR #17) | Done |
| 9 | Blog: model, admin CRUD, public list and posts, latest posts on home (PRs #19, #20) | Done |
| 10a | Settings model + admin Settings page, About page (PR #21) | Done |
| 10b | Contact form (MongoDB + Resend free tier, no domain), admin Messages inbox (PRs #23, #24) | Done |
| 11 | Proof (sourced Lighthouse figures, GitHub graph), sitemap/RSS, Ctrl+K command palette, a11y audit in both themes (PRs #27–#37) | Done |
| D4a | Numbered structure: numbered nav, outline section numerals, project IDs (P/01), footer wordmark (PR #39) | Done |
| D4b | Hero options in admin Settings: halftone portrait with mouse lens, isometric business drawing, both, wide name, proof card (PRs #43–#49) | Done |
| D4c | Case-file scroll scene for PlantFlow on home (pinned, sourced figures count up) (PR #40) | Done |
| D4d | Craft: page transitions, magnetic buttons, terminal toast in the palette, rotating role word (PR #41) | Done |
| R1 | Research items: About "Now" tiles, tools-by-year matrix, hero wave divider (PRs #72, #73) | Done |


## Design rules (from the brief)

Warm editorial: paper and ink in light and dark themes, exactly one deep accent per theme, very large display type, a mono metadata layer, numbered and ruled structure. WCAG AA in both themes, fast on mobile. The only intro is a short counter (under 1 s, over rendered content, skipped on repeat visits and reduced motion). No 3D/WebGL (isometric SVG is fine), OS or app clones, custom cursors, sound, unsourced claims or skill bars. Signature elements and the left-out list are in DESIGN-BRIEF.md. Pair A: accent `#A63D1F` (burnt clay) on paper `#F6F1E9`, Instrument Serif (display) + Hanken Grotesk (body), self-hosted via Fontsource.

## Git

Conventional Commits (`feat:`, `fix:`, `chore:` …) on feature branches off `main`.
Commits and PRs carry only the owner's identity (`S-a-b-b-i-R`): no `Co-Authored-By` trailers or AI attribution lines.
