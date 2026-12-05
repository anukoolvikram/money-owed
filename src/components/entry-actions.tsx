"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { deleteTransactionAction } from "@/app/actions/ledger";
import { ConfirmDialog } from "./client";
import { buttonClass } from "./ui";

/** Edit / Delete buttons on an entry's details page. After deleting, goes to `afterDelete`. */
export function EntryActions({ id, version, label, afterDelete }: { id: string; version: number; label: string; afterDelete: string }) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  function remove() {
    start(async () => {
      try {
        const res = await deleteTransactionAction({ id, version });
        if (!res.ok) return setError(res.message);
        router.replace(afterDelete);
        router.refresh();
      } catch {
        setError("Not deleted: could not reach the server.");
      }
    });
  }

  return (
    <div className="mt-3 flex gap-2">
      <Link href={`/transactions/${id}/edit`} className={`${buttonClass("secondary")} flex-1`} aria-label={`Edit ${label}`}>
        <Pencil size={16} aria-hidden /> Edit
      </Link>
      <button
        type="button"
        className={`${buttonClass("danger")} flex-1`}
        aria-label={`Delete ${label}`}
        onClick={() => {
          setError(null);
          setConfirm(true);
        }}
      >
        <Trash2 size={16} aria-hidden /> Delete
      </button>
      <ConfirmDialog
        open={confirm}
        title="Delete this entry?"
        confirmLabel="Delete"
        danger
        pending={pending} pendingLabel="Deleting…"
        onCancel={() => setConfirm(false)}
        onConfirm={remove}
      >
        <p>{label}</p>
        {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
      </ConfirmDialog>
    </div>
  );
}
