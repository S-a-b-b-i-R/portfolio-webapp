// Copy for the About page. Edit here and redeploy; it isn't in the admin.
// No figures without a source (DESIGN-BRIEF.md): user counts and time saved
// belong in a case study, where each metric carries one.

/** "YYYY-MM". */
type Month = `${number}-${number}`;

export type Role = {
  title: string;
  start: Month;
  /** Omit while current. */
  end?: Month;
  summary: string;
};

export const about = {
  lead: "I build the software a business runs on: stock, sales, approvals and production, end to end.",
  bio: [
    "Since 2021 I've worked on the application team at Bashundhara Group's IT headquarters in Dhaka, building the systems its business units use every day: inventory, point of sale, IT asset management and paperless approvals. I'm the sole developer of the platform that prices, plans, produces and dispatches ready-mix concrete.",
    "Most of that work is ASP.NET MVC on SQL Server: schemas, stored procedures and triggers that keep stock, costing and approvals consistent, and approval chains with as many steps as a process needs. I work directly with the managers who use these systems, turning a process that hurts into a specification and then into a release.",
    "I'm now moving my main stack to React, Node.js and MongoDB, which this site is built with. Claude Code is part of how I work; the architecture and the business logic stay my decisions.",
  ],
  /** Shown after the first paragraph, which describes the employer's platform. */
  ownProject: {
    before: "Separately, I built ",
    label: "PlantFlow",
    href: "/projects/plantflow",
    after:
      ", my own ready-mix product, independent of my employer's systems and code.",
  },
  experience: {
    org: "Bashundhara Group",
    team: "Application Team, IT-HQ",
    place: "Dhaka",
    roles: [
      {
        title: "Software Engineer",
        start: "2022-09",
        summary:
          "Design, build and maintain web and desktop systems across the group's business units, from requirements and SQL design to the UI and rollout. Sole developer of the ready-mix concrete operations platform; built the restaurant chain's management dashboard, fed by point-of-sale terminals that keep working offline.",
      },
      {
        title: "Junior Software Engineer",
        start: "2021-05",
        end: "2022-08",
        summary:
          "Worked on the inventory, point-of-sale and sales systems for web and desktop: responsive UI, QA support, user documentation and training material.",
      },
      {
        title: "IT Intern",
        start: "2021-02",
        end: "2021-04",
        summary:
          "Built point-of-sale screens and helped connect the inventory system to other business applications.",
      },
    ] satisfies Role[],
  },
  education: {
    degree: "B.Eng. Computer Science",
    school: "Jiangnan University, China",
    start: "2017-09" as Month,
    end: "2021-07" as Month,
    honours:
      "President Scholar (2018, 2019), Jiangsu Government Scholarship (2019), Top International Student (2018, 2019), Jiangnan University Scholar (2017–2021).",
  },
  /**
   * Tools by year: the years each was used in real work (owner's account,
   * 2026-12-16). Years only; no levels, no ratings.
   */
  tools: {
    years: [2021, 2022, 2023, 2024, 2025, 2026],
    rows: [
      {
        name: "ASP.NET MVC, C#",
        years: [2021, 2022, 2023, 2024, 2025, 2026],
      },
      {
        name: "SQL Server",
        years: [2021, 2022, 2023, 2024, 2025, 2026],
      },
      {
        name: "ASP.NET Core, EF Core",
        years: [2024, 2025, 2026],
      },
      {
        name: "React, TypeScript",
        years: [2022, 2023, 2024, 2025, 2026],
      },
      {
        name: "Node.js, Express, MongoDB",
        years: [2022, 2023, 2024, 2025, 2026],
      },
    ],
  },
  publications: [
    {
      title:
        "Efficient AoA-Based Rigid Body Localization via Single Base Station for Internet of Things Applications",
      venue: "IEEE Access",
      year: 2019,
      doi: "10.1109/ACCESS.2019.2956067",
    },
    {
      title:
        "An Energy Conservation Tracking System for the Device-free Target in Wireless Sensor Networks",
      venue:
        "IEEE ICKII (International Conference on Knowledge Innovation and Invention)",
      year: 2018,
      doi: "10.1109/ICKII.2018.8569142",
    },
    {
      title:
        "A Passive Tracking System Based on Geometric Constraints in Adaptive Wireless Sensor Networks",
      venue: "Sensors (MDPI)",
      year: 2018,
      doi: "10.3390/s18103276",
    },
  ],
};

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** "2022-09" -> "Sep 2022". No Date parsing, so no time-zone drift. */
export function formatMonth(m: Month) {
  const [y, mo] = m.split("-");
  return `${MONTHS[Number(mo) - 1]} ${y}`;
}
