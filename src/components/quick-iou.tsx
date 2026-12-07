"use client";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { quickIouAction, updateQuickIouAction } from "@/app/actions/ledger";
import { Button, Field, inputClass, Select, StatusText, TextInput } from "./client";
import { cx } from "./ui";
import { PersonAvatar } from "./person-avatar";
import { useFresh } from "./fresh-data";
import { formatINR, parseRupees } from "@/lib/money";

type Person = { id: string; name: string; label: string | null; color?: string | null; netPaise?: string };
type Kind = "lend" | "borrow";
export type EditingIou = { id: string; version: number; type: Kind; amount: string; date: string; note: string; personId: string; back: string };

const NEW = "__new__";

function newKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? `iou-${crypto.randomUUID()}` : `iou-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const kindStyle: Record<Kind, { tile: string; icon: string; hint: string }> = {
  lend: { tile: "bg-mint", icon: "text-in", hint: "Money you gave" },
  borrow: { tile: "bg-peach", icon: "text-out", hint: "Money you took" },
};

/**
 * Lend / Borrow buttons and the form they open.
 * - fixedPerson: used on a person's page, so no person picker is shown.
 * - editing: edits an existing entry (form is always open).
 * - asDialog: the form opens in a modal dialog instead of below the buttons.
 * - peopleStrip: (dialog mode) also show a row of people; tapping one opens
 *   the dialog with that person already chosen.
 */
export function QuickIou({
  today,
  people,
  fixedPerson,
  editing,
  asDialog,
  peopleStrip,
}: {
  today: string;
  people: Person[];
  fixedPerson?: { id: string; name: string };
  editing?: EditingIou;
  asDialog?: boolean;
  peopleStrip?: boolean;
}) {
  const router = useRouter();
  const fresh = useFresh();
  const defaultPerson = editing?.personId ?? fixedPerson?.id ?? (people.length ? "" : NEW);
  const [kind, setKind] = useState<Kind | null>(editing?.type ?? null);
  const [amount, setAmount] = useState(editing?.amount ?? "");
  const [personId, setPersonId] = useState(defaultPerson);
  const [newName, setNewName] = useState("");
  const [note, setNote] = useState(editing?.note ?? "");
  const [date, setDate] = useState(editing?.date ?? today);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const keyRef = useRef(newKey());
  const inFlight = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // In dialog mode the native <dialog> follows `kind`: open while a type is chosen.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (kind && !d.open) d.showModal();
    if (!kind && d.open) d.close();
  }, [kind]);

  function wrap(form: ReactNode) {
    if (!asDialog) return form;
    return (
      <dialog
        ref={dialogRef}
        aria-labelledby="qi-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!pending) reset();
        }}
        onClick={(e) => {
          // A tap on the backdrop (outside the panel) closes the dialog.
          if (e.target === e.currentTarget && !pending) reset();
        }}
        className="m-auto max-h-[90dvh] w-[min(92vw,28rem)] overflow-y-auto rounded-[32px] border-0 bg-surface p-0 text-ink shadow-soft"
      >
        {kind && (
          <div className="p-5">
            <h2 id="qi-title" className="text-xl font-semibold tracking-tight">
              {kind === "lend" ? "Lend money" : "Borrow money"}
            </h2>
            <p className="mb-4 text-sm text-muted">{kind === "lend" ? "You gave money to someone" : "Someone gave money to you"}</p>
            <div role="group" aria-label="Entry type" className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-surface-2 p-1.5">
              {(["lend", "borrow"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  disabled={pending}
                  onClick={() => setKind(k)}
                  className={cx(
                    "min-h-11 rounded-full text-[15px] font-medium transition-colors",
                    kind === k ? "bg-accent text-accent-ink shadow-soft" : "text-muted hover:text-ink",
                  )}
                >
                  {k === "lend" ? "Lend" : "Borrow"}
                </button>
              ))}
            </div>
            {form}
          </div>
        )}
      </dialog>
    );
  }

  function reset() {
    if (editing) return router.push(editing.back);
    setKind(null);
    setAmount("");
    setPersonId(fixedPerson?.id ?? (people.length ? "" : NEW));
    setNewName("");
    setNote("");
    setDate(today);
    setErrors({});
    keyRef.current = newKey();
  }

  function submit() {
    if (!kind || inFlight.current) return;
    const parsed = parseRupees(amount);
    const e: Record<string, string> = {};
    if (!parsed.ok) e.amount = parsed.error;
    if (!personId) e.personId = "Choose a person.";
    if (personId === NEW && !newName.trim()) e.newPersonName = "Enter a name.";
    if (date > today) e.date = "Future dates are not allowed.";
    setErrors(e);
    if (Object.keys(e).length) return;

    const who = personId === NEW ? newName.trim() : (fixedPerson?.name ?? people.find((p) => p.id === personId)?.name ?? "");
    inFlight.current = true;
    setStatus(null);
    const shown = fresh.begin();
    start(async () => {
      try {
        const res = editing
          ? await updateQuickIouAction({ id: editing.id, version: editing.version, type: kind, amount, date, note, personId })
          : await quickIouAction({
              type: kind,
              amount,
              date,
              note,
              personId: personId === NEW ? undefined : personId,
              newPersonName: personId === NEW ? newName : undefined,
              idempotencyKey: keyRef.current,
            });
        if (res.ok) {
          if (editing) return router.push(editing.back);
          await shown(); // keep spinning until the page shows the new entry
          const amt = parsed.ok ? formatINR(parsed.paise) : "";
          reset();
          setStatus({ tone: "ok", text: kind === "lend" ? `Lent ${amt} to ${who}` : `Borrowed ${amt} from ${who}` });
        } else if (res.code === "unauthorized") {
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign("/login");
        } else {
          setErrors(res.fieldErrors ?? {});
          setStatus({ tone: "error", text: res.message });
        }
      } catch {
        setStatus({ tone: "error", text: "Could not reach the server. Try again." });
      } finally {
        inFlight.current = false;
      }
    });
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Entry type">
        {(["lend", "borrow"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => {
              setKind(k);
              setStatus(null);
              setErrors({});
            }}
            className={cx(
              "flex min-h-32 flex-col items-start justify-between rounded-[28px] p-4 text-left shadow-soft transition active:scale-[0.98]",
              kindStyle[k].tile,
              kind === k && !asDialog && "ring-2 ring-ink",
            )}
          >
            <span className={cx("flex h-11 w-11 items-center justify-center rounded-full bg-surface", kindStyle[k].icon)}>
              {k === "lend" ? <ArrowUpRight size={20} aria-hidden /> : <ArrowDownLeft size={20} aria-hidden />}
            </span>
            <span>
              <span className="block text-lg font-semibold leading-tight">{k === "lend" ? "Lend" : "Borrow"}</span>
              <span className="block text-sm text-muted">{kindStyle[k].hint}</span>
            </span>
          </button>
        ))}
      </div>

      {peopleStrip && asDialog && people.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 px-1 text-sm text-muted">Quick pick</p>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
            {people.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPersonId(p.id);
                  setKind("lend");
                  setStatus(null);
                  setErrors({});
                }}
                className="flex h-14 shrink-0 items-center gap-2 rounded-full bg-surface py-2 pl-2 pr-4 shadow-soft transition active:scale-[0.98]"
              >
                <PersonAvatar id={p.id} name={p.name} color={p.color} />
                <span className="max-w-28 truncate font-medium">{p.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {wrap(kind && (
        <form
          noValidate
          className={asDialog ? "space-y-4" : "mt-3 space-y-4 rounded-[28px] bg-surface p-5 shadow-soft"}
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Field label="Amount" htmlFor="qi-amount" error={errors.amount}>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-2xl text-muted" aria-hidden>₹</span>
              <input
                id="qi-amount"
                inputMode="decimal"
                autoComplete="off"
                autoFocus={!editing}
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={errors.amount ? true : undefined}
                aria-describedby={errors.amount ? "qi-amount-error" : undefined}
                className={cx(inputClass, "num h-16 pl-9 text-3xl font-semibold")}
              />
            </div>
          </Field>

          {!fixedPerson && (
            <>
              {(people.length > 0 || editing) && (
                <Field label="Person" htmlFor="qi-person" error={errors.personId}>
                  <Select id="qi-person" value={personId} onChange={(e) => setPersonId(e.target.value)} error={errors.personId}>
                    <option value="" disabled>Choose a person…</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>{p.label ? `${p.name} (${p.label})` : p.name}</option>
                    ))}
                    {!editing && <option value={NEW}>+ Add new person</option>}
                  </Select>
                  {balanceHint(people.find((p) => p.id === personId))}
                </Field>
              )}
              {personId === NEW && (
                <Field label={people.length ? "New person" : "Person"} htmlFor="qi-new" error={errors.newPersonName}>
                  <TextInput id="qi-new" value={newName} maxLength={60} autoComplete="off" placeholder="Name" onChange={(e) => setNewName(e.target.value)} error={errors.newPersonName} />
                </Field>
              )}
            </>
          )}

          <Field label="Reason" htmlFor="qi-note" error={errors.note}>
            <TextInput id="qi-note" value={note} maxLength={500} placeholder="Optional" onChange={(e) => setNote(e.target.value)} error={errors.note} />
          </Field>

          <Field label="Date" htmlFor="qi-date" error={errors.date}>
            <TextInput id="qi-date" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} error={errors.date} />
          </Field>

          <StatusText status={status?.tone === "error" ? status : null} />
          <div className="flex gap-2">
            <Button type="submit" size="lg" className="flex-1" pending={pending}>Submit</Button>
            <Button type="button" variant="secondary" size="lg" className="flex-1" onClick={reset} disabled={pending}>Cancel</Button>
          </div>
        </form>
      ))}
      {!kind && status?.tone === "ok" && <p className="mt-2 px-1 text-sm text-muted" role="status">{status.text}</p>}
    </div>
  );
}

/** "Owes you ₹500.00" / "You owe ₹200.00" / "Settled" under the person picker. */
function balanceHint(p?: Person) {
  if (!p?.netPaise) return null;
  const n = BigInt(p.netPaise);
  const text = n > 0n ? `${p.name} owes you ${formatINR(n)}` : n < 0n ? `You owe ${p.name} ${formatINR(-n)}` : `${p.name} is settled up`;
  return <p className={cx("px-1 text-sm", n > 0n ? "text-in" : n < 0n ? "text-out" : "text-muted")}>{text}</p>;
}
