import { Link } from "react-router";
import { api } from "../api/api";
import { useAsync } from "../hooks/useAsync";

export default function HousesPage() {
  const { data: houses, loading, error } = useAsync(() => api.getHouses(), []);

  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold">Your houses</h1>
      {loading && <p className="text-stone-500">Loading houses...</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {houses?.length === 0 && <p className="text-stone-500">You have not added any houses yet.</p>}
      <ul className="space-y-3">
        {houses?.map((house) => (
          <li key={house.id}>
            <Link to={`/houses/${house.id}`} className="flex items-center justify-between rounded-lg border border-stone-200 bg-white p-5 hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-teal-700">
              <div>
                <h2 className="text-lg font-medium">{house.name}</h2>
                <p className="text-sm text-stone-600">{house.address}</p>
              </div>
              <p className="text-right text-sm text-stone-600">
                {house.flatCount} {house.flatCount === 1 ? "flat" : "flats"}, {house.roomCount} {house.roomCount === 1 ? "room" : "rooms"}
                <br />
                {house.rentedCount} rented
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}