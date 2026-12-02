import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { api } from "../api/api";
import { useAuth } from "../auth/AuthContext";
import { useAsync } from "../hooks/useAsync";
import OwnerNotificationBell from "./OwnerNotificationBell";
import ProfileMenu from "./ProfileMenu";

// Each icon is a list of SVG path strings.
const icons = {
  houses: ["M3 21h18", "M5 21V7l7-4 7 4v14", "M9 21v-6h6v6"],
  add: ["M12 8v8", "M8 12h8", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z"],
  prices: ["M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z", "M7 7h.01"],
  tenants: ["M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2", "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M21 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
  assign: ["M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2", "M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v0H9z", "M9 14l2 2 4-4"],
  complaints: ["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"],
  menu: ["M4 6h16", "M4 12h16", "M4 18h16"],
  close: ["M6 6l12 12", "M18 6 6 18"],
  rules: ["M4 19.5A2.5 2.5 0 0 1 6.5 17H20", "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"],
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {icons[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

const groups: { label: string; items: { to: string; label: string; icon: keyof typeof icons }[] }[] = [
  {
    label: "Properties",
    items: [
      { to: "/houses", label: "Houses", icon: "houses" },
      { to: "/add", label: "Add property", icon: "add" },
      { to: "/prices", label: "Room prices", icon: "prices" },
    ],
  },
  {
    label: "Tenants",
    items: [
      { to: "/tenants", label: "Tenants", icon: "tenants" },
      { to: "/assign", label: "Assign rooms", icon: "assign" },
      { to: "/rules", label: "Rule book", icon: "rules" },
    ],
  },
  {
    label: "Support",
    items: [{ to: "/complaints", label: "Complaints", icon: "complaints" }],
  },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-teal-700 ${
    isActive ? "bg-teal-50 font-medium text-teal-900" : "text-stone-700 hover:bg-stone-100"
  }`;

export default function Layout() {
  const { session, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false); // mobile drawer
  const notifications = useAsync(() => api.getOwnerNotifications(), []);
  const { reload } = notifications;
  const firstRun = useRef(true);

  const complaintCount = (notifications.data ?? []).filter((n) => n.kind === "complaint").length;

  // Close the drawer after moving to another page.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Refresh notifications when the owner moves to another page, so the count follows what they just did.
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    void reload();
  }, [pathname, reload]);

  // And once a minute while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => void reload(), 60_000);
    return () => clearInterval(timer);
  }, [reload]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <aside
        id="sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-stone-200 bg-white transition-[transform,visibility] motion-reduce:transition-none lg:visible lg:translate-x-0 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-stone-200 px-4">
          <Link to="/houses" className="font-semibold text-teal-800">Rental Manager</Link>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded p-1.5 text-stone-600 hover:bg-stone-100 lg:hidden">
            <Icon name="close" />
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
          {groups.map((g) => (
            <div key={g.label} className="mb-5">
              <p className="mb-1 px-3 text-xs font-medium text-stone-500">{g.label}</p>
              <ul className="space-y-0.5">
                {g.items.map((item) => (
                  <li key={item.to}>
                    <NavLink to={item.to} className={linkClass}>
                      <Icon name={item.icon} />
                      <span>{item.label}</span>
                      {item.to === "/complaints" && complaintCount > 0 && (
                        <span className="ml-auto rounded-full bg-red-700 px-2 py-0.5 text-xs font-medium text-white">{complaintCount}</span>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-stone-200 bg-white px-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
              aria-controls="sidebar"
              className="rounded p-2 text-stone-600 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-teal-700 lg:hidden"
            >
              <Icon name="menu" />
            </button>
            <span className="font-semibold text-teal-800 lg:hidden">Rental Manager</span>
          </div>

          <div className="flex items-center gap-2">
            <OwnerNotificationBell items={notifications.data ?? []} loading={notifications.loading && !notifications.data} />
            <ProfileMenu name={session?.displayName ?? "Owner"} subtitle="Owner account" links={[]} onLogout={logout} />
          </div>
        </header>

        {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}

        <main className="mx-auto max-w-6xl px-4 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}