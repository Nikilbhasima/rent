import type { Room } from "../api/types";
import StatusBadge from "./StatusBadge";

export default function RoomCard({ room, onOpen }: { room: Room; onOpen: () => void }) {
  const cover = room.photos[0];
  return (
    <button
      onClick={onOpen}
      className="overflow-hidden rounded-lg border border-stone-200 bg-white text-left transition hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-teal-700"
    >
      {cover ? (
        <img src={cover} alt={`${room.name} cover`} loading="lazy" className="aspect-[3/2] w-full object-cover" />
      ) : (
        <div className="flex aspect-[3/2] items-center justify-center bg-stone-100 text-sm text-stone-500">No photos yet</div>
      )}
      <div className="space-y-1 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-medium">{room.name}</h3>
          <StatusBadge status={room.status} />
        </div>
        <p className="text-sm text-stone-600">Rs. {room.monthlyRent.toLocaleString()} per month</p>
        <p className="text-xs text-stone-500">
          {room.tenant ? `Tenant: ${room.tenant.fullName}` : `${room.photos.length} ${room.photos.length === 1 ? "photo" : "photos"}`}
        </p>
      </div>
    </button>
  );
}