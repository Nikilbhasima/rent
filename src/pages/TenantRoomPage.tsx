import { useOutletContext } from "react-router";
import type { TenantOutletContext } from "../api/types";
import RoomDetails from "../components/RoomDetails";
import RoomSwitcher from "../components/RoomSwitcher";
import { money } from "../lib/format";

export default function TenantRoomPage() {
  const { tenantId, rooms, roomsLoading, roomsError, selectedRoom, selectRoom } = useOutletContext<TenantOutletContext>();
  const totalRent = rooms.reduce((sum, r) => sum + r.monthlyRent, 0);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{rooms.length > 1 ? "My rooms" : "My room"}</h1>
        {rooms.length === 1 && <p className="text-sm text-stone-600">{rooms[0].houseName}</p>}
        {rooms.length > 1 && (
          <p className="text-sm text-stone-600">
            You rent {rooms.length} rooms in {rooms[0].houseName}. Total rent: {money(totalRent)} per month.
          </p>
        )}
      </div>

      {roomsError && <p role="alert" className="text-red-700">{roomsError}</p>}
      {roomsLoading && <p className="text-stone-500">Loading your room...</p>}
      {!roomsLoading && !roomsError && rooms.length === 0 && (
        <p className="rounded border border-stone-200 bg-white p-4 text-sm text-stone-600">
          No room has been assigned to you yet. Please contact the owner.
        </p>
      )}

      <RoomSwitcher rooms={rooms} selectedId={selectedRoom?.tenancyId} onSelect={selectRoom} />
      {selectedRoom && <RoomDetails key={selectedRoom.tenancyId} tenantId={tenantId} room={selectedRoom} />}
    </section>
  );
}