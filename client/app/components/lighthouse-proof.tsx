import { formatShortDate } from "~/lib/dates";
import { CATEGORIES, type Proof } from "~/lib/proof";

// The Lighthouse figures on the colophon page. Every figure is a link to the
// full report it was read from (published under /lighthouse/<date>/), so the
// claim can be checked. The headline is the weakest page per category on a
// mobile profile, not the best one.

/** "/" reads as nothing; call it what it is. */
const pageName = (path: string) => (path === "/" ? "home" : path);

export function LighthouseProof({ proof }: { proof: Proof }) {
  const date = formatShortDate(proof.measuredAt);

  return (
    <div>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-4">
        {proof.lowest.map((c) => (
          // Label under the figure; dt stays first for assistive tech.
          <div key={c.label} className="flex flex-col-reverse gap-2">
            <dt className="meta text-muted">
              {c.label}
              <span className="block normal-case">
                {c.tie
                  ? `all ${proof.pages} pages`
                  : `lowest: ${pageName(c.path)}`}
              </span>
            </dt>
            <dd className="font-display text-display leading-none">
              <a
                href={c.report}
                className="inline-block min-w-11 underline decoration-rule decoration-1 underline-offset-8 hover:text-accent hover:decoration-current"
                aria-label={`${c.label} ${c.score}, ${c.tie ? `on all ${proof.pages} pages` : `lowest on ${pageName(c.path)}`}: open the Lighthouse report`}
              >
                {c.score}
              </a>
            </dd>
          </div>
        ))}
      </dl>

      <p className="mt-10 meta text-muted">
        Lighthouse {proof.version} · mobile · {proof.pages} pages · median of{" "}
        {proof.runsPerPage} runs ·{" "}
        <time dateTime={proof.measuredAt}>{date}</time>
      </p>

      <details className="group mt-8 border-t border-rule">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-3 marker:hidden">
          <span>Every page, mobile and desktop</span>
          <span
            aria-hidden="true"
            className="meta text-muted transition-transform group-open:rotate-45 motion-reduce:transition-none"
          >
            +
          </span>
        </summary>
        <div
          role="region"
          aria-label="Lighthouse scores per page, scrolls sideways"
          tabIndex={0}
          className="overflow-x-auto pb-4"
        >
          <table className="w-full min-w-lg text-left">
            <caption className="sr-only">
              Lighthouse scores per page and device, measured {date}. Each page
              links to its full report.
            </caption>
            <thead className="meta text-muted">
              <tr className="border-b border-rule">
                <th scope="col" className="py-2 pr-4 font-normal">
                  Page
                </th>
                <th scope="col" className="py-2 pr-4 font-normal">
                  Device
                </th>
                {CATEGORIES.map(({ key, short }) => (
                  <th
                    key={key}
                    scope="col"
                    className="py-2 pl-4 text-right font-normal"
                  >
                    {short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-sm tabular-nums">
              {proof.runs.map((r) => (
                <tr key={r.report} className="border-b border-rule">
                  <th scope="row" className="py-2 pr-4 font-normal">
                    <a
                      href={r.report}
                      className="inline-flex min-h-6 min-w-11 items-center underline hover:text-accent pointer-coarse:min-h-11"
                    >
                      {pageName(r.path)}
                    </a>
                  </th>
                  <td className="py-2 pr-4 text-muted capitalize">{r.form}</td>
                  {CATEGORIES.map(({ key }) => (
                    <td key={key} className="py-2 pl-4 text-right">
                      {r.scores[key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
