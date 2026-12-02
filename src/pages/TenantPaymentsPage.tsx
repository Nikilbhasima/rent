import { useOutletContext } from "react-router";
import { api } from "../api/api";
import type { TenantOutletContext } from "../api/types";
import PaymentsTab from "../components/PaymentsTab";
import RoomSwitcher from "../components/RoomSwitcher";

export default function TenantPaymentsPage() {
  const { tenantId, rooms, roomsLoading, roomsError, selectedRoom, selectRoom } = useOutletContext<TenantOutletContext>();

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Payments</h1>
        {selectedRoom && (
          <p className="text-sm text-stone-600">
            {selectedRoom.houseName}, {selectedRoom.flatName}, {selectedRoom.roomName}
          </p>
        )}
      </div>

      {roomsError && <p role="alert" className="text-red-700">{roomsError}</p>}
      {roomsLoading && <p className="text-stone-500">Loading...</p>}
      {!roomsLoading && !roomsError && rooms.length === 0 && (
        <p className="rounded border border-stone-200 bg-white p-4 text-sm text-stone-600">
          No room has been assigned to you yet, so there are no payments to show.
        </p>
      )}

      <RoomSwitcher rooms={rooms} selectedId={selectedRoom?.tenancyId} onSelect={selectRoom} />

      {selectedRoom && (
        <PaymentsTab
          key={selectedRoom.tenancyId}
          tenancyId={selectedRoom.tenancyId}
          readOnly
          showSummary={false}
          fetchRows={() => api.getMyPayments(tenantId, selectedRoom.tenancyId)}
        />
      )}
    </section>
  );
}