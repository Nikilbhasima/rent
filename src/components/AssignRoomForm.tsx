import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { api } from "../api/api";
import type { RoomOverview } from "../api/types";
import { useAction } from "../hooks/useAction";
import { money, today } from "../lib/format";
import { field, primaryBtn, secondaryBtn } from "../lib/ui";

interface Props {
  tenantId: string;
  vacantRooms: RoomOverview[];
  onDone: () => Promise<void>;
  onCancel: () => void;
}

export default function AssignRoomForm({ tenantId, vacantRooms, onDone, onCancel }: Props) {
  const [roomId, setRoomId] = useState("");
  const [startDate, setStartDate] = useState(today());
  const [advance, setAdvance] = useState("");
  const { busy, error, run } = useAction();

  if (vacantRooms.length === 0) {
    return (
      <p className="mt-3 text-sm text-stone-600">
        There are no vacant rooms. <Link to="/add" className="text-teal-800 underline">Add a room</Link> first.{" "}
        <button onClick={onCancel} className="text-stone-600 underline">Close</button>
      </p>
    );
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await api.assignRoom(tenantId, roomId, startDate, advance === "" ? 0 : Number(advance));
      await onDone();
    });
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 rounded border border-stone-200 bg-stone-50 p-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm">
          Room
          <select required value={roomId} onChange={(e) => setRoomId(e.target.value)} className={field}>
            <option value="">Choose a vacant room</option>
            {vacantRooms.map((r) => (
              <option key={r.id} value={r.id}>{`${r.houseName}, ${r.flatName}, ${r.name} (${money(r.monthlyRent)})`}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Move-in date
          <input required type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={field} />
        </label>
        <label className="block text-sm">
          Advance paid (Rs., optional)
          <input type="number" min="0" step="any" inputMode="decimal" value={advance} onChange={(e) => setAdvance(e.target.value)} className={field} />
        </label>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Assigning..." : "Assign room"}</button>
        <button type="button" onClick={onCancel} className={secondaryBtn}>Cancel</button>
      </div>
    </form>
  );
}