// Server-safe presentational primitives (no client state).
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { formatINR } from "@/lib/money";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function PageHeader({ title, back, action, subtitle }: { title: string; back?: string; action?: ReactNode; subtitle?: ReactNode }) {
  return (
    <header className="safe-top sticky top-0 z-20 bg-bg/70 backdrop-blur-xl">
      <div className="mx-auto flex min-h-16 max-w-2xl items-center gap-3 px-4 pt-2">
        {back && (
          <Link
            href={back}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-soft hover:bg-surface-2"
            aria-label="Back"
          >
            <ChevronLeft size={22} aria-hidden />
          </Link>
        )}
        <div className="min-w-0 flex-1 py-2">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <div className="truncate text-sm text-muted">{subtitle}</div>}
        </div>
        {action}
      </div>
    </header>
  );
}

/** Circular loading indicator. Uses the current text colour. */
export function Spinner({ size = 18, className, label }: { size?: number; className?: string; label?: string }) {
  return (
    <span
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size, borderWidth: Math.max(2, Math.round(size / 9)) }}
      className={cx("spinner inline-block shrink-0 animate-spin rounded-full border-current border-r-transparent motion-reduce:animate-[spin_1.5s_linear_infinite]", className)}
    />
  );
}

export function Card({ className, ...p }: ComponentProps<"section">) {
  return <section className={cx("rounded-[28px] bg-surface p-5 shadow-soft", className)} {...p} />;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-center justify-between px-1">
      <h2 className="text-xl font-semibold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

/** Amount with optional sign. Direction is always shown in text/sign, not only colour. */
export function Money({ paise, sign, className, tone }: { paise: string | bigint; sign?: "auto" | "always" | "never"; className?: string; tone?: "in" | "out" | "neutral" }) {
  const v = typeof paise === "bigint" ? paise : BigInt(paise);
  const color = tone === "in" ? "text-in" : tone === "out" ? "text-out" : "";
  return <span className={cx("num whitespace-nowrap", color, className)}>{formatINR(v, { sign })}</span>;
}

/**
 * Headline amount: rupees large and bold, paise smaller and faded
 * (e.g. ₹60,673.09 with ".09" muted).
 */
export function BigMoney({ paise, sign, className }: { paise: string | bigint; sign?: "auto" | "always" | "never"; className?: string }) {
  const v = typeof paise === "bigint" ? paise : BigInt(paise);
  const text = formatINR(v, { sign });
  const dot = text.lastIndexOf(".");
  return (
    <span className={cx("num whitespace-nowrap font-semibold tracking-tight", className)}>
      {text.slice(0, dot)}
      <span className="text-muted/70">{text.slice(dot)}</span>
    </span>
  );
}

/** Round icon chip used in action pills and list rows. */
export function IconBubble({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span aria-hidden className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-ink", className)}>
      {children}
    </span>
  );
}

export function LinkButton({ href, children, variant = "primary", className, ...rest }: { href: string; children: ReactNode; variant?: "primary" | "secondary" | "ghost"; className?: string } & Omit<ComponentProps<typeof Link>, "href" | "className">) {
  return (
    <Link href={href} className={cx(buttonClass(variant), className)} {...rest}>
      {children}
    </Link>
  );
}

export function buttonClass(variant: "primary" | "secondary" | "ghost" | "danger" = "primary", size: "md" | "lg" = "md") {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-full font-medium transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
    size === "lg" ? "min-h-14 px-6 text-base" : "min-h-11 px-5 text-[15px]",
    variant === "primary" && "bg-accent text-accent-ink shadow-soft hover:opacity-90",
    variant === "secondary" && "bg-surface-2 text-ink hover:bg-accent-soft",
    variant === "ghost" && "text-ink underline-offset-4 hover:bg-surface-2",
    variant === "danger" && "bg-danger-soft text-danger hover:opacity-90",
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-[28px] border border-dashed border-muted/30 bg-surface/50 px-5 py-8 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children, title }: { tone?: "info" | "warn" | "danger"; children: ReactNode; title?: string }) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cx(
        "rounded-2xl border px-4 py-3 text-sm",
        tone === "info" && "border-transparent bg-accent-soft",
        tone === "warn" && "border-warn/40 bg-warn-soft text-ink",
        tone === "danger" && "border-danger/40 bg-danger-soft text-ink",
      )}
    >
      {title && <p className="font-semibold">{title}</p>}
      {children}
    </div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "warn" | "accent" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        tone === "neutral" && "bg-surface-2 text-muted",
        tone === "warn" && "bg-warn-soft text-warn",
        tone === "accent" && "bg-accent-soft text-accent",
      )}
    >
      {children}
    </span>
  );
}

export function Main({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cx("mx-auto w-full max-w-2xl px-4 pb-36 pt-3", className)}>{children}</main>;
}
