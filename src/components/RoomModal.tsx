import { useEffect, useState } from "react";
import { api } from "../api/api";
import type { Room, Tenancy, Tenant } from "../api/types";
import { useAction } from "../hooks/useAction";
import { useAsync } from "../hooks/useAsync";
import { formatDate, money } from "../lib/format";
import PaymentsTab from "./PaymentsTab";
import PriceHistory from "./PriceHistory";
import StatusBadge from "./StatusBadge";
import RoomPaymentHistory from "./RoomPaymentHistory";

type Tab = "details" | "payments" | "roomPayments" | "prices" | "history";

const field =
  "mt-1 block w-40 rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/30";

function PriceSection({ room, onChanged }: { room: Room; onChanged: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState("");
  const { busy, error, run } = useAction();

  return (
    <section className="mb-4 rounded border border-stone-200 bg-stone-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium">Monthly room price</h3>
          <p className="text-lg font-semibold">{money(room.monthlyRent)}</p>
        </div>
        {!editing && (
          <button
            onClick={() => {
              setAmount(String(room.monthlyRent));
              setEditing(true);
            }}
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm hover:bg-stone-100"
          >
            Change price
          </button>
        )}
      </div>

      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await api.updateRoomPrice(room.id, Number(amount));
              await onChanged();
              setEditing(false);
            });
          }}
          className="mt-3 flex flex-wrap items-end gap-3"
        >
          <label className="block text-sm">
            New price (Rs.)
            <input type="number" required min="0" step="any" inputMode="decimal" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} className={field} />
          </label>
          <button type="submit" disabled={busy} className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60">
            Save price
          </button>
          <button type="button" onClick={() => setEditing(false)} className="px-2 py-2 text-sm text-stone-600 hover:text-stone-900">
            Cancel
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}

      <p className="mt-2 text-xs text-stone-500">
        Rent due each month is created from this price. A new price applies to future months, and to this month if nothing has been paid on it yet. Past months do not change. Every change is saved in the Price history tab.
      </p>
    </section>
  );
}

function TenantDetails({ tenant, monthlyRent }: { tenant: Tenant; monthlyRent: number }) {
  const [showCard, setShowCard] = useState(false);

  const rows: [string, string][] = [
    ["Full name", tenant.fullName],
    ["Phone", tenant.phone],
    ["Email", tenant.email],
    ["Moved in", formatDate(tenant.moveInDate)],
    ["Monthly rent", money(monthlyRent)],
    ["Advance paid", tenant.advancePaid > 0 ? money(tenant.advancePaid) : "No advance"],
  ];

  return (
    <div className="mt-4 border-t border-stone-200 pt-4">
      <h3 className="mb-3 font-medium">Current tenant</h3>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-stone-500">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {tenant.citizenshipCardUrl ? (
        <>
          <button onClick={() => setShowCard((v) => !v)} className="mt-4 text-sm text-teal-800 hover:underline">
            {showCard ? "Hide citizenship card" : "Show citizenship card"}
          </button>
          {showCard && (
            <img src={tenant.citizenshipCardUrl} alt={`Citizenship card of ${tenant.fullName}`} className="mt-2 max-h-64 rounded border border-stone-200" />
          )}
        </>
      ) : (
        <p className="mt-4 text-sm text-stone-500">Citizenship card not uploaded yet.</p>
      )}
    </div>
  );
}

