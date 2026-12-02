import { useMemo, useState } from "react";
import { api } from "../api/api";
import type { RoomOverview } from "../api/types";
import StatusBadge from "../components/StatusBadge";
import { useAction } from "../hooks/useAction";
import { useAsync } from "../hooks/useAsync";
import { money } from "../lib/format";
import { field, primaryBtn, secondaryBtn } from "../lib/ui";

export default function PricesPage() {
  const houses = useAsync(() => api.getHouses(), []);
  const rooms = useAsync(() => api.getRoomsOverview(), []);
  const [houseId, setHouseId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [price, setPrice] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const { busy, error, run } = useAction();

  const house = houses.data?.find((h) => h.id === houseId) ?? houses.data?.[0];
  const houseRooms = useMemo(() => (rooms.data ?? []).filter((r) => r.houseId === house?.id), [rooms.data, house?.id]);
  const ids = houseRooms.map((r) => r.id);
  const chosen = ids.filter((id) => selected.has(id));

  // Group this house's rooms by flat.
  const groups = useMemo(() => {
    const map = new Map<string, { label: string; rooms: RoomOverview[] }>();
    for (const r of houseRooms) {
      const g = map.get(r.flatId) ?? { label: r.flatName, rooms: [] };
      g.rooms.push(r);
      map.set(r.flatId, g);
    }
    return [...map.entries()];
  }, [houseRooms]);

  function selectHouse(id: string) {
    setHouseId(id);
    setSelected(new Set()); // never update rooms that are no longer on screen
    setDone(null);
  }

  function toggleMany(list: string[]) {
    setDone(null);
    setSelected((prev) => {
      const next = new Set(prev);
      const allSelected = list.every((id) => next.has(id));
      list.forEach((id) => (allSelected ? next.delete(id) : next.add(id)));
      return next;
    });
  }

  const loadError = houses.error ?? rooms.error;

  return (
    <section>
      <h1 className="mb-1 text-2xl font-semibold">Room prices</h1>
      <p className="mb-4 text-sm text-stone-600">
        Choose a house, select its rooms, enter one new monthly price, and update them together. Past months keep their old rent. This month changes only if the tenant has not paid anything on it yet.
      </p>

      {loadError && <p role="alert" className="text-red-700">{loadError}</p>}
      {((houses.loading && !houses.data) || (rooms.loading && !rooms.data)) && <p className="text-stone-500">Loading...</p>}
      {houses.data?.length === 0 && <p className="text-stone-500">No houses yet. Add a house first.</p>}

      {houses.data && houses.data.length > 0 && (
        <div role="group" aria-label="Choose a house" className="mb-5 flex flex-wrap gap-2">
          {houses.data.map((h) => {
            const active = h.id === house?.id;
            return (
              <button
                key={h.id}
                onClick={() => selectHouse(h.id)}
                aria-pressed={active}
                className={`rounded-md border px-4 py-2 text-left text-sm ${active ? "border-teal-700 bg-teal-50 text-teal-900" : "border-stone-300 bg-white hover:bg-stone-100"}`}
              >
                <span className="block font-medium">{h.name}</span>
                <span className="block text-xs text-stone-500">{h.roomCount} {h.roomCount === 1 ? "room" : "rooms"}</span>
              </button>
            );
          })}
        </div>
      )}

      {house && rooms.data && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                const { changed, unchanged } = await api.updateRoomPrices(chosen, Number(price));
                await rooms.reload();
                setDone(
                  `Price set to ${money(Number(price))} for ${changed} ${changed === 1 ? "room" : "rooms"} in ${house.name}.` +
                    (unchanged > 0 ? ` ${unchanged} already had this price.` : ""),
                );
                setSelected(new Set());
                setPrice("");
              });
            }}
            className="sticky top-16 z-10 mb-6 rounded-lg border border-stone-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-end gap-3">
              <label className="block w-44 text-sm">
                New monthly price (Rs.)
                <input type="number" required min="0" step="any" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={field} />
              </label>
              <button type="submit" disabled={busy || chosen.length === 0} className={primaryBtn}>
                {busy ? "Updating..." : chosen.length === 0 ? "Select rooms to update" : `Update ${chosen.length} ${chosen.length === 1 ? "room" : "rooms"}`}
              </button>
              {ids.length > 0 && (
                <button type="button" onClick={() => toggleMany(ids)} className={secondaryBtn}>
                  {chosen.length === ids.length ? "Clear selection" : `Select all rooms in ${house.name}`}
                </button>
              )}
            </div>
            {done && <p role="status" className="mt-3 text-sm text-teal-800">{done}</p>}
            {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
          </form>

          <p className="mb-3 text-sm text-stone-600">{house.name}, {house.address}</p>
          {ids.length === 0 && <p className="text-stone-500">This house has no rooms yet. Add a room first.</p>}

          <div className="space-y-5">
            {groups.map(([flatId, g]) => {
              const flatIds = g.rooms.map((r) => r.id);
              return (
                <div key={flatId} className="rounded-lg border border-stone-200 bg-white">
                  <label className="flex cursor-pointer items-center gap-3 border-b border-stone-200 bg-stone-50 px-4 py-3">
                    <input type="checkbox" checked={flatIds.every((id) => selected.has(id))} onChange={() => toggleMany(flatIds)} className="h-4 w-4 accent-teal-700" />
                    <span className="font-medium">{g.label}</span>
                    <span className="text-xs text-stone-500">{flatIds.length} {flatIds.length === 1 ? "room" : "rooms"}</span>
                  </label>
                  <ul>
                    {g.rooms.map((r) => (
                      <li key={r.id} className="border-b border-stone-100 last:border-b-0">
                        <label className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-stone-50">
                          <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggleMany([r.id])} className="h-4 w-4 accent-teal-700" />
                          <span className="flex-1">{r.name}</span>
                          <StatusBadge status={r.status} />
                          <span className="w-28 text-right text-sm font-medium">{money(r.monthlyRent)}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}