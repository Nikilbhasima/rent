import { Link } from "react-router";
import { api } from "../api/api";
import { useAsync } from "../hooks/useAsync";

export default function FlatsPage() {
  const { data: flats, loading, error } = useAsync(() => api.getFlats(), []);

  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold">Your flats</h1>
      {loading && <p className="text-stone-500">Loading flats...</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {flats?.length === 0 && <p className="text-stone-500">You have not added any flats yet.</p>}
      <ul className="space-y-3">
        {flats?.map((flat) => (
          <li key={flat.id}>
            <Link to={`/flats/${flat.id}`} className="flex items-center justify-between rounded-lg border border-stone-200 bg-white p-5 hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-teal-700">
              <div>
                <h2 className="text-lg font-medium">{flat.name}</h2>
                <p className="text-sm text-stone-600">{flat.address}</p>
              </div>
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