import { Link } from "react-router";
import type { OwnerNotification } from "../api/types";
import NotificationShell from "./NotificationShell";

export default function OwnerNotificationBell({ items, loading }: { items: OwnerNotification[]; loading: boolean }) {
  return (
    <NotificationShell count={items.length} loading={loading} emptyText="Nothing needs your attention right now.">
      {(close) => (
        <ul className="space-y-2">
          {items.map((n) => {
            const rent = n.kind === "rent";
            return (
              <li key={n.id} className={`rounded border p-3 text-sm ${rent ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}`}>
                <p className="font-medium">{n.title}</p>
                <p className="mt-0.5">{n.detail}</p>
                <Link to={n.link} onClick={close} className="mt-1 inline-block font-medium underline">
                  {rent ? "View room" : "View complaints"}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </NotificationShell>
  );
}