type Row = { name: string; years: number[] };

/**
 * Tools by year: one row per tool, one column per year, a filled square for
 * each year it was used in real work. Evidence rather than skill
 * bars (DESIGN-BRIEF.md). A real table, so screen readers get "Used" or
 * "Not used" for every cell with its row and column.
 */
export function ToolsMatrix({ years, rows }: { years: number[]; rows: Row[] }) {
  return (
    <table className="w-full max-w-2xl border-collapse text-left">
      <caption className="sr-only">Tools used in work, by year</caption>
      <thead>
        <tr className="border-b border-rule">
          <th scope="col" className="py-3 pr-4 text-sm font-normal text-muted">
            Tool
          </th>
          {years.map((y) => (
            <th
              key={y}
              scope="col"
              className="w-7 py-3 text-center meta font-normal text-muted sm:w-14"
            >
              {/* "21" on phones, "2021" from sm up. */}
              <span className="sm:hidden" aria-hidden="true">
                {String(y).slice(2)}
              </span>
              <span className="sr-only sm:not-sr-only">{y}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name} className="border-b border-rule">
            <th scope="row" className="py-4 pr-4 align-top font-normal">
              {r.name}
            </th>
            {years.map((y) => {
              const used = r.years.includes(y);
              return (
                <td key={y} className="py-4 text-center align-top">
                  <span
                    aria-hidden="true"
                    className={`mx-auto block ${used ? "mt-1.5 size-3 bg-accent" : "mt-2.5 size-1 rounded-full bg-rule"}`}
                  />
                  <span className="sr-only">{used ? "Used" : "Not used"}</span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
