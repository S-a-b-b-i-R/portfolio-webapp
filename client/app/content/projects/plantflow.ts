import type { ProjectMeta } from "../types";

const dir = "/projects/plantflow";
const clip = (name: string) => ({
  src: `${dir}/${name}.mp4`,
  poster: `${dir}/${name}-poster.webp`,
  width: 960,
  height: 570,
});

// Figures counted in the private PlantFlow repository on 29 Nov 2026
// (fact sheet produced from the repo; method noted in each source).
// Body: ./plantflow.md
export const plantflow: ProjectMeta = {
  slug: "plantflow",
  title: "PlantFlow",
  summary:
    "Operations software for ready-mix concrete companies, from the first quote to the invoice.",
  role: "Sole developer: product, architecture, API, web app, deployment",
  period: "November 2026, three weeks",
  status: "Early sales. Source code private, access on request",
  stack: [
    ".NET 10",
    "ASP.NET Core",
    "React 19",
    "SQL Server 2022",
    "EF Core",
    "TypeScript",
    "Tailwind CSS 4",
    "TanStack Query",
    "Firebase Auth",
    "xUnit + Testcontainers",
    "GitHub Actions",
  ],
  links: [
    {
      label: "Showcase on GitHub",
      href: "https://github.com/S-a-b-b-i-R/PlantFlow-Showcase",
    },
  ],
  featured: true,
  thumbnail: {
    src: `${dir}/batching-card-944.webp`,
    srcSet: `${dir}/batching-card-480.webp 480w, ${dir}/batching-card-944.webp 944w`,
    alt: "PlantFlow's batching console: the next pour to make, with each load's steps and times",
    width: 944,
    height: 570,
  },
  cover: {
    src: `${dir}/hero.svg`,
    alt: "An order moves from order to approval, plan, batching, delivery and invoice",
    width: 1200,
    height: 180,
  },
  metrics: [
    {
      value: "548",
      label: "automated backend tests",
      source:
        "Test methods ([Fact] and [Theory]) counted in the private repository, 29 Nov 2026.",
    },
    {
      value: "336",
      label: "API endpoints",
      source: "HTTP action attributes counted in the API project, 29 Nov 2026.",
    },
    {
      value: "61",
      label:
        "kinds of company data, each kept private to its company by one shared rule",
      source:
        "Entity types implementing the tenant-owned interface, counted 29 Nov 2026.",
    },
    {
      value: "3 weeks",
      label: "from first commit to the current build, solo",
      source:
        "Git history: first commit 9 Nov 2026, latest 29 Nov 2026, 202 non-merge commits, all by the author.",
    },
  ],
  // Alt text and captions live in the Markdown; this adds size and posters.
  media: [
    clip("order-flow"),
    clip("planning"),
    clip("batching"),
    clip("live-board"),
    { src: `${dir}/load-cycle.svg`, width: 1200, height: 410 },
    { src: `${dir}/guards.svg`, width: 1200, height: 400 },
  ],
};
