/**
 * The outline number ("01") set at the start of a section heading. Hidden
 * from screen readers, so the heading still reads "Experience".
 */
export function SectionNumeral({ n }: { n: number }) {
  return (
    <span aria-hidden="true" className="mr-[0.35em] numeral-outline">
      {String(n).padStart(2, "0")}
    </span>
  );
}
