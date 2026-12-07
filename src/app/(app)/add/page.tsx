import type { Metadata } from "next";
import Link from "next/link";
import { requireOwnerPage } from "@/server/auth/guard";
import { db } from "@/server/db/client";
import { getEntryFormData } from "@/server/services/form-data";
import { listTransactions } from "@/server/services/transactions";
import { QuickIou } from "@/components/quick-iou";
import { TxnRow } from "@/components/txn-row";
import { FreshData } from "@/components/fresh-data";
import { dataStamp } from "@/server/stamp";
import { Card, EmptyState, Main, PageHeader, SectionTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Add" };

export default async function AddPage() {
  const owner = await requireOwnerPage();
  const [data, lent, borrowed] = await Promise.all([
    getEntryFormData(db(), owner),
    listTransactions(db(), owner, { type: "lend" }, 6),
    listTransactions(db(), owner, { type: "borrow" }, 6),
  ]);

  // Latest lend and borrow entries together, newest first.
  const recent = [...lent.items, ...borrowed.items]
    .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 6);

  const people = data.people.map((p) => ({ id: p.id, name: p.name, label: p.label, color: p.color, netPaise: p.netPaise }));
  const stamp = dataStamp(
    data.people.map((p) => [p.id, p.name, p.netPaise]),
    recent.map((t) => [t.id, t.version]),
  );

  return (
    <FreshData stamp={stamp}>
      <PageHeader title="Add entry" />
      <Main>
        <section className="rounded-[32px] bg-lavender p-5 shadow-soft">
          <p className="text-sm text-muted">{longDate(data.today)}</p>
          <h2 className="mb-5 mt-1 text-2xl font-medium leading-snug tracking-tight">
            Who did money <span className="font-semibold">change hands</span> with?
          </h2>
          <QuickIou asDialog peopleStrip today={data.today} people={people} />
        </section>

        <SectionTitle
          action={
            <Link href="/transactions" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-ink">
              View all
            </Link>
          }
        >
          Recent lend &amp; borrow
        </SectionTitle>
        {recent.length > 0 ? (
          <Card className="p-2">
            <ul className="divide-y divide-line">
              {recent.map((t) => (
                <TxnRow key={t.id} t={t} />
              ))}
            </ul>
          </Card>
        ) : (
          <EmptyState title="Nothing yet">Tap Lend or Borrow above to add your first entry.</EmptyState>
        )}
      </Main>
    </FreshData>
  );
}

/** "Sunday, 7 December" from the owner's YYYY-MM-DD today. */
function longDate(today: string) {
  return new Date(`${today}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}
