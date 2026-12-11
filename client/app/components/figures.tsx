type Props = {
  figures: { value: string; label: string }[];
  /** Where figure i's source is, e.g. "#source-1" or "/projects/x#source-1". */
  sourceHref: (i: number) => string;
  /** Give each row an id ("figure-1"...) so sources can link back. */
  ids?: boolean;
  className?: string;
};

/**
 * Sourced figures as a ruled ledger: the number, what it counts, and a link
 * to where it comes from (every figure on the site has a source).
 */
export function Figures({ figures, sourceHref, ids, className = "" }: Props) {
  return (
    <ol className={className}>
      {figures.map((m, i) => (
        <li
          key={m.label}
          id={ids ? `figure-${i + 1}` : undefined}
          className="grid scroll-mt-8 grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] items-baseline gap-x-6 border-t border-rule py-5 last:border-b sm:grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)]"
        >
          <p className="font-display text-title">{m.value}</p>
          <div>
            <p className="leading-snug">{m.label}</p>
            <a
              href={sourceHref(i)}
              className="mt-2 inline-flex min-h-6 items-center meta text-muted underline hover:text-accent pointer-coarse:min-h-11"
            >
              Source {i + 1}
            </a>
          </div>
        </li>
      ))}
    </ol>
  );
}
