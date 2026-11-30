import { useEffect, useState } from "react";

import { site } from "~/content/site";

const format = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: site.location.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);

/**
 * Live local time in the site's city, e.g. "21:40". Pages are prerendered, so
 * the time only appears after hydration (a placeholder keeps the width).
 */
export function LocalTime() {
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setNow(format(new Date()));
    tick();
    // Align updates to the minute boundary, then once a minute.
    let interval: ReturnType<typeof setInterval> | undefined;
    const align = setTimeout(
      () => {
        tick();
        interval = setInterval(tick, 60_000);
      },
      60_000 - (Date.now() % 60_000),
    );
    return () => {
      clearTimeout(align);
      clearInterval(interval);
    };
  }, []);

  return (
    <time dateTime={now ?? undefined} className="tabular-nums">
      {now ?? "--:--"}
    </time>
  );
}
