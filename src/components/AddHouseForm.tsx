import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { api } from "../api/api";
import type { HouseSummary } from "../api/types";
import { useAction } from "../hooks/useAction";
import { field, primaryBtn } from "../lib/ui";

export default function AddHouseForm({ houses, onAdded }: { houses: HouseSummary[]; onAdded: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const { busy, error, run } = useAction();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    void run(async () => {
      const house = await api.addHouse(name, address);
      await onAdded();
      setName("");
      setAddress("");
      setMessage(`${house.name} added. Add its flats in the next section.`);
    });
  }

  return (
    <form onSubmit={onSubmit} className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="mb-3 text-lg font-medium">Add a house</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block w-60 text-sm">
          House name
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Green View House" className={field} />
        </label>
        <label className="block w-72 text-sm">
          Address
          <input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Area, City" className={field} />
        </label>
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Adding..." : "Add house"}</button>
      </div>
      {message && <p role="status" className="mt-3 text-sm text-teal-800">{message}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}

      <div className="mt-5 border-t border-stone-200 pt-4">
        <h3 className="mb-2 text-sm font-medium">Your houses ({houses.length})</h3>
        {houses.length === 0 ? (
          <p className="text-sm text-stone-500">You have not added any houses yet.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {houses.map((h) => (
              <li key={h.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 text-sm">
                <span>
                  <Link to={`/houses/${h.id}`} className="font-medium text-teal-800 hover:underline">{h.name}</Link>
                  <span className="ml-2 text-stone-500">{h.address}</span>
                </span>
                <span className="text-stone-600">
                  {h.flatCount} {h.flatCount === 1 ? "flat" : "flats"}, {h.roomCount} {h.roomCount === 1 ? "room" : "rooms"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </form>
  );
}