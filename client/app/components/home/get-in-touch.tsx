import { ContactButton } from "~/components/cta";
import { InkField } from "~/components/ink-field";
import { SectionNumeral } from "~/components/section-numeral";

/**
 * The home page's last section: what I'm open to (the availability sentence
 * from Settings) and the way to the contact page (review F20). The email
 * and profiles are in the footer right below, so they aren't repeated here.
 */
export function GetInTouch({
  n,
  availability,
}: {
  /** Section number, after whichever sections came before. */
  n: number;
  availability?: string;
}) {
  // The home page closes as it opens: on ink filings, soft at the edges.
  return (
    <InkField soft className="-mt-16 pt-16 sm:-mt-20 sm:pt-20">
      <section
        aria-labelledby="contact-heading"
        className="mx-auto max-w-6xl px-4 pb-24 sm:px-8 sm:pb-32"
      >
        <h2 id="contact-heading" className="font-display text-display">
          <SectionNumeral n={n} />
          Get in touch
        </h2>
        {availability && (
          <p className="mt-8 max-w-2xl text-lead">{availability}</p>
        )}
        <p className="mt-10">
          <ContactButton label="Send a message" />
        </p>
      </section>
    </InkField>
  );
}
