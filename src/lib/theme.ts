// Page background per theme, used for the iPhone status bar (theme-color).
// Keep in sync with --bg in src/app/globals.css.
export const THEME_BG = { light: "#e4e8f1", dark: "#0e1015" } as const;

export type ThemePref = "system" | "light" | "dark";

export const THEME_COOKIE = "ledger_theme";
