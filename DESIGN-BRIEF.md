# Portfolio design brief 

## Goal
Sabbirr Ahmed's personal portfolio, to demonstrate his skills and projects. MERN stack with an admin panel.

## Scope
- Public: home, projects, project case study, blog, about, contact
- Admin (single user): login, CRUD for projects and blog posts, draft/publish, contact messages (proposed)

## Taken from the references
- gauravsaxena.site: oversized name, warm off-white, one terracotta accent
- satishjhanwer.dev: availability line, resume link, measurable proof about the site itself
- rossidev.vercel.app: dark theme, huge display type, case-study style project entries
- ferhatolmez: 3D and realtime features (not proposed: effort and load cost)
- yadava5/Portfolio-2.0: not reviewed

## Direction (confirmed)
Warm minimal luxury: off-white, dark ink, one deep accent, large type. Light theme only.

## Quality bar
Motion supports reading; reduced motion respected; WCAG AA; fast on mobile; no blocking intro loader.

## Technical (confirmed)
Stay with MERN and prerender public pages (React Router framework mode, Express + MongoDB API).
New or edited blog posts and case studies appear in prerendered HTML after a rebuild.

## Decided (was open)
- Accent and fonts: pair A, burnt clay `#A63D1F` on `#F6F1E9`, Instrument Serif + Hanken Grotesk
- Rendering: `ssr: false` + prerender; static host forwards `/api` to the Express host
- Content: Markdown; images on Cloudinary; contact saved to MongoDB + emailed via Resend
