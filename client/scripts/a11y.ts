// Accessibility audit of the public site, in both themes. Exits 1 on any
// problem, so it can gate a change.
//
//   npm run a11y                                  # the live site
//   A11Y_BASE=http://localhost:4173 npm run a11y  # a local build (vite preview)
//
// Pages come from the site's sitemap, plus the 404, admin login and the open
// command palette. Four checks:
//   1. axe-core (WCAG 2.0-2.2 A/AA + best practices): light and dark, desktop
//      Chromium, phone Chromium and phone WebKit.
//   2. Keyboard: Tab through every page (light/dark, desktop/phone); every
//      stop needs a visible focus indicator and must be in view, uncovered.
//   3. Layout at 320px (WCAG's 400% zoom), with and without reduced motion:
//      no sideways scrolling, no text left invisible, one h1, no skipped
//      heading levels.
//   4. Text spacing (WCAG 1.4.12) at 320px: no sideways scrolling, no
//      clipped text that assistive tech can reach.
// Needs Playwright's Chromium and WebKit: `npx playwright install chromium
// webkit` (matching the playwright-core version in package.json).
import { createRequire } from "node:module";

import { chromium, webkit, type Browser, type Page } from "playwright-core";

const SITE = "https://sabbir-ahmed-dev.vercel.app";
const base = (process.env.A11Y_BASE ?? SITE).replace(/\/+$/, "");
// vite preview serves /about as the file about.data; /about/ is the page.
const local = /localhost|127\.0\.0\.1/.test(base);
const url = (path: string) =>
  base + path + (local && path !== "/" && !path.includes(".") ? "/" : "");

const axeSource = createRequire(import.meta.url)("axe-core").source as string;
const THEMES = ["light", "dark"] as const;
type Theme = (typeof THEMES)[number];
const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = {
  viewport: { width: 393, height: 852 },
  hasTouch: true,
  deviceScaleFactor: 2,
};
// WCAG 1.4.12's test values.
const TEXT_SPACING =
  "*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}";

const problems: string[] = [];
const report = (where: string, what: string) =>
  problems.push(`${where.padEnd(44)} ${what}`);

async function pagePaths() {
  const res = await fetch(`${base}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap: ${res.status}`);
  const xml = await res.text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]!).pathname,
  );
  return [...paths, "/no-such-page", "/admin/login"];
}

async function newPage(
  browser: Browser,
  theme: Theme,
  options: object,
  reducedMotion: "reduce" | "no-preference" = "no-preference",
) {
  const context = await browser.newContext({ ...options, reducedMotion });
  // Pick the theme and skip the home intro, as a returning visitor would.
  await context.addInitScript((t) => {
    localStorage.setItem("theme", t);
    sessionStorage.setItem("intro-seen", "1");
  }, theme);
  return context.newPage();
}

/** Load a page and scroll through it, so scroll-driven content settles. */
async function visit(page: Page, path: string) {
  await page.goto(url(path), { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(800);
  // Timed motion (e.g. the hero's rotating word) marks itself with
  // data-rotating while it runs; check the settled page, not a mid-fade.
  await page
    .waitForFunction(() => !document.querySelector("[data-rotating]"), null, {
      timeout: 10_000,
    })
    .catch(() => report(path, "motion still running after 10 s"));
}

async function axe(page: Page, where: string) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => {
    // @ts-expect-error: injected above
    const result = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: [
          "wcag2a",
          "wcag2aa",
          "wcag21a",
          "wcag21aa",
          "wcag22aa",
          "best-practice",
        ],
      },
    });
    // Faded decorative text (the footer wordmark, data-decorative and
    // aria-hidden) is exempt from contrast (WCAG 1.4.3 "pure decoration");
    // every other rule still applies to it.
    const decorative = (target: string[]) =>
      target.length === 1 &&
      document.querySelector(target[0]!)?.closest("[data-decorative]");
    return (
      result.violations as {
        id: string;
        impact: string;
        nodes: { target: string[] }[];
      }[]
    )
      .map((v) => ({
        ...v,
        nodes:
          v.id === "color-contrast"
            ? v.nodes.filter((n) => !decorative(n.target))
            : v.nodes,
      }))
      .filter((v) => v.nodes.length > 0)
      .map((v) => ({
        id: v.id,
        impact: v.impact,
        targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
      }));
  });
  for (const v of violations)
    report(where, `axe ${v.id} (${v.impact}): ${v.targets.join(", ")}`);
}

async function keyboard(page: Page, where: string) {
  const seen = new Set<string>();
  for (let i = 0; i < 150; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(120);
    const stop = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const name = (el.getAttribute("aria-label") ?? el.textContent ?? "")
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 40);
      const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
      const y = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
      const top = document.elementFromPoint(x, y);
      return {
        key: `${el.tagName}|${name}|${Math.round(r.top + scrollY)}|${Math.round(r.left)}`,
        label: `${el.tagName.toLowerCase()} "${name}"`,
        ring:
          (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) ||
          cs.boxShadow !== "none",
        inView:
          r.width > 0 &&
          r.bottom > 0 &&
          r.right > 0 &&
          r.top < innerHeight &&
          r.left < innerWidth,
        covered: !!top && !el.contains(top) && !top.contains(el),
      };
    });
    // Back at a stop already seen: the walk has looped.
    if (!stop || seen.has(stop.key)) return;
    seen.add(stop.key);
    if (!stop.ring) report(where, `no visible focus: ${stop.label}`);
    if (!stop.inView) report(where, `focus off-screen: ${stop.label}`);
    else if (stop.covered) report(where, `focus covered: ${stop.label}`);
  }
}

