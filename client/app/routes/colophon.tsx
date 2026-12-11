import type { Route } from "./+types/colophon";
import { LighthouseProof } from "~/components/lighthouse-proof";
import { RuledSection } from "~/components/ruled-section";
import { site } from "~/content/site";
import { getProof } from "~/lib/proof";

// How the site is made and how it measures. Linked from the footer, not the
// header: it's about the site, not about me.

const SOURCE = "https://github.com/S-a-b-b-i-R/portfolio-webapp";

export function meta(_: Route.MetaArgs) {
  const title = `Colophon · ${site.name}`;
  const description =
    "How this site is built and hosted, and its Lighthouse scores, each linked to the full report.";
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
  ];
}

const prose = "max-w-[58ch] text-[1.0625rem] leading-[1.7]";

const stack = [
  {
    term: "Pages",
    detail:
      "React with React Router, prerendered to static HTML at build time and served by Vercel.",
  },
  {
    term: "API",
    detail:
      "Express and MongoDB on Render. Publishing a post or a case study in the admin rebuilds the site.",
  },
  {
    term: "Content",
    detail:
      "Markdown, turned into HTML at build time, so no Markdown parser ships to the browser. Images on Cloudinary.",
  },
  {
    term: "Motion",
    detail:
      "GSAP with ScrollTrigger and SplitText, driven by native scrolling. Off when your system asks for reduced motion.",
  },
  {
    term: "Type",
    detail: "Instrument Serif, Hanken Grotesk and JetBrains Mono, self-hosted.",
  },
];

export default function Colophon() {
  const proof = getProof();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-8 sm:pt-16">
      <h1 className="font-display text-hero">Colophon</h1>
      <p className="mt-12 max-w-2xl text-lead">
        How this site is built, and how it measures up.
      </p>

      <RuledSection id="built-with" n={1} title="Built with">
        <dl className="max-w-[58ch]">
          {stack.map((s) => (
            <div
              key={s.term}
              className="grid gap-x-8 gap-y-1 border-b border-rule py-5 first:pt-0 sm:grid-cols-[7rem_minmax(0,1fr)]"
            >
              <dt className="pt-1 meta text-muted">{s.term}</dt>
              <dd className="leading-[1.7]">{s.detail}</dd>
            </div>
          ))}
        </dl>
        <p className={`mt-8 ${prose}`}>
          The code is{" "}
          <a href={SOURCE} className="underline hover:text-accent">
            on GitHub
          </a>
          .
        </p>
      </RuledSection>

      <RuledSection id="measured" n={2} title="Measured">
        <p className={prose}>
          Every public page is measured with Lighthouse on the live site. Below
          is the lowest score in each category across all of them, on a mobile
          profile, each linked to its full report.
        </p>
        <div className="mt-10">
          <LighthouseProof proof={proof} />
        </div>
      </RuledSection>
    </div>
  );
}
