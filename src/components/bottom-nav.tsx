"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { House, List, Plus, Users, Menu } from "lucide-react";
import { cx } from "./ui";

const items = [
  { href: "/", label: "Home", icon: House, match: (p: string) => p === "/" },
  { href: "/transactions", label: "Entries", icon: List, match: (p: string) => p.startsWith("/transactions") },
  { href: "/add", label: "Add", icon: Plus, match: (p: string) => p.startsWith("/add"), primary: true },
  { href: "/people", label: "People", icon: Users, match: (p: string) => p.startsWith("/people") },
  { href: "/more", label: "More", icon: Menu, match: (p: string) => p.startsWith("/more") },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 pb-3">
      <ul className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 items-center rounded-full bg-surface/90 p-1.5 shadow-[0_8px_30px_rgb(20_30_60/0.12)] backdrop-blur-xl">
        {items.map(({ href, label, icon: Icon, match, primary }) => {
          const active = match(pathname);
          return (
            <li key={href} className="flex justify-center">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] transition-colors",
                  primary ? "w-14" : "w-full",
                  primary
                    ? "bg-accent text-accent-ink shadow-soft"
                    : active
                      ? "bg-accent-soft font-semibold text-ink"
                      : "text-muted hover:text-ink",
                )}
              >
                <Icon size={primary ? 26 : 20} aria-hidden />
                <span className={primary ? "sr-only" : undefined}>{label === "Add" ? "Add entry" : label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * If the browser restores a private page from the back/forward cache (for
 * example after logout), reload it so the server re-checks the session.
 */
export function SessionGuard() {
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  return null;
}
