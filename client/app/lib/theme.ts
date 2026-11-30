// Light/dark theme. The resolved theme lives on <html data-theme>, set before
// first paint by THEME_SCRIPT (inlined in <head>) so prerendered pages never
// flash the wrong colours. A stored choice wins; otherwise the system setting
// is followed, live. Storage can be unavailable (private mode, blocked site
// data): every access is guarded and the system setting is the fallback.
import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const KEY = "theme";
const EVENT = "themechange";
const DARK_QUERY = "(prefers-color-scheme: dark)";

// Browser chrome colour per theme (the `paper` token of each).
const CHROME: Record<Theme, string> = { light: "#f6f1e9", dark: "#15130f" };

// Runs before the body renders. Keep it tiny, dependency-free and ES5-safe.
export const THEME_SCRIPT = `(function(){var s;try{s=localStorage.getItem("${KEY}")}catch(e){}var t=s==="dark"||s==="light"?s:matchMedia("${DARK_QUERY}").matches?"dark":"light";var r=document.documentElement;r.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=t==="dark"?"${CHROME.dark}":"${CHROME.light}"})()`;

function stored(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", CHROME[theme]);
  window.dispatchEvent(new Event(EVENT));
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Not remembered, but still applied for this page view.
  }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // A short cross-fade where supported; instant otherwise.
  if (!reduce && "startViewTransition" in document) {
    document.startViewTransition(() => apply(theme));
  } else {
    apply(theme);
  }
}

function subscribe(onChange: () => void) {
  const media = matchMedia(DARK_QUERY);
  // Follow the system only while the visitor hasn't chosen.
  const onSystem = () => {
    if (!stored()) apply(media.matches ? "dark" : "light");
  };
  media.addEventListener("change", onSystem);
  window.addEventListener(EVENT, onChange);
  return () => {
    media.removeEventListener("change", onSystem);
    window.removeEventListener(EVENT, onChange);
  };
}

const read = () =>
  document.documentElement.dataset.theme === "dark" ? "dark" : "light";

/** The current theme; null during prerender and hydration (unknown then). */
export function useTheme(): Theme | null {
  return useSyncExternalStore<Theme | null>(subscribe, read, () => null);
}
