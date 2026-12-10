import { DrawRule } from "~/components/motion/draw-rule";

/**
 * A ruled section (About, Colophon): the heading above, the content indented
 * under it from lg up. Headings sit above rather than beside the content so
 * long ones ("Publications") never run into it.
 */
export function RuledSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-20 sm:mt-28">
      <DrawRule />
      <h2 id={id} className="pt-8 font-display text-display">
        {title}
      </h2>
      <div className="mt-8 sm:mt-10 lg:pl-48">{children}</div>
    </section>
  );
}
