import { useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../api/api";
import RoomCard from "../components/RoomCard";
import RoomModal from "../components/RoomModal";
import { useAsync } from "../hooks/useAsync";

export default function FlatRoomsPage() {
  const { houseId = "", flatId = "" } = useParams();
  const [openRoomId, setOpenRoomId] = useState<string | null>(null);
  const house = useAsync(() => api.getHouse(houseId), [houseId]);
  const flat = useAsync(() => api.getFlat(flatId), [flatId]);
  const rooms = useAsync(() => api.getRooms(flatId), [flatId]);
  const openRoom = rooms.data?.find((r) => r.id === openRoomId);

  return (
    <section>
      <Link to={`/houses/${houseId}`} className="text-sm text-teal-800 hover:underline">
        Back to {house.data?.name ?? "house"}
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-semibold">{flat.data?.name ?? "Rooms"}</h1>

      {(flat.error || rooms.error) && <p role="alert" className="text-red-700">{flat.error ?? rooms.error}</p>}
      {rooms.loading && !rooms.data && <p className="text-stone-500">Loading rooms...</p>}
      {rooms.data?.length === 0 && <p className="text-stone-500">This flat has no rooms yet.</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rooms.data?.map((room) => (
          <RoomCard key={room.id} room={room} onOpen={() => setOpenRoomId(room.id)} />
        ))}
      </div>

      {openRoom && <RoomModal room={openRoom} onClose={() => setOpenRoomId(null)} onRoomChanged={rooms.reload} />}
    </section>
  );
}