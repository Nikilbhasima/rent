import type { RentReminder } from "../api/types";
import { formatDate, formatMonth, money } from "../lib/format";

export default function ReminderList({ reminders, loading }: { reminders: RentReminder[]; loading: boolean }) {
  if (loading) return <p className="text-sm text-stone-500">Checking your reminders...</p>;

  if (reminders.length === 0) {
    return <div className="rounded border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">No rent reminders. Your rent is paid up.</div>;
  }

  return (
    <section aria-labelledby="reminders-title">
      <h2 id="reminders-title" className="mb-2 text-lg font-medium">Rent reminders</h2>
      <ul className="space-y-2">
        {reminders.map((r) => {
          const overdue = r.level === "overdue";
          return (
            <li key={r.id} className={`rounded border p-3 text-sm ${overdue ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}`}>
              <p className="font-medium">
                {overdue ? "Overdue: " : "Due soon: "}
                rent for {formatMonth(`${r.month}-01`)}, {r.roomName}
              </p>
              <p>
                {money(r.pending)} to pay. {overdue ? "It was due on" : "Please pay by"} {formatDate(r.dueDate)}.
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}