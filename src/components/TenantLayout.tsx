import { NavLink, Outlet, useSearchParams } from "react-router";
import { api } from "../api/api";
import type { MyRoom, RentReminder, RuleStatus, TenantOutletContext } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { useAsync } from "../hooks/useAsync";
import NotificationBell from "./NotificationBell";
import ProfileMenu from "./ProfileMenu";

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "font-medium text-teal-800" : "text-stone-600 hover:text-stone-900";

export default function TenantLayout() {
  const { session, logout } = useAuth();
  const [params, setParams] = useSearchParams();
  const tenantId = session?.tenantId ?? "";
  const locked = session?.mustChangePassword ?? false; // must set a new password first

  const reminders = useAsync(
    () => (locked ? Promise.resolve<RentReminder[]>([]) : api.getMyReminders(tenantId)),
    [tenantId, locked],
  );
  const rooms = useAsync(
    () => (locked ? Promise.resolve<MyRoom[]>([]) : api.getMyRooms(tenantId)),
    [tenantId, locked],
  );
    const rulesStatus = useAsync(
    () => (locked ? Promise.resolve<RuleStatus | null>(null) : api.getMyRulesStatus(tenantId)),
    [tenantId, locked],
  );
  const reviewRules = rulesStatus.data === "not_accepted" || rulesStatus.data === "outdated";

  const roomList = rooms.data ?? [];
  const selected = roomList.find((r) => r.tenancyId === params.get("room")) ?? roomList[0];
  // Keeps the chosen room when moving between My room and Payments.
  const search = roomList.length > 1 && selected ? `?room=${selected.tenancyId}` : "";

  const context: TenantOutletContext = {
    tenantId,
    rooms: roomList,
    roomsLoading: rooms.loading && !rooms.data,
    roomsError: rooms.error,
    selectedRoom: selected,
    selectRoom: (id) => setParams({ room: id }, { replace: true }),
    refreshRules: rulesStatus.reload,
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2">
          <span className="font-semibold text-teal-800">Rental Manager</span>

          {!locked && (
            <nav className="flex items-center gap-x-5 text-sm">
              <NavLink to={{ pathname: "/tenant", search }} end className={navClass}>
                {roomList.length > 1 ? "My rooms" : "My room"}
              </NavLink>
              <NavLink to={{ pathname: "/tenant/payments", search }} className={navClass}>Payments</NavLink>
              <NavLink to="/tenant/members" className={navClass}>Members</NavLink>
              <NavLink to="/tenant/complaints" className={navClass}>Complaints</NavLink>
                            <NavLink to="/tenant/rules" className={navClass}>
                Rules
                {reviewRules && <span className="ml-1.5 rounded-full bg-red-700 px-2 py-0.5 text-xs font-medium text-white">Review</span>}
              </NavLink>
            </nav>
          )}

          <div className="flex items-center gap-2">
            {!locked && <NotificationBell reminders={reminders.data ?? []} loading={reminders.loading && !reminders.data} />}
            <ProfileMenu name={session?.displayName ?? "Tenant"} subtitle="Tenant account" locked={locked} onLogout={logout} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <Outlet context={context} />
      </main>
    </div>
  );
}