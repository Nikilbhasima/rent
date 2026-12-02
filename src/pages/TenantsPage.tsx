import { useState } from "react";
import { api } from "../api/api";
import type { TenantListItem } from "../api/types";
import AddTenantForm, { type CreatedTenant } from "../components/AddTenantForm";
import TenantRow from "../components/TenantRow";
import { useAsync } from "../hooks/useAsync";
import { secondaryBtn } from "../lib/ui";

function PasswordNotice({ created, onDismiss }: { created: CreatedTenant; onDismiss: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(created.defaultPassword);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div role="status" className="rounded-lg border border-teal-300 bg-teal-50 p-4">
      <p className="font-medium text-teal-900">Account created for {created.phone}</p>
      <p className="mt-1 text-sm text-teal-900">
        Give the tenant this default password now. It will not be shown again, and they must change it the first time they log in.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <code className="rounded bg-white px-3 py-1.5 font-mono text-base">{created.defaultPassword}</code>
        <button onClick={copy} className={secondaryBtn}>{copied ? "Copied" : "Copy password"}</button>
        <button onClick={onDismiss} className="text-sm text-teal-900 underline">I have shared it</button>
      </div>
    </div>
  );
}

// A tenant can rent in only one house, so each tenant belongs to at most one house.
const houseOf = (t: TenantListItem) => t.rooms[0]?.houseId ?? null;

export default function TenantsPage() {
  const tenants = useAsync(() => api.getTenants(), []);
  const houses = useAsync(() => api.getHouses(), []);
  const [created, setCreated] = useState<CreatedTenant | null>(null);
  const [filter, setFilter] = useState("all"); // "all", "none" (no room yet), or a house id

  const all = tenants.data ?? [];
  const matches = (t: TenantListItem, f: string) => (f === "all" ? true : f === "none" ? houseOf(t) === null : houseOf(t) === f);
  const shown = all.filter((t) => matches(t, filter));
  const filters = [
    { id: "all", label: "All tenants" },
    ...(houses.data ?? []).map((h) => ({ id: h.id, label: h.name })),
    { id: "none", label: "No room yet" },
  ];
  const activeFilter = filters.find((f) => f.id === filter);

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Tenants</h1>

      {created && <PasswordNotice created={created} onDismiss={() => setCreated(null)} />}

      <AddTenantForm
        onCreated={async (c) => {
          setCreated(c);
          setFilter("all"); // a new tenant has no room yet, so make sure they are visible
          await tenants.reload();
        }}
      />

      <div>
        <h2 className="mb-3 text-lg font-medium">Tenant list</h2>

        <div role="group" aria-label="Filter tenants by house" className="mb-4 flex flex-wrap gap-2">
          {filters.map((f) => {
            const active = f.id === filter;
            const count = all.filter((t) => matches(t, f.id)).length;
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                aria-pressed={active}
                className={`rounded-md border px-3 py-1.5 text-sm ${active ? "border-teal-700 bg-teal-50 font-medium text-teal-900" : "border-stone-300 bg-white hover:bg-stone-100"}`}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>

        {(tenants.error || houses.error) && <p role="alert" className="text-red-700">{tenants.error ?? houses.error}</p>}
        {tenants.loading && !tenants.data && <p className="text-stone-500">Loading tenants...</p>}
        {tenants.data && shown.length === 0 && (
          <p className="rounded-lg border border-stone-200 bg-white p-6 text-center text-stone-600">
            {filter === "all" ? "No tenant accounts yet." : filter === "none" ? "Every tenant has a room." : `No tenants live in ${activeFilter?.label ?? "this house"}.`}
          </p>
        )}
        <ul className="space-y-3">
          {shown.map((t) => (
            <TenantRow key={t.id} tenant={t} onChanged={tenants.reload} />
          ))}
        </ul>
      </div>
    </section>
  );
}