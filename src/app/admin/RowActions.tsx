"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, RotateCcw, Trash2, X } from "lucide-react";
import { deleteRecord, restoreRecord, reviewRecord } from "@/app/actions/admin";

export function ReviewButtons({ entity, id, th }: { entity: "meeting" | "contact"; id: number; th: boolean }) {
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  if (rejecting)
    return (
      <div className="flex w-full flex-col gap-2 sm:w-80">
        <textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="input text-sm" placeholder={th ? "เหตุผล (ผู้ส่งจะเห็นข้อความนี้)" : "Reason (shown to submitter)"} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRejecting(false)}>{th ? "ยกเลิก" : "Cancel"}</button>
          <button type="button" disabled={pending} className="btn btn-danger btn-sm" onClick={() => start(async () => { await reviewRecord(entity, id, "rejected", note); })}>
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />} {th ? "ยืนยันไม่อนุมัติ" : "Reject"}
          </button>
        </div>
      </div>
    );
  return (
    <div className="flex gap-2">
      <button type="button" disabled={pending} className="btn btn-moph btn-sm" onClick={() => start(async () => { await reviewRecord(entity, id, "approved"); })}>
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} {th ? "อนุมัติ" : "Approve"}
      </button>
      <button type="button" disabled={pending} className="btn btn-secondary btn-sm" onClick={() => setRejecting(true)}>
        <X className="h-3.5 w-3.5" /> {th ? "ไม่อนุมัติ" : "Reject"}
      </button>
    </div>
  );
}

export function DeleteButton({ entity, id, th, deleted }: { entity: "meeting" | "contact"; id: number; th: boolean; deleted?: boolean }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  if (deleted)
    return (
      <button type="button" disabled={pending} className="btn btn-secondary btn-sm" onClick={() => start(async () => { await restoreRecord(entity, id); })}>
        <RotateCcw className="h-3.5 w-3.5" /> {th ? "กู้คืน" : "Restore"}
      </button>
    );
  return confirm ? (
    <span className="inline-flex gap-1">
      <button type="button" disabled={pending} className="btn btn-danger btn-sm" onClick={() => start(async () => { await deleteRecord(entity, id); setConfirm(false); })}>
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}{th ? "ยืนยันลบ" : "Confirm"}
      </button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirm(false)}>{th ? "ยกเลิก" : "Cancel"}</button>
    </span>
  ) : (
    <button type="button" className="btn btn-ghost btn-sm text-slate-400 hover:text-flag-red" onClick={() => setConfirm(true)} aria-label="delete">
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
