import { Link } from "react-router";
import type { RentReminder } from "../api/types";
import { formatDate, formatMonth, money } from "../lib/format";
import NotificationShell from "./NotificationShell";

export default function NotificationBell({ reminders, loading }: { reminders: RentReminder[]; loading: boolean }) {
  return (
    <NotificationShell count={reminders.length} loading={loading} emptyText="No reminders. Your rent is paid up.">
      {(close) => (
        <ul className="space-y-2">
          {reminders.map((r) => {
            const overdue = r.level === "overdue";
            return (
              <li key={r.id} className={`rounded border p-3 text-sm ${overdue ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}`}>
                <p className="font-medium">{overdue ? "Rent overdue" : "Rent due soon"}, {r.roomName}</p>
                <p className="mt-0.5">
                  {formatMonth(`${r.month}-01`)}: {money(r.pending)} left to pay. {overdue ? "It was due on" : "Please pay by"} {formatDate(r.dueDate)}.
                </p>
                <Link to={`/tenant/payments?room=${r.tenancyId}`} onClick={close} className="mt-1 inline-block font-medium underline">
                  View payments
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </NotificationShell>
  );
}