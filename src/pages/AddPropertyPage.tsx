import { api } from "../api/api";
import AddFlatForm from "../components/AddFlatForm";
import AddHouseForm from "../components/AddHouseForm";
import AddRoomForm from "../components/AddRoomForm";
import { useAsync } from "../hooks/useAsync";

export default function AddPropertyPage() {
  const houses = useAsync(() => api.getHouses(), []);
  const flats = useAsync(() => api.getFlatOptions(), []);

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Add house, flat or room</h1>
      {(houses.error || flats.error) && <p role="alert" className="text-red-700">{houses.error ?? flats.error}</p>}
      {(!houses.data || !flats.data) && !houses.error && !flats.error && <p className="text-stone-500">Loading...</p>}

      {houses.data && <AddHouseForm houses={houses.data} onAdded={houses.reload} />}
      {houses.data && (
        <AddFlatForm
          houses={houses.data}
          onAdded={async () => {
            await Promise.all([flats.reload(), houses.reload()]);
          }}
        />
      )}
      {flats.data && <AddRoomForm flats={flats.data} onAdded={houses.reload} />}
    </section>
  );
}