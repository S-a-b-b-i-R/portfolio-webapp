import { existsSync, readFileSync } from "node:fs";
import { join, normalize } from "node:path";

import { Marked, type Tokens } from "marked";

import type { Media } from "~/content/types";

// Runs only in build-time loaders (`.server` keeps it out of client bundles).
// Content is authored by the site owner, so raw HTML is trusted.

const escape = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

/** A numbered "## " section of a case study, for its section index. */
export type Section = { id: string; n: string; title: string };

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;|&#\d+;/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Builds run in client/, so the site's own files are in ./public.
const PUBLIC = join(process.cwd(), "public");

/** A diagram from the site's own files, as markup to inline; else undefined. */
function readDiagram(href: string) {
  if (!href.startsWith("/") || !href.endsWith(".svg")) return undefined;
  const file = normalize(join(PUBLIC, href));
  if (!file.startsWith(PUBLIC) || !existsSync(file)) return undefined;
  // The figure carries the name (the Markdown alt text), so the drawing
  // itself is hidden from assistive tech, and its title isn't a tooltip.
  return readFileSync(file, "utf8")
    .replace(/<\?xml[^>]*>\s*/, "")
    .replace(/<title>[\s\S]*?<\/title>\s*/, "")
    .replace(/<svg\b[^>]*>/, (tag) =>
      tag
        .replace(/\s(?:role|aria-label)="[^"]*"/g, "")
        .replace("<svg", '<svg aria-hidden="true" focusable="false"'),
    );
}

/** Rendered inline HTML as text (React escapes it again when shown). */
const plainText = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

export function renderMarkdown(
  body: string,
  media: Media[] = [],
  /**
   * Case studies: "## " sections start with an outline numeral (01, 02…)
   * and get an id; each is added to `sections` when given.
   */
  {
    numberSections = false,
    sections,
  }: { numberSections?: boolean; sections?: Section[] } = {},
) {
  const bySrc = new Map(media.map((m) => [m.src, m]));
  let figure = 0;
  let section = 0;

  const marked = new Marked({
    renderer: {
      // An image alone in a paragraph becomes a <figure>; don't wrap it in <p>.
      paragraph(token: Tokens.Paragraph) {
        const inner = this.parser.parseInline(token.tokens);
        const lone =
          token.tokens.length === 1 && token.tokens[0].type === "image";
        return lone ? `${inner}\n` : `<p>${inner}</p>\n`;
      },
      // A real element, hidden from screen readers (the heading still reads
      // "Problem"); h2::before is taken by the reading line's dot.
      heading(token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        if (!(numberSections && token.depth === 2)) {
          return `<h${token.depth}>${inner}</h${token.depth}>\n`;
        }
        const n = String(++section).padStart(2, "0");
        const id = `section-${slug(token.text) || n}`;
        sections?.push({ id, n, title: plainText(inner) });
        return `<h2 id="${id}"><span aria-hidden="true" class="numeral-outline mr-[0.35em]">${n}</span>${inner}</h2>\n`;
      },
      // Code blocks scroll sideways on narrow screens, so they take keyboard
      // focus (a scrollable region must be reachable without a mouse).
      code({ text, lang }: Tokens.Code) {
        const language = lang?.match(/^[\w-]+/)?.[0];
        const cls = language ? ` class="language-${language}"` : "";
        return `<pre tabindex="0"><code${cls}>${escape(text)}</code></pre>\n`;
      },
      image({ href, title, text }: Tokens.Image) {
        const m = bySrc.get(href);
        const size = m ? ` width="${m.width}" height="${m.height}"` : "";
        // Figures are at most 60rem wide; on phones they scroll at 55rem.
        const srcset = m?.srcSet
          ? ` srcset="${escape(m.srcSet)}" sizes="(min-width: 64rem) 60rem, 55rem"`
          : "";
        const alt = escape(text || m?.alt || "");
        const id = `fig-${++figure}`;
        const caption = title
          ? `<figcaption id="${id}">${escape(title)}</figcaption>`
          : "";

        if (href.endsWith(".mp4")) {
          const poster = m?.poster ? ` poster="${escape(m.poster)}"` : "";
          // Native controls until the page's script swaps in the demo
          // player (components/demo-video.tsx), so it works without JS.
          return `<figure><div class="demo relative"><video data-demo controls muted loop playsinline preload="none" aria-label="${alt}"${poster}${size}><source src="${escape(href)}" type="video/mp4"></video></div>${caption}</figure>`;
        }
        // The site's own SVG diagrams are inlined, so app.css can paint
        // them in the theme's colours (review F7). A "<name>-narrow.svg"
        // beside one is a tall version for narrow figures (review F22); a
        // container query shows the one that fits.
        const wide = readDiagram(href);
        if (wide) {
          const narrow = readDiagram(href.replace(/\.svg$/, "-narrow.svg"));
          return `<figure class="diagram"><div role="img" aria-label="${alt || "Diagram"}"><div class="diagram-wide">${wide}</div>${narrow ? `<div class="diagram-narrow">${narrow}</div>` : ""}</div>${caption}</figure>`;
        }
        // Wide diagrams scroll sideways on small screens instead of shrinking
        // their labels to an unreadable size. Each region is named by its own
        // caption (or alt text), so the regions can be told apart.
        const name = title
          ? `aria-labelledby="${id}"`
          : `aria-label="${alt || "Diagram"}"`;
        return `<figure><div class="figure-scroll" tabindex="0" role="region" ${name}><img src="${escape(href)}"${srcset} alt="${alt}"${size} loading="lazy" decoding="async"></div>${caption}</figure>`;
      },
    },
  });

  return marked.parse(body, { async: false });
}
