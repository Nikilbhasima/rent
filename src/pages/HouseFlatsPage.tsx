import { Link, useParams } from "react-router";
import { api } from "../api/api";
import { useAsync } from "../hooks/useAsync";

export default function HouseFlatsPage() {
  const { houseId = "" } = useParams();
  const house = useAsync(() => api.getHouse(houseId), [houseId]);
  const flats = useAsync(() => api.getFlats(houseId), [houseId]);

  return (
    <section>
      <Link to="/houses" className="text-sm text-teal-800 hover:underline">Back to houses</Link>
      <h1 className="mt-2 text-2xl font-semibold">{house.data?.name ?? "Flats"}</h1>
      {house.data && <p className="mb-6 text-sm text-stone-600">{house.data.address}</p>}

      {(house.error || flats.error) && <p role="alert" className="text-red-700">{house.error ?? flats.error}</p>}
      {flats.loading && <p className="text-stone-500">Loading flats...</p>}
      {flats.data?.length === 0 && <p className="text-stone-500">This house has no flats yet.</p>}

      <ul className="space-y-3">
        {flats.data?.map((flat) => (
          <li key={flat.id}>
            <Link to={`/houses/${houseId}/flats/${flat.id}`} className="flex items-center justify-between rounded-lg border border-stone-200 bg-white p-5 hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-teal-700">
              <h2 className="text-lg font-medium">{flat.name}</h2>
              <p className="text-sm text-stone-600">
                {flat.roomCount} {flat.roomCount === 1 ? "room" : "rooms"}, {flat.rentedCount} rented
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}