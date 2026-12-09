// GitHub contribution calendar, fetched at build time for the About page.
// Unlike our own API, this is decoration: if GitHub is down or GITHUB_TOKEN
// is missing, the build goes on and the page leaves the graph out.

// Kept compact: it is prerendered into the page and again into its
// hydration data, so flat per-day lists instead of an object per day.
export type Contributions = {
  login: string;
  total: number;
  /** First day shown, YYYY-MM-DD. */
  start: string;
  /** One digit (0–4) per day from `start`, GitHub's quartile level. */
  levels: string;
  /** Contributions per day from `start`, for the hover labels. */
  counts: number[];
};

const LEVELS: Record<string, string> = {
  NONE: "0",
  FIRST_QUARTILE: "1",
  SECOND_QUARTILE: "2",
  THIRD_QUARTILE: "3",
  FOURTH_QUARTILE: "4",
};

const QUERY = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;

type Response = {
  data?: {
    user: {
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: number;
          weeks: {
            contributionDays: {
              date: string;
              contributionCount: number;
              contributionLevel: string;
            }[];
          }[];
        };
      };
    } | null;
  };
  errors?: { message: string }[];
};

/** The GitHub login in a profile URL such as https://github.com/name. */
export function githubLogin(profiles: { href: string }[]) {
  for (const { href } of profiles) {
    try {
      const url = new URL(href);
      const login = url.pathname.split("/")[1];
      if (url.hostname === "github.com" && login) return login;
    } catch {
      // Not a URL; skip it.
    }
  }
  return null;
}

/** The last year of contributions, or null (with a build warning). */
export async function getContributions(
  login: string | null,
): Promise<Contributions | null> {
  const skip = (why: string) => {
    console.warn(`GitHub graph left out: ${why}`);
    return null;
  };
  if (!login) return skip("no GitHub profile in Settings");
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) return skip("GITHUB_TOKEN is not set");

  let body: Response;
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        authorization: `bearer ${token}`,
        "content-type": "application/json",
        "user-agent": "portfolio-build",
      },
      body: JSON.stringify({ query: QUERY, variables: { login } }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return skip(`GitHub answered ${res.status}`);
    body = (await res.json()) as Response;
  } catch (err) {
    return skip(err instanceof Error ? err.message : String(err));
  }

  const calendar =
    body.data?.user?.contributionsCollection.contributionCalendar;
  if (!calendar) {
    return skip(body.errors?.[0]?.message ?? `no GitHub user "${login}"`);
  }
  const days = calendar.weeks.flatMap((w) => w.contributionDays);
  if (!days.length) return skip("GitHub returned no days");
  return {
    login,
    total: calendar.totalContributions,
    start: days[0]!.date,
    levels: days.map((d) => LEVELS[d.contributionLevel] ?? "0").join(""),
    counts: days.map((d) => d.contributionCount),
  };
}
