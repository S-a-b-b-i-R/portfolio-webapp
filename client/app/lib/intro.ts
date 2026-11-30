// The home intro (a 000→100 counter while the name sets in). It plays once
// per browser session, on the home page, and never under reduced motion.
//
// INTRO_SCRIPT runs in <head> before first paint and marks <html data-intro>
// when the intro should play; CSS then holds back only the name and badge
// (everything else is visible from the first paint). If the app never
// hydrates, the script's own timeout releases them, so content can't stay
// hidden.
export const INTRO_KEY = "intro-seen";

/** How long the name may stay held back if JavaScript stalls. */
const RELEASE_MS = 2500;

export const INTRO_SCRIPT = `(function(){try{if(location.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches||sessionStorage.getItem("${INTRO_KEY}"))return;var r=document.documentElement;r.setAttribute("data-intro","");setTimeout(function(){r.removeAttribute("data-intro")},${RELEASE_MS})}catch(e){}})()`;

/** True only during the first render after a load that should play it. */
export const introPending = () =>
  typeof document !== "undefined" &&
  document.documentElement.hasAttribute("data-intro");

export function finishIntro() {
  document.documentElement.removeAttribute("data-intro");
  try {
    sessionStorage.setItem(INTRO_KEY, "1");
  } catch {
    // Plays again next load; harmless.
  }
}
