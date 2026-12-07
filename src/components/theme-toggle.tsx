"use client";
import { useEffect, useState, useTransition } from "react";
import { Moon, Sun } from "lucide-react";
import { setThemeAction } from "@/app/actions/ledger";
import { cx } from "./ui";
import { THEME_BG, type ThemePref as Theme } from "@/lib/theme";

function systemIsDark() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Applies a theme to the open page right away (no reload). */
function applyTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    m.content = THEME_BG[theme];
    m.removeAttribute("media");
  });
}

/**
 * One-tap light/dark switch. Starts from the saved choice (or the phone's
 * setting when the choice is "system"), switches instantly and saves in the background.
 */
export function ThemeToggle({ initial, className }: { initial: Theme; className?: string }) {
  const [dark, setDark] = useState(initial === "dark");
  const [, start] = useTransition();

  // "system": find out what the phone is using once we're in the browser.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (initial === "system") setDark(systemIsDark());
  }, [initial]);

  function toggle() {
    const next = dark ? "light" : "dark";
    setDark(!dark);
    applyTheme(next);
    start(async () => {
      try {
        await setThemeAction(next);
      } catch {
        // Display preference only: the page already switched; it just won't be remembered.
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-soft transition active:scale-95", className)}
    >
      {dark ? <Sun size={19} aria-hidden /> : <Moon size={19} aria-hidden />}
    </button>
  );
}
