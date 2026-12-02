import { useState } from "react";
import { useOutletContext } from "react-router";
import { api } from "../api/api";
import type { ComplaintInput, TenantOutletContext } from "../api/types";
import ComplaintBadge from "../components/ComplaintBadge";
import ComplaintForm from "../components/ComplaintForm";
import ComplaintTimeline from "../components/ComplaintTimeline";
import { useAsync } from "../hooks/useAsync";
import { categoryLabels } from "../lib/complaints";
import { formatDateTime } from "../lib/format";
import { primaryBtn } from "../lib/ui";

export default function TenantComplaintsPage() {
  const { tenantId, rooms, roomsLoading } = useOutletContext<TenantOutletContext>();
  const list = useAsync(() => api.getMyComplaints(tenantId), [tenantId]);
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const complaints = list.data ?? [];
  const open = complaints.filter((c) => c.status !== "completed").length;
  const canSend = rooms.length > 0;

  async function send(input: ComplaintInput) {
    const created = await api.addComplaint(tenantId, input);
    await list.reload();
    setShowForm(false);
    setOpenId(created.id);
    setMessage("Your complaint was sent. The owner can see it now, and you can follow its progress below.");
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Complaints</h1>
          {list.data && complaints.length > 0 && (
            <p className="text-sm text-stone-600">
              {open} open, {complaints.length - open} completed.
            </p>
          )}
        </div>
        {!showForm && canSend && (
          <button
            onClick={() => {
              setMessage(null);
              setShowForm(true);
            }}
            className={primaryBtn}
          >
            New complaint
          </button>
        )}
      </div>

      {!roomsLoading && !canSend && (
        <p className="rounded border border-stone-200 bg-white p-4 text-sm text-stone-600">
          No room has been assigned to you yet, so you cannot send a complaint. Please contact the owner.
        </p>
      )}

      {message && <p role="status" className="rounded border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">{message}</p>}
      {showForm && canSend && <ComplaintForm rooms={rooms} onSubmit={send} onCancel={() => setShowForm(false)} />}

      {list.error && <p role="alert" className="text-red-700">{list.error}</p>}
      {list.loading && !list.data && <p className="text-stone-500">Loading your complaints...</p>}
      {list.data && complaints.length === 0 && canSend && !showForm && (
        <div className="rounded-lg border border-stone-200 bg-white p-6 text-center">
          <p className="text-stone-700">You have not sent any complaints.</p>
          <p className="mt-1 text-sm text-stone-500">If something in your room needs fixing, send it to the owner here.</p>
        </div>
      )}

      <ul className="space-y-4">
        {complaints.map((c) => {
          const expanded = openId === c.id;
          const latest = c.updates.at(-1);
          return (
            <li key={c.id} className="rounded-lg border border-stone-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-medium">{c.title}</h2>
                <ComplaintBadge status={c.status} />
              </div>
              <p className="mt-1 text-xs text-stone-500">
                {c.flatName}, {c.roomName}, {categoryLabels[c.category]}, sent {formatDateTime(c.createdAt)}
              </p>
              <p className="mt-3 whitespace-pre-line text-sm text-stone-700">{c.description}</p>

              {latest?.note && !expanded && (
                <p className="mt-3 rounded bg-stone-50 p-3 text-sm text-stone-700">
                  <span className="font-medium">Owner update:</span> {latest.note}
                </p>
              )}

              <button onClick={() => setOpenId(expanded ? null : c.id)} aria-expanded={expanded} className="mt-3 text-sm text-teal-800 hover:underline">
                {expanded ? "Hide progress" : "View progress"}
              </button>
              {expanded && (
                <div className="mt-3">
                  <ComplaintTimeline complaint={c} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}