import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { api } from "../api/api";
import type { FlatOption, Room } from "../api/types";
import { useAction } from "../hooks/useAction";
import { useAsync } from "../hooks/useAsync";
import { money } from "../lib/format";
import { field, primaryBtn } from "../lib/ui";
import PhotoPicker from "./PhotoPicker";
import StatusBadge from "./StatusBadge";

export default function AddRoomForm({ flats, onAdded }: { flats: FlatOption[]; onAdded?: () => Promise<void> }) {
  const [flatId, setFlatId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [added, setAdded] = useState<{ room: string; flat: FlatOption } | null>(null);
  const { busy, error, run } = useAction();
  const existing = useAsync(() => (flatId ? api.getRooms(flatId) : Promise.resolve<Room[]>([])), [flatId]);
  const flat = flats.find((f) => f.id === flatId);

  // Group the flats under their house for the dropdown.
  const groups = new Map<string, { name: string; flats: FlatOption[] }>();
  flats.forEach((f) => {
    const g = groups.get(f.houseId) ?? { name: f.houseName, flats: [] };
    g.flats.push(f);
    groups.set(f.houseId, g);
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setAdded(null);
    void run(async () => {
      const room = await api.addRoom({ flatId, name, description, monthlyRent: Number(price), photos });
      await Promise.all([existing.reload(), onAdded?.()]);
      setAdded({ room: room.name, flat: flats.find((f) => f.id === flatId)! });
      // Keep the flat and price so several similar rooms can be added quickly.
      setName("");
      setDescription("");
      setPhotos([]);
    });
  }

  return (
    <form onSubmit={onSubmit} className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="mb-3 text-lg font-medium">Add a room</h2>

      {flats.length === 0 ? (
        <p className="text-sm text-stone-500">Add a flat first, then you can add rooms to it.</p>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              Flat
              <select
                required
                value={flatId}
                onChange={(e) => {
                  setFlatId(e.target.value);
                  setAdded(null);
                }}
                className={field}
              >
                <option value="">Choose a flat</option>
                {[...groups.entries()].map(([houseId, g]) => (
                  <optgroup key={houseId} label={g.name}>
                    {g.flats.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Room name
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Room 101" className={field} />
            </label>
            <label className="block text-sm">
              Monthly price (Rs.)
              <input type="number" required min="0" step="any" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={field} />
            </label>
          </div>

          <label className="block text-sm">
            Room details (optional)
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Size, floor, attached bathroom, furniture..." className={field} />
          </label>

          <div>
            <p className="mb-2 text-sm">Photos (optional). The first photo is the cover on the room card.</p>
            <PhotoPicker files={photos} onChange={setPhotos} />
          </div>

          <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Adding room..." : "Add room"}</button>
        </div>
      )}

      {added && (
        <p role="status" className="mt-3 text-sm text-teal-800">
          {added.room} added to {added.flat.houseName}, {added.flat.name}.{" "}
          <Link to={`/houses/${added.flat.houseId}/flats/${added.flat.id}`} className="underline">View rooms</Link>
        </p>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}

      {flat && (
        <div className="mt-5 border-t border-stone-200 pt-4">
          <h3 className="mb-2 text-sm font-medium">
            Rooms in {flat.houseName}, {flat.name}
            {existing.data ? ` (${existing.data.length})` : ""}
          </h3>
          {existing.loading && !existing.data && <p className="text-sm text-stone-500">Loading rooms...</p>}
          {existing.error && <p role="alert" className="text-sm text-red-700">{existing.error}</p>}
          {existing.data?.length === 0 && <p className="text-sm text-stone-500">This flat has no rooms yet.</p>}
          <ul className="divide-y divide-stone-100">
            {existing.data?.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm">
                <span className="flex items-center gap-2">
                  <span className="font-medium">{r.name}</span>
                  <StatusBadge status={r.status} />
                </span>
                <span className="text-stone-600">
                  {money(r.monthlyRent)} per month, {r.photos.length} {r.photos.length === 1 ? "photo" : "photos"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}