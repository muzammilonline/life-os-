// Light/dark theme. The source of truth is `data-theme` on <html>: an inline
// script in the root layout sets it from localStorage before first paint (no
// flash), and the toggle updates it. Client code reads it with useTheme()
// from ./use-theme.ts. This file stays React-free so server code can import it.

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "lifeos-theme";

/** Runs in <head> before paint. Keep it tiny and dependency-free. */
export const themeInitScript = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");document.documentElement.dataset.theme=t==="dark"?"dark":"light"}catch(e){document.documentElement.dataset.theme="light"}`;

/** Matches --color-background in each palette (mobile browser toolbar). */
export const THEME_COLORS: Record<Theme, string> = {
  light: "#f6f7fb",
  dark: "#0b1020",
};
