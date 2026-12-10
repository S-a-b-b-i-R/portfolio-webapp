// Measures every public page with Lighthouse, on mobile and desktop, and
// publishes the evidence: full HTML reports in public/lighthouse/<date>/
// (served by the site, linked from the colophon page) and a summary in
// app/content/lighthouse.json (read at build time).
//
//   npm run lighthouse                                 # the live site
//   LH_BASE=http://localhost:4173 npm run lighthouse   # a local build
//
// Pages come from the live sitemap, so new projects and posts are measured
// too. Each page and device runs LH_RUNS times (default 3) and the median
// run by performance score is published, as Lighthouse recommends: a single
// run can be thrown off by one slow network response. Only the latest dated
// folder is kept. Needs Google Chrome. Never run in the Vercel build.
import { execSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { LighthouseSummary } from "../app/content/types";

const LIGHTHOUSE = "lighthouse@13.7.0";
const SITE = "https://sabbir-ahmed-dev.vercel.app";
const base = (process.env.LH_BASE ?? SITE).replace(/\/+$/, "");
const RUNS = Math.max(1, Number(process.env.LH_RUNS ?? 3));
const root = join(import.meta.dirname, "..");
const outRoot = join(root, "public", "lighthouse");
const date = new Date().toISOString().slice(0, 10);
const outDir = join(outRoot, date);
const tmp = mkdtempSync(join(tmpdir(), "lighthouse-"));

type Form = "mobile" | "desktop";
type Category = "performance" | "accessibility" | "best-practices" | "seo";
type Report = {
  lighthouseVersion: string;
  categories: Record<Category, { score: number | null }>;
  runtimeError?: { message: string };
};

async function pagePaths() {
  const res = await fetch(`${SITE}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap: ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]!).pathname,
  );
}

const fileName = (form: Form, path: string) =>
  `${form}${path === "/" ? "-home" : path.replaceAll("/", "-")}`;

// One quoted command string: Windows runs npx through a shell either way.
const quote = (s: string) => `"${s.replace(/"/g, "")}"`;

/** One Lighthouse run; returns its scores and the HTML report's path. */
function runOnce(url: string, form: Form, out: string) {
  const args = [
    "-y",
    LIGHTHOUSE,
    url,
    ...(form === "desktop" ? ["--preset=desktop"] : []),
    "--quiet",
    "--chrome-flags=--headless=new",
    // Screenshots make each report ~150 KB larger and prove nothing here.
    "--skip-audits=full-page-screenshot,screenshot-thumbnails,final-screenshot",
    "--output=json",
    "--output=html",
    `--output-path=${out}`,
  ];
  execSync(`npx ${args.map(quote).join(" ")}`, { stdio: "ignore" });
  const report = JSON.parse(
    readFileSync(`${out}.report.json`, "utf8"),
  ) as Report;
  if (report.runtimeError) {
    throw new Error(`${url} (${form}): ${report.runtimeError.message}`);
  }
  const score = (c: Category) => {
    const s = report.categories[c].score;
    if (s == null) throw new Error(`${url} (${form}): no ${c} score`);
    return Math.round(s * 100);
  };
  return {
    version: report.lighthouseVersion,
    html: `${out}.report.html`,
    scores: {
      performance: score("performance"),
      accessibility: score("accessibility"),
      bestPractices: score("best-practices"),
      seo: score("seo"),
    },
  };
}

/** RUNS runs; publishes and returns the median one by performance. */
function measure(url: string, form: Form, name: string) {
  const runs = Array.from({ length: RUNS }, (_, i) =>
    runOnce(url, form, join(tmp, `${name}-${i}`)),
  ).sort((a, b) => a.scores.performance - b.scores.performance);
  const median = runs[Math.floor(runs.length / 2)]!;
  writeFileSync(join(outDir, `${name}.html`), readFileSync(median.html));
  return { ...median, all: runs.map((r) => r.scores.performance) };
}

const paths = await pagePaths();
// Replace older runs: the page links only the latest.
rmSync(outRoot, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const summary: LighthouseSummary = {
  measuredAt: new Date().toISOString(),
  version: "",
  runsPerPage: RUNS,
  base,
  runs: [],
};
for (const form of ["mobile", "desktop"] as const) {
  for (const path of paths) {
    const name = fileName(form, path);
    const { version, scores, all } = measure(`${base}${path}`, form, name);
    summary.version = version;
    summary.runs.push({
      path,
      form,
      scores,
      report: `/lighthouse/${date}/${name}.html`,
    });
    console.log(
      `${form.padEnd(8)}${path.padEnd(32)}${Object.values(scores).join(" ")}   (perf runs: ${all.join(", ")})`,
    );
  }
}

writeFileSync(
  join(root, "app", "content", "lighthouse.json"),
  `${JSON.stringify(summary, null, 2)}\n`,
);
rmSync(tmp, { recursive: true, force: true });
console.log(
  `\n${summary.runs.length} reports in public/lighthouse/${date}/ (${readdirSync(outDir).length} files), median of ${RUNS} runs each`,
);
