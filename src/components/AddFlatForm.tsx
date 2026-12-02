import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { api } from "../api/api";
import type { FlatSummary, HouseSummary } from "../api/types";
import { useAction } from "../hooks/useAction";
import { useAsync } from "../hooks/useAsync";
import { field, primaryBtn } from "../lib/ui";

export default function AddFlatForm({ houses, onAdded }: { houses: HouseSummary[]; onAdded: () => Promise<void> }) {
  const [houseId, setHouseId] = useState(houses.length === 1 ? houses[0].id : "");
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  const existing = useAsync(() => (houseId ? api.getFlats(houseId) : Promise.resolve<FlatSummary[]>([])), [houseId]);
  const house = houses.find((h) => h.id === houseId);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    void run(async () => {
      const flat = await api.addFlat(houseId, name);
      await Promise.all([onAdded(), existing.reload()]);
      setName("");
      setMessage(`${flat.name} added. You can add rooms to it below.`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="mb-3 text-lg font-medium">Add a flat</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block w-60 text-sm">
          House
          <select
            required
            value={houseId}
            onChange={(e) => {
              setHouseId(e.target.value);
              setMessage(null);
            }}
            className={field}
          >
            <option value="">Choose a house</option>
            {houses.map((h) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
        </label>
        <label className="block w-48 text-sm">
          Flat name
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Flat 4" className={field} />
        </label>
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Adding..." : "Add flat"}</button>
      </div>
      {message && <p role="status" className="mt-3 text-sm text-teal-800">{message}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}

      {house && (
        <div className="mt-5 border-t border-stone-200 pt-4">
          <h3 className="mb-2 text-sm font-medium">
            Flats in {house.name}
            {existing.data ? ` (${existing.data.length})` : ""}
          </h3>
          {existing.loading && !existing.data && <p className="text-sm text-stone-500">Loading flats...</p>}
          {existing.error && <p role="alert" className="text-sm text-red-700">{existing.error}</p>}
          {existing.data?.length === 0 && <p className="text-sm text-stone-500">This house has no flats yet.</p>}
          <ul className="divide-y divide-stone-100">
            {existing.data?.map((f) => (
              <li key={f.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 text-sm">
                <Link to={`/houses/${house.id}/flats/${f.id}`} className="font-medium text-teal-800 hover:underline">{f.name}</Link>
                <span className="text-stone-600">
                  {f.roomCount} {f.roomCount === 1 ? "room" : "rooms"}, {f.rentedCount} rented
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}