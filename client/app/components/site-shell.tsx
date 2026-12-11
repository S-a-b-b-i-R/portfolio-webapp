import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { TerminalToast } from "./terminal-toast";

// Header and footer for public pages. Not part of root Layout: the header
// depends on the URL, and Layout is also what the SPA fallback page is
// prerendered with (as "/"), so keeping it URL-independent avoids hydration
// mismatches.
export function SiteShell({ children }: { children: React.ReactNode }) {
  useRouteFocus();
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter />
      <TerminalToast />
    </div>
  );
}

/**
 * After a client-side navigation, focus stays on the link that was used and
 * screen readers hear nothing. Move focus to the new page's heading (or the
 * main region) so the page is announced and Tab starts from the top of it.
 * Not on the first load, where the browser starts at the top anyway.
 */
function useRouteFocus() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const main = document.getElementById("main");
    const h1 = main?.querySelector("h1");
    const target = h1 ?? main;
    if (!target) return;
    if (h1) {
      h1.setAttribute("tabindex", "-1");
      h1.setAttribute("data-route-focus", "");
    }
    target.focus({ preventScroll: true });
  }, [pathname]);
}
