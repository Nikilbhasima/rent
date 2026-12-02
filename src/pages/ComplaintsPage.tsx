import { useState } from "react";
import { api } from "../api/api";
import type { ComplaintStatus } from "../api/types";
import OwnerComplaintCard from "../components/OwnerComplaintCard";
import { useAsync } from "../hooks/useAsync";
import { STATUSES, statusLabels } from "../lib/complaints";

type Filter = "all" | ComplaintStatus;

export default function ComplaintsPage() {
  const complaints = useAsync(() => api.getAllComplaints(), []);
  const [filter, setFilter] = useState<Filter>("all");
  const [message, setMessage] = useState<string | null>(null);

  const all = complaints.data ?? [];
  const count = (f: Filter) => (f === "all" ? all.length : all.filter((c) => c.status === f).length);
  const shown = filter === "all" ? all : all.filter((c) => c.status === filter);
  const filters: { id: Filter; label: string }[] = [{ id: "all", label: "All" }, ...STATUSES.map((s) => ({ id: s, label: statusLabels[s] }))];

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Complaints</h1>
        <p className="text-sm text-stone-600">Complaints sent by your tenants. Change the status and add a note so the tenant can follow the progress.</p>
      </div>

      <div role="group" aria-label="Filter complaints by status" className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => {
              setFilter(f.id);
              setMessage(null);
            }}
            aria-pressed={filter === f.id}
            className={`rounded-md border px-3 py-1.5 text-sm ${filter === f.id ? "border-teal-700 bg-teal-50 font-medium text-teal-900" : "border-stone-300 bg-white hover:bg-stone-100"}`}
          >
            {f.label} ({count(f.id)})
          </button>
        ))}
      </div>

      {message && <p role="status" className="rounded border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">{message}</p>}
      {complaints.error && <p role="alert" className="text-red-700">{complaints.error}</p>}
      {complaints.loading && !complaints.data && <p className="text-stone-500">Loading complaints...</p>}
      {complaints.data && shown.length === 0 && (
        <p className="rounded-lg border border-stone-200 bg-white p-6 text-center text-stone-600">
          {filter === "all" ? "No complaints yet." : `No ${statusLabels[filter].toLowerCase()} complaints.`}
        </p>
      )}

      <ul className="space-y-4">
        {shown.map((c) => (
          <OwnerComplaintCard
            key={c.id}
            complaint={c}
            onUpdated={async (m) => {
              await complaints.reload();
              setMessage(m);
            }}
          />
        ))}
      </ul>
    </section>
  );
}