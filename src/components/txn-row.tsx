import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import type { TransactionDTO } from "@/server/services/transactions";
import { ACCOUNT_EFFECT, iouDelta, isIouType, TXN_LABELS } from "@/lib/txn-types";
import { formatDate } from "@/lib/dates";
import { Money } from "./ui";
import { PersonAvatar } from "./person-avatar";

/** Words and direction for one entry, shared by the row and the details page. */
export function describeTxn(t: TransactionDTO) {
  const label = TXN_LABELS[t.type];
  const iou = isIouType(t.type);
  const personText = t.personName ? `${t.personName}${t.personLabel ? ` (${t.personLabel})` : ""}` : "";
  const fullTitle =
    t.type === "transfer" ? `${t.accountName} → ${t.toAccountName}` : iou ? `${label.history} ${personText}` : (t.categoryName ?? label.short);
  const up = iou ? iouDelta(t.type, BigInt(t.amountPaise)) > 0n : ACCOUNT_EFFECT[t.type] === 1;
  return { label, iou, personText, fullTitle, up };
}

/** Signed, coloured amount (green = in / they owe you more, red = out / you owe more). */
export function TxnAmount({ t, className }: { t: TransactionDTO; className?: string }) {
  const { up } = describeTxn(t);
  if (t.type === "transfer") return <Money paise={t.amountPaise} className={className} />;
  return <Money paise={up ? t.amountPaise : `-${t.amountPaise}`} sign="always" tone={up ? "in" : "out"} className={className} />;
}

/**
 * One entry: who (or what), the date and the amount. Tapping it opens the
 * entry's details page, which has Edit and Delete.
 */
export function TxnRow({ t, hidePerson }: { t: TransactionDTO; hidePerson?: boolean }) {
  const { label, iou, fullTitle, up } = describeTxn(t);
  const name = iou ? (hidePerson ? label.short : (t.personName ?? label.short)) : fullTitle;
  const Icon = t.type === "transfer" ? ArrowLeftRight : up ? ArrowDownLeft : ArrowUpRight;
  return (
    <li>
      <Link href={`/transactions/${t.id}`} className="flex min-h-16 min-w-0 items-center gap-3 rounded-lg px-1 py-2 hover:bg-surface-2">
        {iou && t.personId && !hidePerson ? (
          <PersonAvatar id={t.personId} name={t.personName ?? "?"} color={t.personColor} />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted">
            <Icon size={18} aria-hidden />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">
            {iou && !hidePerson && <span className="sr-only">{label.history} </span>}
            {name}
          </span>
          <span className="block truncate text-sm text-muted">{formatDate(t.date)}</span>
        </span>
        <TxnAmount t={t} className="shrink-0 font-semibold" />
      </Link>
    </li>
  );
}
