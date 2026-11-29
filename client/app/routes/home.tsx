export function meta() {
  return [
    { title: "Sabbirr Ahmed" },
    {
      name: "description",
      content:
        "Portfolio of Sabbirr Ahmed: case studies, projects and writing.",
    },
  ];
}

// Slice 1 placeholder. The real home page (availability line, resume link,
// featured PlantFlow case study) is slice 3.
export default function Home() {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-16 pb-24 sm:px-8 sm:pt-28">
      <h1 className="font-display text-[clamp(4.5rem,24vw,14rem)] leading-[0.85] tracking-tight">
        <span className="block">Sabbirr</span>{" "}
        <span className="block">Ahmed</span>
      </h1>
    </section>
  );
}
