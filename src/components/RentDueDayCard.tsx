import { useState, type FormEvent } from "react";
import { api } from "../api/api";
import type { House } from "../api/types";
import { useAction } from "../hooks/useAction";
import { ordinal } from "../lib/format";
import { field, primaryBtn } from "../lib/ui";

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

// Give this component key={house.id} so its state starts fresh for each house.
export default function RentDueDayCard({ house, onSaved }: { house: House; onSaved: () => Promise<void> }) {
  const [day, setDay] = useState(String(house.rentDueDay));
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();
  const unchanged = Number(day) === house.rentDueDay;

  function submit(e: FormEvent) {
    e.preventDefault();
    setSaved(false);
    void run(async () => {
      await api.updateRentDueDay(house.id, Number(day));
      await onSaved();
      setSaved(true);
    });
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="text-lg font-medium">Rent due date</h2>
      <p className="mb-3 mt-1 text-sm text-stone-600">
        Rent is due on the {ordinal(house.rentDueDay)} of every month in {house.name}. Tenants see this as rule 1, and the rent reminders and overdue notices use the same date.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block w-44 text-sm">
          Due on day
          <select value={day} onChange={(e) => { setDay(e.target.value); setSaved(false); }} className={field}>
            {DAYS.map((d) => (
              <option key={d} value={d}>{ordinal(d)} of the month</option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={busy || unchanged} className={primaryBtn}>{busy ? "Saving..." : "Save date"}</button>
      </div>
      <p className="mt-2 text-xs text-stone-500">Only days 1 to 28 are offered, so the date exists in every month. Changing it asks the tenants in this house to accept the rules again.</p>
      {saved && <p role="status" className="mt-2 text-sm text-teal-800">Rent is now due on the {ordinal(house.rentDueDay)}.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </form>
  );
}