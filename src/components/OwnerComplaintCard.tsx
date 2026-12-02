import { useState, type FormEvent } from "react";
import { api } from "../api/api";
import type { ComplaintStatus, ComplaintView } from "../api/types";
import { useAction } from "../hooks/useAction";
import { STATUSES, categoryLabels, statusLabels } from "../lib/complaints";
import { formatDateTime } from "../lib/format";
import { field, primaryBtn } from "../lib/ui";
import ComplaintBadge from "./ComplaintBadge";
import ComplaintTimeline from "./ComplaintTimeline";

interface Props {
  complaint: ComplaintView;
  onUpdated: (message: string) => Promise<void>;
}

export default function OwnerComplaintCard({ complaint, onUpdated }: Props) {
  const [next, setNext] = useState<ComplaintStatus>(complaint.status);
  const [note, setNote] = useState("");
  const [showTimeline, setShowTimeline] = useState(false);
  const { busy, error, run } = useAction();
  const unchanged = next === complaint.status;

  function save(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await api.updateComplaintStatus(complaint.id, next, note);
      setNote("");
      await onUpdated(`"${complaint.title}" is now ${statusLabels[next].toLowerCase()}.`);
    });
  }

  return (
    <li className="rounded-lg border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-medium">{complaint.title}</h2>
          <p className="text-sm text-stone-600">{complaint.tenantName}, {complaint.tenantPhone}</p>
        </div>
        <ComplaintBadge status={complaint.status} />
      </div>

      <p className="mt-1 text-xs text-stone-500">
        {complaint.houseName}, {complaint.flatName}, {complaint.roomName}, {categoryLabels[complaint.category]}, sent {formatDateTime(complaint.createdAt)}
      </p>
      <p className="mt-3 whitespace-pre-line text-sm text-stone-700">{complaint.description}</p>

      <button onClick={() => setShowTimeline((v) => !v)} aria-expanded={showTimeline} className="mt-3 text-sm text-teal-800 hover:underline">
        {showTimeline ? "Hide history" : `View history (${complaint.updates.length} ${complaint.updates.length === 1 ? "update" : "updates"})`}
      </button>
      {showTimeline && (
        <div className="mt-3">
          <ComplaintTimeline complaint={complaint} />
        </div>
      )}

      <form onSubmit={save} className="mt-4 rounded border border-stone-200 bg-stone-50 p-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm">
            Status
            <select value={next} onChange={(e) => setNext(e.target.value as ComplaintStatus)} className={`${field} w-44`}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{statusLabels[s]}{s === complaint.status ? " (current)" : ""}</option>
              ))}
            </select>
          </label>
          <label className="block min-w-60 flex-1 text-sm">
            Note for the tenant (optional)
            <input maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: Plumber will visit tomorrow" className={field} />
          </label>
          <button type="submit" disabled={busy || unchanged} className={primaryBtn}>
            {busy ? "Saving..." : "Update status"}
          </button>
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      </form>
    </li>
  );
}