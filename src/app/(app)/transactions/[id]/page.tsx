import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireOwnerPage } from "@/server/auth/guard";
import { db } from "@/server/db/client";
import { getTransaction } from "@/server/services/transactions";
import { ServiceError } from "@/server/services/errors";
import { Card, Main, PageHeader } from "@/components/ui";
import { EntryActions } from "@/components/entry-actions";
import { PersonAvatar } from "@/components/person-avatar";
import { describeTxn, TxnAmount } from "@/components/txn-row";
import { formatDate } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import { PAYMENT_LABELS } from "@/lib/txn-types";

export const metadata: Metadata = { title: "Entry" };

export default async function EntryDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const owner = await requireOwnerPage();
  const { id } = await params;
  let t;
  try {
    t = await getTransaction(db(), owner, id);
  } catch (e) {
    if (e instanceof ServiceError && e.code === "not_found") notFound();
    throw e;
  }
  const { label, iou, fullTitle } = describeTxn(t);
  const back = iou && t.personId ? `/people/${t.personId}` : "/transactions";

  const rows: [string, string][] = [["Type", iou ? fullTitle : label.short], ["Date", formatDate(t.date)]];
  if (t.type === "transfer") rows.push(["From", t.accountName], ["To", t.toAccountName ?? "—"]);
  else rows.push(["Account", t.accountName]);
  if (t.categoryName) rows.push(["Category", t.categoryName]);
  if (t.paymentMethod) rows.push(["Paid by", PAYMENT_LABELS[t.paymentMethod]]);
  if (t.note) rows.push(["Note", t.note]);

  return (
    <>
      <PageHeader title="Entry" back={back} />
      <Main>
        <Card className="flex flex-col items-center gap-2 py-6 text-center">
          {iou && t.personId && <PersonAvatar id={t.personId} name={t.personName ?? "?"} color={t.personColor} />}
          <p className="font-medium">{iou ? describeTxn(t).personText : fullTitle}</p>
          <TxnAmount t={t} className="text-3xl font-semibold" />
          <p className="text-sm text-muted">{formatDate(t.date)}</p>
        </Card>
        <Card className="mt-3">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="min-w-0 break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <EntryActions
          id={t.id}
          version={t.version}
          afterDelete={back}
          label={`${fullTitle}, ${formatINR(BigInt(t.amountPaise))}, ${formatDate(t.date)}`}
        />
      </Main>
    </>
  );
}
