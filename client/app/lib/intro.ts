// The home intro (a 000→100 counter while the name sets in). It plays once
// per browser session, on the home page, and never under reduced motion.
//
// INTRO_SCRIPT runs in <head> before first paint and marks <html data-intro>
// when the intro should play. The intro itself is CSS (`.intro-*` in
// app.css): it starts with the first paint, needs no JavaScript, and the
// name is painted from the start (only its letters move). The script takes
// the mark off when the last intro animation ends (they start whenever the
// stylesheet arrives), which leaves everything as it already looks.
export const INTRO_KEY = "intro-seen";

/** Fallback release if the animations never run (e.g. CSS failed). */
const RELEASE_MS = 4000;

export const INTRO_SCRIPT = `(function(){try{if(location.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches||sessionStorage.getItem("${INTRO_KEY}"))return;sessionStorage.setItem("${INTRO_KEY}","1");var r=document.documentElement;r.setAttribute("data-intro","");var done=function(){r.removeAttribute("data-intro");document.removeEventListener("animationend",end)};var end=function(e){if(e.animationName.indexOf("intro-")!==0)return;if(!document.getAnimations().some(function(a){return a.animationName&&a.animationName.indexOf("intro-")===0&&a.playState==="running"}))done()};document.addEventListener("animationend",end);setTimeout(done,${RELEASE_MS})}catch(e){}})()`;

/** True while the intro is playing. */
export const introPending = () =>
  typeof document !== "undefined" &&
  document.documentElement.hasAttribute("data-intro");
