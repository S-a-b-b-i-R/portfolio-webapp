import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { TerminalToast } from "./terminal-toast";

// Header and footer for public pages. Not part of root Layout: the header
// depends on the URL, and Layout is also what the SPA fallback page is
// prerendered with (as "/"), so keeping it URL-independent avoids hydration
// mismatches.
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <TerminalToast />
    </div>
  );
}
