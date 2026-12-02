import { useState } from "react";
import { useOutletContext } from "react-router";
import { api } from "../api/api";
import type { TenantOutletContext } from "../api/types";
import MyRoomView from "../components/MyRoomView";
import ReminderList from "../components/ReminderList";
import { useAsync } from "../hooks/useAsync";

export default function TenantHomePage() {
  const { tenantId, reminders, remindersLoading } = useOutletContext<TenantOutletContext>();
  const rooms = useAsync(() => api.getMyRooms(tenantId), [tenantId]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const room = rooms.data?.find((r) => r.tenancyId === selectedId) ?? rooms.data?.[0];

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">{rooms.data && rooms.data.length > 1 ? "My rooms" : "My room"}</h1>
        {room && <p className="text-sm text-stone-600">{room.houseName}</p>}
      </div>

      <ReminderList reminders={reminders} loading={remindersLoading} />

      {rooms.error && <p role="alert" className="text-red-700">{rooms.error}</p>}
      {rooms.loading && !rooms.data && <p className="text-stone-500">Loading your room...</p>}
      {rooms.data?.length === 0 && (
        <p className="rounded border border-stone-200 bg-white p-4 text-sm text-stone-600">
          No room has been assigned to you yet. Please contact the owner.
        </p>
      )}

      {rooms.data && rooms.data.length > 1 && (
        <div role="tablist" className="flex flex-wrap gap-2">
          {rooms.data.map((r) => (
            <button
              key={r.tenancyId}
              role="tab"
              aria-selected={room?.tenancyId === r.tenancyId}
              onClick={() => setSelectedId(r.tenancyId)}
              className={`rounded-md border px-3 py-1.5 text-sm ${room?.tenancyId === r.tenancyId ? "border-teal-700 bg-teal-50 font-medium text-teal-800" : "border-stone-300 bg-white hover:bg-stone-100"}`}
            >
              {r.flatName}, {r.roomName}
            </button>
          ))}
        </div>
      )}

      {room && <MyRoomView key={room.tenancyId} tenantId={tenantId} room={room} />}
    </section>
  );
}