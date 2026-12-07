import Link from "next/link";
import { cookies } from "next/headers";
import { ThemeToggle } from "@/components/theme-toggle";
import { THEME_COOKIE, type ThemePref } from "@/lib/theme";
import { requireOwnerPage } from "@/server/auth/guard";
import { db } from "@/server/db/client";
import { listPeople } from "@/server/services/people";
import { listTransactions } from "@/server/services/transactions";
import { ownerToday } from "@/server/services/settings";
import { iouTotals } from "@/server/services/ledger-sql";
import { ArrowDownLeft, ArrowUpRight, HandCoins, History, PiggyBank, Plus, Users, Wallet } from "lucide-react";
import { BigMoney, Card, Main, Money, SectionTitle } from "@/components/ui";
import { PersonAvatar } from "@/components/person-avatar";
import { AddPersonInline } from "@/components/add-person-inline";
import { FreshData } from "@/components/fresh-data";
import { dataStamp } from "@/server/stamp";
import { personColor } from "@/lib/person-color";

export default async function HomePage() {
  const owner = await requireOwnerPage();
  const savedTheme = (await cookies()).get(THEME_COOKIE)?.value;
  const themePref: ThemePref = savedTheme === "light" || savedTheme === "dark" ? savedTheme : "system";
  const [people, recent, today] = await Promise.all([
    listPeople(db(), owner),
    listTransactions(db(), owner, {}, 10),
    ownerToday(db(), owner),
  ]);
  const totals = iouTotals(people.map((p) => BigInt(p.netPaise)));
  const net = totals.owedToMe - totals.iOwe;
  const sorted = [...people].sort((a, b) => {
    const x = BigInt(a.netPaise), y = BigInt(b.netPaise);
    if ((x === 0n) !== (y === 0n)) return x === 0n ? 1 : -1;
    return y > x ? 1 : y < x ? -1 : 0;
  });

  const stamp = dataStamp(
    people.map((p) => [p.id, p.name, p.label, p.color, p.netPaise, p.version]),
    recent.items.map((t) => [t.id, t.version]),
  );

  return (
    <FreshData stamp={stamp}>
      <Main className="safe-top pt-5">
        {/* Hero: greeting, net balance and quick actions on a pastel panel. */}
        <section className="rounded-[32px] bg-hero p-5 pb-4 shadow-soft">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-medium tracking-tight">
                Hi <span className="font-semibold">there!</span>
              </h1>
              <p className="text-sm text-muted">{greeting(today)}</p>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle initial={themePref} />
              <Link href="/people" className="flex items-center gap-2 rounded-full bg-surface py-1.5 pl-1.5 pr-4 text-sm font-medium shadow-soft">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-ink">
                  <Users size={16} aria-hidden />
                </span>
                People
              </Link>
            </div>
          </div>

          <p className="mt-7 text-sm text-muted">Net balance</p>
          <BigMoney paise={net} sign="always" className="block text-[2.75rem] leading-tight" />
        </section>

        {/* Lent / owed summary */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-[28px] bg-mint p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-in">
              <ArrowUpRight size={18} aria-hidden />
            </span>
            <p className="mt-3 text-sm text-muted">Total lent</p>
            <BigMoney paise={totals.owedToMe} className="block text-xl text-in" />
          </div>
          <div className="rounded-[28px] bg-peach p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-out">
              <ArrowDownLeft size={18} aria-hidden />
            </span>
            <p className="mt-3 text-sm text-muted">Total owed</p>
            <BigMoney paise={totals.iOwe} className="block text-xl text-out" />
          </div>
        </div>

        {/* Quick people strip, like a contacts row */}
        {sorted.length > 0 && (
          <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            <Link href="/people" aria-label="All people" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink shadow-soft">
              <Plus size={22} aria-hidden />
            </Link>
            {sorted.map((p) => (
              <Link
                key={p.id}
                href={`/people/${p.id}`}
                className="flex h-14 shrink-0 items-center gap-2 rounded-full bg-surface py-2 pl-2 pr-4 shadow-soft"
              >
                <PersonAvatar id={p.id} name={p.name} color={p.color} />
                <span className="max-w-28 truncate font-medium">{p.name}</span>
              </Link>
            ))}
          </div>
        )}

        <SectionTitle action={<Link href="/people" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-ink">View all</Link>}>Balances</SectionTitle>
        {sorted.length > 0 && (
          <Card className="mb-3 p-2">
            <ul className="divide-y divide-line">
              {sorted.map((p) => {
                const n = BigInt(p.netPaise);
                return (
                  <li key={p.id}>
                    <Link href={`/people/${p.id}`} className="flex min-h-16 min-w-0 items-center gap-3 rounded-[20px] px-2 py-2 hover:bg-surface-2">
                      <span className="rounded-full p-0.5" style={{ boxShadow: `0 0 0 2px ${personColor(p.id, p.color)}` }}>
                        <PersonAvatar id={p.id} name={p.name} color={p.color} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{p.name}</span>
                        <span className="block truncate text-sm text-muted">
                          {n === 0n ? "Settled" : n > 0n ? "Owes you" : "You owe"}
                          {p.label && ` · ${p.label}`}
                        </span>
                      </span>
                      {n !== 0n && <Money paise={n} sign="always" tone={n > 0n ? "in" : "out"} className="shrink-0 font-semibold" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
        <AddPersonInline today={today} />
      </Main>
    </FreshData>
  );
}

/** "Sunday, 7 December" from the owner's YYYY-MM-DD today. */
function greeting(today: string) {
  const d = new Date(`${today}T00:00:00Z`);
  return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}