async function layout(page: Page, where: string) {
  const r = await page.evaluate(() => {
    const opacity = (el: Element | null) => {
      let o = 1;
      for (let n = el; n; n = n.parentElement)
        o *= parseFloat(getComputedStyle(n).opacity);
      return o;
    };
    const invisible = [
      ...document.querySelectorAll("h1,h2,h3,h4,p,li,a,dd,dt,figcaption"),
    ]
      .filter(
        (e) =>
          e.textContent!.trim() &&
          !e.closest(
            "[aria-hidden=true],.sr-only,dialog,details:not([open])",
          ) &&
          opacity(e) < 0.1,
      )
      .map((e) => `${e.tagName} "${e.textContent!.trim().slice(0, 30)}"`);
    const levels = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(
      (h) => Number(h.tagName[1]),
    );
    return {
      sideways: document.documentElement.scrollWidth > innerWidth,
      invisible,
      h1: levels.filter((l) => l === 1).length,
      skips: levels.filter((l, i) => i > 0 && l > levels[i - 1]! + 1).length,
    };
  });
  if (r.sideways) report(where, "scrolls sideways at 320px");
  for (const e of r.invisible) report(where, `text left invisible: ${e}`);
  if (r.h1 !== 1) report(where, `${r.h1} h1 elements`);
  if (r.skips) report(where, `${r.skips} skipped heading level(s)`);
}

async function textSpacing(page: Page, where: string) {
  await page.addStyleTag({ content: TEXT_SPACING });
  await page.waitForTimeout(200);
  const r = await page.evaluate(() => {
    // Text a screen reader can reach (decorative, aria-hidden text may clip).
    const reachable = (el: Element): string =>
      [...el.childNodes]
        .map((n) =>
          n.nodeType === Node.TEXT_NODE
            ? n.textContent
            : n instanceof Element && n.getAttribute("aria-hidden") !== "true"
              ? reachable(n)
              : "",
        )
        .join("")
        .trim();
    const clipped = [
      ...document.querySelectorAll("a,button,p,h1,h2,h3,li,dd,label"),
    ]
      .filter((e) => {
        const cs = getComputedStyle(e);
        return (
          (cs.overflowX === "hidden" || cs.overflowY === "hidden") &&
          cs.textOverflow !== "ellipsis" &&
          (e.scrollWidth > e.clientWidth + 1 ||
            e.scrollHeight > e.clientHeight + 1) &&
          !e.closest(".sr-only") &&
          reachable(e)
        );
      })
      .map((e) => `${e.tagName} "${reachable(e).slice(0, 30)}"`);
    return {
      sideways: document.documentElement.scrollWidth > innerWidth,
      clipped,
    };
  });
  if (r.sideways) report(where, "text spacing: scrolls sideways at 320px");
  for (const e of r.clipped) report(where, `text spacing: clipped ${e}`);
}

async function main() {
  const paths = await pagePaths();
  console.log(`Auditing ${paths.length} pages on ${base}\n`);
  const chrome = await chromium.launch();
  const safari = await webkit.launch();
  try {
    // 1. axe, plus the open command palette.
    const variants = [
      ["desktop", chrome, DESKTOP],
      ["phone", chrome, { ...PHONE, isMobile: true }],
      ["phone-webkit", safari, PHONE],
    ] as const;
    for (const theme of THEMES)
      for (const [device, browser, options] of variants) {
        const page = await newPage(browser, theme, options);
        for (const path of paths) {
          await visit(page, path);
          await axe(page, `${path} ${theme} ${device}`);
        }
        await visit(page, "/about");
        await page.getByRole("button", { name: "Search and commands" }).click();
        await page.waitForTimeout(900);
        await axe(page, `palette ${theme} ${device}`);
        await page.context().close();
        process.stdout.write(`axe ${theme} ${device} done\n`);
      }

    // 2. Keyboard.
    for (const theme of THEMES)
      for (const [device, options] of [
        ["desktop", DESKTOP],
        ["phone", PHONE],
      ] as const) {
        const page = await newPage(chrome, theme, options);
        for (const path of paths) {
          await page.goto(url(path), { waitUntil: "networkidle" });
          await page.waitForTimeout(600);
          await keyboard(page, `${path} ${theme} ${device} keyboard`);
        }
        await page.context().close();
        process.stdout.write(`keyboard ${theme} ${device} done\n`);
      }

    // 3 + 4. Layout at 320px, then text spacing.
    for (const motion of ["reduce", "no-preference"] as const)
      for (const theme of THEMES) {
        const page = await newPage(
          chrome,
          theme,
          { viewport: { width: 320, height: 640 } },
          motion,
        );
        for (const path of paths.filter((p) => !p.startsWith("/admin"))) {
          await visit(page, path);
          await layout(page, `${path} ${theme} 320 ${motion}`);
          await textSpacing(page, `${path} ${theme} 320 ${motion}`);
        }
        await page.context().close();
        process.stdout.write(`layout ${theme} ${motion} done\n`);
      }
  } finally {
    await chrome.close();
    await safari.close();
  }

  const unique = [...new Set(problems)];
  if (unique.length) {
    console.log(`\n${unique.length} problem(s):\n${unique.join("\n")}`);
    process.exit(1);
  }
  console.log("\nNo problems found.");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
