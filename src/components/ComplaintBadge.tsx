import type { ComplaintStatus } from "../api/types";
import { statusLabels, statusStyles } from "../lib/complaints";

export default function ComplaintBadge({ status }: { status: ComplaintStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyles[status]}`}>{statusLabels[status]}</span>;
}