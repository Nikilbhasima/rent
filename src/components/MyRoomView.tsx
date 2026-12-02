import { useState } from "react";
import { api } from "../api/api";
import type { MyRoom } from "../api/types";
import { useAsync } from "../hooks/useAsync";
import { formatDate, money } from "../lib/format";
import PaymentsTab from "./PaymentsTab";
import PriceHistory from "./PriceHistory";

function Gallery({ photos, name }: { photos: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  if (photos.length === 0) return null;
  return (
    <div>
      <img src={photos[index]} alt={`${name}, photo ${index + 1} of ${photos.length}`} className="aspect-[3/2] w-full rounded object-cover" />
      {photos.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {photos.map((src, i) => (
            <button key={src} onClick={() => setIndex(i)} aria-label={`Show photo ${i + 1}`} className={`shrink-0 overflow-hidden rounded border-2 ${i === index ? "border-teal-700" : "border-transparent"}`}>
              <img src={src} alt="" className="h-12 w-16 object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyRoomView({ tenantId, room }: { tenantId: string; room: MyRoom }) {
  // Loads again when the price changes, so a new price shows up here too.
  const history = useAsync(() => api.getMyPriceHistory(tenantId, room.tenancyId), [tenantId, room.tenancyId, room.monthlyRent]);

  const rows: [string, string][] = [
    ["House", room.houseName],
    ["Address", room.houseAddress],
    ["Flat", room.flatName],
    ["Room", room.roomName],
    ["Monthly rent", money(room.monthlyRent)],
    ["Rented since", formatDate(room.startDate)],
    ["Advance paid", room.advancePaid > 0 ? money(room.advancePaid) : "No advance"],
  ];

  return (
    <div className="space-y-8">
      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="mb-3 text-lg font-medium">Room details</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <dl className="grid content-start gap-3 text-sm sm:grid-cols-2 md:grid-cols-1">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt className="text-stone-500">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <Gallery photos={room.photos} name={room.roomName} />
        </div>
        {room.description && <p className="mt-4 whitespace-pre-line text-sm text-stone-700">{room.description}</p>}
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Rent price history</h2>
        <p className="mb-3 text-sm text-stone-600">Price changes since you moved in on {formatDate(room.startDate)}.</p>
        {history.loading && !history.data && <p className="text-sm text-stone-500">Loading...</p>}
        {history.error && <p role="alert" className="text-sm text-red-700">{history.error}</p>}
        {history.data && <PriceHistory changes={history.data} initialLabel="Price when you moved in" />}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-medium">Payments and bills</h2>
        <PaymentsTab tenancyId={room.tenancyId} readOnly fetchRows={() => api.getMyPayments(tenantId, room.tenancyId)} />
      </section>
    </div>
  );
}