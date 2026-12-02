import type { Complaint, ComplaintStatus } from "../api/types";
import { dotStyles, statusLabels } from "../lib/complaints";
import { formatDateTime } from "../lib/format";

interface Step {
  id: string;
  label: string;
  status: ComplaintStatus;
  note: string | null;
  date: string;
}

export default function ComplaintTimeline({ complaint }: { complaint: Complaint }) {
  const steps: Step[] = [
    { id: "sent", label: "Complaint sent", status: "pending", note: null, date: complaint.createdAt },
    ...complaint.updates.map((u) => ({ id: u.id, label: statusLabels[u.status], status: u.status, note: u.note, date: u.date })),
  ];

  return (
    <ol className="space-y-4 border-l-2 border-stone-200 pl-5" aria-label="Complaint progress">
      {steps.map((s, i) => (
        <li key={s.id} className="relative text-sm">
          <span className={`absolute -left-[1.65rem] top-1 h-3 w-3 rounded-full ring-4 ring-white ${dotStyles[s.status]}`} aria-hidden="true" />
          <p className={i === steps.length - 1 ? "font-semibold" : "font-medium"}>
            {s.label}
            {i === steps.length - 1 && steps.length > 1 && <span className="ml-2 text-xs font-normal text-stone-500">Latest</span>}
          </p>
          <p className="text-xs text-stone-500">{formatDateTime(s.date)}</p>
          {s.note && <p className="mt-1 text-stone-700">{s.note}</p>}
        </li>
      ))}
    </ol>
  );
}