function PastTenants({ tenancies }: { tenancies: Tenancy[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (tenancies.length === 0) return <p className="text-sm text-stone-500">No one has rented this room before.</p>;

  return (
    <ul className="space-y-3">
      {tenancies.map((t) => {
        const open = openId === t.id;
        return (
          <li key={t.id} className="rounded border border-stone-200 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-medium">{t.tenantName}</h3>
                <p className="text-sm text-stone-600">{t.phone}, {t.email}</p>
              </div>
              <p className="text-sm text-stone-600">
                {formatDate(t.startDate)} to {t.endDate ? formatDate(t.endDate) : "now"}
              </p>
            </div>
            <button onClick={() => setOpenId(open ? null : t.id)} aria-expanded={open} className="mt-2 text-sm text-teal-800 hover:underline">
              {open ? "Hide payments" : "View payments"}
            </button>
            {open && (
              <div className="mt-3">
                <PaymentsTab tenancyId={t.id} readOnly />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

interface Props {
  room: Room;
  onClose: () => void;
  onRoomChanged: () => Promise<void>;
}

export default function RoomModal({ room, onClose, onRoomChanged }: Props) {
  const [tab, setTab] = useState<Tab>("details");
  const [index, setIndex] = useState(0);
  const tenancies = useAsync(() => api.getTenancies(room.id), [room.id]);
  // Loads again whenever the price changes, so a new price shows up in the history straight away.
  const history = useAsync(() => api.getPriceHistory(room.id), [room.id, room.monthlyRent]);
  const current = tenancies.data?.find((t) => t.endDate === null);
  const past = tenancies.data?.filter((t) => t.endDate !== null) ?? [];
  const total = room.photos.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (tab !== "details") return;
      if (e.target instanceof HTMLInputElement) return; // do not change photos while typing
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, total - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, total, tab]);

  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: "details", label: "Details", show: true },
    { id: "payments", label: "Current payments", show: room.status === "rented" },
    { id: "prices", label: "Price history", show: true },
    { id: "history", label: tenancies.data ? `Past tenants (${past.length})` : "Past tenants", show: true },
    { id: "roomPayments", label: "Payment history", show: true },
  ];

  return (
    <div role="dialog" aria-modal="true" aria-label={`${room.name} details`} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg bg-white p-4" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="font-semibold">{room.name}</h2>
            <StatusBadge status={room.status} />
          </div>
          <button onClick={onClose} className="text-sm text-stone-600 hover:text-stone-900">Close</button>
        </div>

        <div role="tablist" className="mb-4 flex flex-wrap gap-x-4 border-b border-stone-200">
          {tabs.filter((t) => t.show).map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`-mb-px border-b-2 pb-2 text-sm font-medium ${tab === t.id ? "border-teal-700 text-teal-800" : "border-transparent text-stone-600 hover:text-stone-900"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "details" && (
          <>
            <PriceSection room={room} onChanged={onRoomChanged} />
            {room.description && <p className="mb-4 whitespace-pre-line text-sm text-stone-700">{room.description}</p>}
            {total === 0 ? (
              <div className="flex aspect-[3/2] items-center justify-center rounded bg-stone-100 text-stone-500">No photos have been added to this room.</div>
            ) : (
              <>
                <img src={room.photos[index]} alt={`${room.name}, photo ${index + 1} of ${total}`} className="aspect-[3/2] w-full rounded object-cover" />
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {room.photos.map((src, i) => (
                    <button key={src} onClick={() => setIndex(i)} aria-label={`Show photo ${i + 1}`} className={`shrink-0 overflow-hidden rounded border-2 ${i === index ? "border-teal-700" : "border-transparent"}`}>
                      <img src={src} alt="" className="h-14 w-20 object-cover" />
                    </button>
                  ))}
                </div>
              </>
            )}
            {room.status === "rented" && room.tenant && <TenantDetails tenant={room.tenant} monthlyRent={room.monthlyRent} />}
          </>
        )}

        {tab === "payments" && (
          <>
            {tenancies.loading && !tenancies.data && <p className="text-sm text-stone-500">Loading...</p>}
            {tenancies.error && <p role="alert" className="text-sm text-red-700">{tenancies.error}</p>}
            {current && (
              <>
                <p className="mb-3 text-sm text-stone-600">Payments by {current.tenantName}, since {formatDate(current.startDate)}</p>
                <PaymentsTab tenancyId={current.id} monthlyRent={room.monthlyRent} />
              </>
            )}
          </>
        )}

        {tab === "roomPayments" && <RoomPaymentHistory roomId={room.id} />}
        
        {tab === "prices" && (
          <>
            {history.loading && !history.data && <p className="text-sm text-stone-500">Loading...</p>}
            {history.error && <p role="alert" className="text-sm text-red-700">{history.error}</p>}
            {history.data && <PriceHistory changes={history.data} />}
          </>
        )}

        {tab === "history" && (
          <>
            {tenancies.loading && !tenancies.data && <p className="text-sm text-stone-500">Loading...</p>}
            {tenancies.error && <p role="alert" className="text-sm text-red-700">{tenancies.error}</p>}
            {tenancies.data && <PastTenants tenancies={past} />}
          </>
        )}
      </div>
    </div>
  );
}