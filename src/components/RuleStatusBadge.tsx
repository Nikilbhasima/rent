import type { RuleStatus } from "../api/types";

const styles: Record<RuleStatus, string> = {
  accepted: "bg-teal-100 text-teal-800",
  outdated: "bg-amber-100 text-amber-800",
  not_accepted: "bg-red-100 text-red-800",
};

const labels: Record<RuleStatus, string> = {
  accepted: "Accepted",
  outdated: "Needs to accept again",
  not_accepted: "Not accepted yet",
};

export default function RuleStatusBadge({ status }: { status: RuleStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}>{labels[status]}</span>;
}