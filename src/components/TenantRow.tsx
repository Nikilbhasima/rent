import { Link } from "react-router";
import { api } from "../api/api";
import type { TenantListItem } from "../api/types";
import { useAction } from "../hooks/useAction";
import { secondaryBtn } from "../lib/ui";

interface Props {
  tenant: TenantListItem;
  onChanged: () => Promise<void>;
}

export default function TenantRow({ tenant, onChanged }: Props) {
  const { busy, error, run } = useAction();
  const detailsPending = !tenant.fullName || !tenant.citizenshipCardUrl;

  return (
    <li className="rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">{tenant.fullName ?? <span className="text-stone-500">Name not added yet</span>}</h3>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tenant.active ? "bg-teal-100 text-teal-800" : "bg-stone-200 text-stone-700"}`}>
              {tenant.active ? "Active" : "Inactive"}
            </span>
            {detailsPending && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">Details pending</span>}
          </div>
          <p className="text-sm text-stone-600">{tenant.phone}, {tenant.email}</p>

          {tenant.rooms.length === 0 ? (
            <p className="mt-1 text-sm text-stone-500">No room assigned</p>
          ) : (
            <ul className="mt-1 text-sm">
              {tenant.rooms.map((r) => (
                <li key={r.id}>{r.houseName}, {r.flatName}, {r.name}</li>
              ))}
            </ul>
          )}

          <p className="text-xs text-stone-500">
            Citizenship card: {tenant.citizenshipCardUrl ? "uploaded" : "not uploaded"}
            {tenant.mustChangePassword && ", has not changed the default password yet"}
          </p>
        </div>

        <div className="flex gap-2">
          {tenant.active && (
            <Link to={`/assign?tenant=${tenant.id}`} className={`${secondaryBtn} inline-block`}>
              {tenant.rooms.length > 0 ? "Assign more rooms" : "Assign rooms"}
            </Link>
          )}
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api.setTenantActive(tenant.id, !tenant.active);
                await onChanged();
              })
            }
            className={secondaryBtn}
          >
            {tenant.active ? "Deactivate" : "Activate"}
          </button>
        </div>
      </div>

      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </li>
  );
}