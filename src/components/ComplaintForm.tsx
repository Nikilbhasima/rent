import { useState, type FormEvent } from "react";
import type { ComplaintCategory, ComplaintInput, MyRoom } from "../api/types";
import { useAction } from "../hooks/useAction";
import { CATEGORIES, categoryLabels } from "../lib/complaints";
import { field, primaryBtn, secondaryBtn } from "../lib/ui";

interface Props {
  rooms: MyRoom[];
  onSubmit: (input: ComplaintInput) => Promise<void>;
  onCancel: () => void;
}

export default function ComplaintForm({ rooms, onSubmit, onCancel }: Props) {
  const [tenancyId, setTenancyId] = useState(rooms.length === 1 ? rooms[0].tenancyId : "");
  const [category, setCategory] = useState<ComplaintCategory>("plumbing");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const { busy, error, run } = useAction();

  function submit(e: FormEvent) {
    e.preventDefault();
    void run(() => onSubmit({ tenancyId, category, title, description }));
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="mb-3 text-lg font-medium">Send a complaint to the owner</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        {rooms.length > 1 ? (
          <label className="block text-sm">
            Which room is it about?
            <select required value={tenancyId} onChange={(e) => setTenancyId(e.target.value)} className={field}>
              <option value="">Choose a room</option>
              {rooms.map((r) => (
                <option key={r.tenancyId} value={r.tenancyId}>{r.flatName}, {r.roomName}</option>
              ))}
            </select>
          </label>
        ) : (
          <p className="text-sm">
            <span className="block text-stone-500">Room</span>
            <span className="mt-2 block font-medium">{rooms[0].flatName}, {rooms[0].roomName}</span>
          </p>
        )}

        <label className="block text-sm">
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value as ComplaintCategory)} className={field}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{categoryLabels[c]}</option>
            ))}
          </select>
        </label>

        <label className="block text-sm sm:col-span-2">
          Title
          <input required autoFocus maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="For example: Kitchen tap is leaking" className={field} />
        </label>

        <label className="block text-sm sm:col-span-2">
          What is the problem?
          <textarea required rows={4} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Say what is wrong, where, and since when." className={field} />
          <span className="mt-1 block text-right text-xs text-stone-500">{description.length} of 1000</span>
        </label>
      </div>

      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Sending..." : "Send complaint"}</button>
        <button type="button" onClick={onCancel} className={secondaryBtn}>Cancel</button>
      </div>
    </form>
  );
}