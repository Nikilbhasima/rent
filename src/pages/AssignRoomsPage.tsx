import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api } from "../api/api";
import type { RoomOverview } from "../api/types";
import { useAction } from "../hooks/useAction";
import { useAsync } from "../hooks/useAsync";
import { money, today } from "../lib/format";
import { field, primaryBtn } from "../lib/ui";

export default function AssignRoomsPage() {
  const [params, setParams] = useSearchParams();
  const houses = useAsync(() => api.getHouses(), []);
  const tenants = useAsync(() => api.getTenants(), []);
  const rooms = useAsync(() => api.getRoomsOverview(), []);
  const [pickedHouseId, setPickedHouseId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, string>>({}); // roomId -> advance text
  const [startDate, setStartDate] = useState(today());
  const [done, setDone] = useState<string | null>(null);
  const { busy, error, run } = useAction();

  const tenantParam = params.get("tenant");
  const activeTenants = (tenants.data ?? []).filter((t) => t.active);
  const linked = activeTenants.find((t) => t.id === tenantParam);

  // The house is the one picked here. If the owner arrived from a tenant who already lives in a house, that house.
  // Otherwise the first house.
  const house = houses.data?.find((h) => h.id === (pickedHouseId ?? linked?.rooms[0]?.houseId)) ?? houses.data?.[0];

  // A tenant can rent in only one house, so only tenants with no room yet, or already living in this house, can be chosen.
  const eligible = activeTenants.filter((t) => t.rooms.length === 0 || t.rooms[0].houseId === house?.id);
  const tenant = eligible.find((t) => t.id === tenantParam);

  const allRooms = rooms.data ?? [];
  const vacantIn = (houseId: string) => allRooms.filter((r) => r.houseId === houseId && r.status === "vacant").length;
  const vacant = allRooms.filter((r) => r.houseId === house?.id && r.status === "vacant");
  const chosen = vacant.filter((r) => r.id in selected);
  const totalRent = chosen.reduce((sum, r) => sum + r.monthlyRent, 0);

  // Vacant rooms of this house, grouped by flat.
  const groups = new Map<string, { label: string; rooms: RoomOverview[] }>();
  for (const r of vacant) {
    const g = groups.get(r.flatId) ?? { label: r.flatName, rooms: [] };
    g.rooms.push(r);
    groups.set(r.flatId, g);
  }

  function selectHouse(id: string) {
    setPickedHouseId(id);
    setSelected({}); // never assign rooms that are no longer on screen
    setDone(null);
    // A tenant who lives in another house cannot be assigned here, so clear them.
    if (linked && linked.rooms.length > 0 && linked.rooms[0].houseId !== id) setParams({}, { replace: true });
  }

  function toggle(roomId: string) {
    setDone(null);
    setSelected((prev) => {
      const next = { ...prev };
      if (roomId in next) delete next[roomId];
      else next[roomId] = "";
      return next;
    });
  }

  function submit() {
    if (!tenant || !house) return;
    const name = tenant.fullName ?? tenant.phone;
    void run(async () => {
      const count = await api.assignRooms(
        tenant.id,
        startDate,
        chosen.map((r) => ({ roomId: r.id, advancePaid: selected[r.id] === "" ? 0 : Number(selected[r.id]) })),
      );
      await Promise.all([tenants.reload(), rooms.reload(), houses.reload()]);
      setSelected({});
      setDone(`${count} ${count === 1 ? "room" : "rooms"} in ${house.name} assigned to ${name}.`);
    });
  }

  const loadError = houses.error ?? tenants.error ?? rooms.error;
  const loading = (!houses.data || !tenants.data || !rooms.data) && !loadError;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Assign rooms</h1>
        <p className="text-sm text-stone-600">Choose a house, then a tenant, then tick one or more vacant rooms. One tenant can have many rooms, all in one house.</p>
      </div>

      {loadError && <p role="alert" className="text-red-700">{loadError}</p>}
      {loading && <p className="text-stone-500">Loading...</p>}
      {houses.data?.length === 0 && (
        <p className="text-stone-600">
          There are no houses yet. <Link to="/add" className="text-teal-800 underline">Add a house</Link> first.
        </p>
      )}

      {houses.data && houses.data.length > 0 && rooms.data && (
        <div className="rounded-lg border border-stone-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-medium">1. House</h2>
          <div role="group" aria-label="Choose a house" className="flex flex-wrap gap-2">
            {houses.data.map((h) => {
              const active = h.id === house?.id;
              const count = vacantIn(h.id);
              return (
                <button
                  key={h.id}
                  onClick={() => selectHouse(h.id)}
                  aria-pressed={active}
                  className={`rounded-md border px-4 py-2 text-left text-sm ${active ? "border-teal-700 bg-teal-50 text-teal-900" : "border-stone-300 bg-white hover:bg-stone-100"}`}
                >
                  <span className="block font-medium">{h.name}</span>
                  <span className="block text-xs text-stone-500">{count} vacant {count === 1 ? "room" : "rooms"}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {house && tenants.data && (
        <div className="rounded-lg border border-stone-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-medium">2. Tenant</h2>
          {eligible.length === 0 ? (
            <p className="text-sm text-stone-600">
              No tenant can rent in {house.name} right now. Active tenants who have no room, or already live in this house, are listed here.{" "}
              <Link to="/tenants" className="text-teal-800 underline">Create or activate a tenant account</Link>.
            </p>
          ) : (
            <>
              <label className="block max-w-md text-sm">
                Tenant
                <select
                  value={tenant?.id ?? ""}
                  onChange={(e) => {
                    setDone(null);
                    setParams(e.target.value ? { tenant: e.target.value } : {}, { replace: true });
                  }}
                  className={field}
                >
                  <option value="">Choose a tenant</option>
                  {eligible.map((t) => (
                    <option key={t.id} value={t.id}>
                      {`${t.fullName ?? "Name not added yet"}, ${t.phone}${t.rooms.length > 0 ? " (already in this house)" : " (no room yet)"}`}
                    </option>
                  ))}
                </select>
              </label>
              {tenant && (
                <p className="mt-3 text-sm text-stone-700">
                  {tenant.rooms.length === 0
                    ? "This tenant has no room yet."
                    : `Currently has ${tenant.rooms.length} ${tenant.rooms.length === 1 ? "room" : "rooms"} in ${house.name}: ${tenant.rooms.map((r) => `${r.flatName}, ${r.name}`).join("; ")}.`}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {house && rooms.data && (
        <div className="rounded-lg border border-stone-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-medium">3. Rooms in {house.name}</h2>

          {vacant.length === 0 ? (
            <p className="text-sm text-stone-600">
              There are no vacant rooms in {house.name}. <Link to="/add" className="text-teal-800 underline">Add a room</Link> or choose another house.
            </p>
          ) : (
            <>
              <label className="mb-4 block max-w-xs text-sm">
                Move-in date (same for all selected rooms)
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={field} />
              </label>

              <div className="space-y-4">
                {[...groups.entries()].map(([flatId, g]) => (
                  <div key={flatId} className="rounded border border-stone-200">
                    <p className="border-b border-stone-200 bg-stone-50 px-4 py-2 text-sm font-medium">{g.label}</p>
                    <ul>
                      {g.rooms.map((r) => {
                        const checked = r.id in selected;
                        return (
                          <li key={r.id} className="flex flex-wrap items-center gap-3 border-b border-stone-100 px-4 py-3 last:border-b-0">
                            <label className="flex min-w-48 flex-1 cursor-pointer items-center gap-3">
                              <input type="checkbox" checked={checked} onChange={() => toggle(r.id)} className="h-4 w-4 accent-teal-700" />
                              <span>{r.name}</span>
                              <span className="text-sm text-stone-500">{money(r.monthlyRent)} per month</span>
                            </label>
                            {checked && (
                              <label className="flex items-center gap-2 text-sm">
                                Advance (Rs., optional)
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  inputMode="decimal"
                                  value={selected[r.id]}
                                  onChange={(e) => setSelected((prev) => ({ ...prev, [r.id]: e.target.value }))}
                                  className="w-32 rounded-md border border-stone-300 px-3 py-1.5 text-sm focus:border-teal-700 focus:outline-none"
                                />
                              </label>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4">
                <button onClick={submit} disabled={busy || !tenant || chosen.length === 0} className={primaryBtn}>
                  {busy
                    ? "Assigning..."
                    : !tenant
                      ? "Choose a tenant first"
                      : chosen.length === 0
                        ? "Select rooms to assign"
                        : `Assign ${chosen.length} ${chosen.length === 1 ? "room" : "rooms"}`}
                </button>
                {chosen.length > 0 && <p className="text-sm text-stone-600">Total monthly rent: {money(totalRent)}</p>}
              </div>
            </>
          )}

          {done && <p role="status" className="mt-3 text-sm text-teal-800">{done}</p>}
          {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        </div>
      )}
    </section>
  );
}