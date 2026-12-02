import { useState } from "react";
import { api } from "../api/api";
import type { Rule, RuleAcceptanceRow, RuleInput } from "../api/types";
import RentDueDayCard from "../components/RentDueDayCard";
import RuleForm from "../components/RuleForm";
import RuleStatusBadge from "../components/RuleStatusBadge";
import { useAction } from "../hooks/useAction";
import { useAsync } from "../hooks/useAsync";
import { formatDateTime } from "../lib/format";
import { primaryBtn, secondaryBtn } from "../lib/ui";

type Mode = { kind: "none" } | { kind: "add" } | { kind: "edit"; id: string };

export default function RulesPage() {
  const houses = useAsync(() => api.getHouses(), []);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const house = houses.data?.find((h) => h.id === pickedId) ?? houses.data?.[0];
  const houseId = house?.id;
  const rules = useAsync(() => (houseId ? api.getRules(houseId) : Promise.resolve<Rule[]>([])), [houseId]);
  const accepts = useAsync(() => (houseId ? api.getRuleAcceptances(houseId) : Promise.resolve<RuleAcceptanceRow[]>([])), [houseId]);
  const [mode, setMode] = useState<Mode>({ kind: "none" });
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const remove = useAction();

  const reloadAll = async () => {
    await Promise.all([rules.reload(), accepts.reload(), houses.reload()]);
  };

  function selectHouse(id: string) {
    setPickedId(id);
    setMode({ kind: "none" });
    setRemovingId(null);
    setMessage(null);
  }

  async function save(input: RuleInput) {
    if (mode.kind === "edit") {
      await api.updateRule(mode.id, input);
      setMessage(`"${input.title.trim()}" updated.`);
    } else {
      await api.addRule(input);
      setMessage(`"${input.title.trim()}" added.`);
    }
    await reloadAll();
    setMode({ kind: "none" });
  }

  const list = rules.data ?? [];
  const editing = mode.kind === "edit" ? list.find((r) => r.id === mode.id) : undefined;
  const loadError = houses.error ?? rules.error ?? accepts.error;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Rule book</h1>
        <p className="text-sm text-stone-600">Write the rules for living in your houses. Tenants read them in their account and accept them.</p>
      </div>

      {loadError && <p role="alert" className="text-red-700">{loadError}</p>}
      {houses.loading && !houses.data && <p className="text-stone-500">Loading...</p>}
      {houses.data?.length === 0 && <p className="text-stone-600">There are no houses yet. Add a house first.</p>}

      {houses.data && houses.data.length > 0 && (
        <div role="group" aria-label="Choose a house" className="flex flex-wrap gap-2">
          {houses.data.map((h) => {
            const active = h.id === house?.id;
            return (
              <button
                key={h.id}
                onClick={() => selectHouse(h.id)}
                aria-pressed={active}
                className={`rounded-md border px-4 py-2 text-left text-sm ${active ? "border-teal-700 bg-teal-50 text-teal-900" : "border-stone-300 bg-white hover:bg-stone-100"}`}
              >
                <span className="block font-medium">{h.name}</span>
                <span className="block text-xs text-stone-500">{h.address}</span>
              </button>
            );
          })}
        </div>
      )}

      {house && (
        <>
          <RentDueDayCard
            key={house.id}
            house={house}
            onSaved={async () => {
              await reloadAll();
              setMessage(null);
            }}
          />

          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-medium">Rules for {house.name}</h2>
                <p className="text-sm text-stone-600">Tenants see the rent date first, then rules for all houses, then rules for this house only.</p>
              </div>
              {mode.kind === "none" && (
                <button
                  onClick={() => {
                    setMessage(null);
                    setMode({ kind: "add" });
                  }}
                  className={primaryBtn}
                >
                  Add rule
                </button>
              )}
            </div>

            {message && <p role="status" className="rounded border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">{message}</p>}
            {remove.error && <p role="alert" className="text-sm text-red-700">{remove.error}</p>}

            {mode.kind === "add" && <RuleForm house={house} onSubmit={save} onCancel={() => setMode({ kind: "none" })} />}
            {mode.kind === "edit" && editing && <RuleForm key={editing.id} house={house} initial={editing} onSubmit={save} onCancel={() => setMode({ kind: "none" })} />}

            {rules.loading && !rules.data && <p className="text-stone-500">Loading rules...</p>}
            {rules.data && list.length === 0 && mode.kind === "none" && (
              <p className="rounded-lg border border-stone-200 bg-white p-6 text-center text-stone-600">
                No rules written yet. Tenants will only see the rent due date. Add your first rule.
              </p>
            )}

            <ul className="space-y-3">
              {list.map((r) => {
                const confirming = removingId === r.id;
                return (
                  <li key={r.id} className="rounded-lg border border-stone-200 bg-white p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium">{r.title}</h3>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${r.houseId === null ? "bg-stone-200 text-stone-700" : "bg-teal-100 text-teal-800"}`}>
                          {r.houseId === null ? "All houses" : "This house only"}
                        </span>
                      </div>
                      {confirming ? (
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <span className="text-xs text-stone-600">Remove{r.houseId === null ? " from all houses" : ""}?</span>
                          <button
                            disabled={remove.busy}
                            onClick={() =>
                              remove.run(async () => {
                                await api.deleteRule(r.id);
                                await reloadAll();
                                setRemovingId(null);
                                setMessage(`"${r.title}" removed.`);
                              })
                            }
                            className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-60"
                          >
                            Yes, remove
                          </button>
                          <button onClick={() => setRemovingId(null)} className={`${secondaryBtn} !px-3 !py-1.5 text-xs`}>Cancel</button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setMessage(null);
                              setMode({ kind: "edit", id: r.id });
                            }}
                            className={`${secondaryBtn} !px-3 !py-1.5 text-xs`}
                            aria-label={`Edit ${r.title}`}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              setMessage(null);
                              setRemovingId(r.id);
                            }}
                            className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs text-red-700 hover:bg-red-50"
                            aria-label={`Remove ${r.title}`}
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm text-stone-700">{r.details}</p>
                    <p className="mt-2 text-xs text-stone-500">Last updated {formatDateTime(r.updatedAt)}</p>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-medium">Who has accepted</h2>
            <p className="mb-3 text-sm text-stone-600">Tenants living in {house.name}. Changing a rule or the rent date asks them to accept again.</p>
            {accepts.loading && !accepts.data && <p className="text-sm text-stone-500">Loading...</p>}
            {accepts.data?.length === 0 && <p className="text-sm text-stone-500">No tenants live in this house yet.</p>}
            {accepts.data && accepts.data.length > 0 && (
              <div className="overflow-x-auto rounded border border-stone-200 bg-white">
                <table className="w-full min-w-[520px] text-sm">
                  <thead className="bg-stone-100 text-stone-600">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Tenant</th>
                      <th className="px-3 py-2 text-left font-medium">Phone</th>
                      <th className="px-3 py-2 text-left font-medium">Status</th>
                      <th className="px-3 py-2 text-left font-medium">Last accepted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accepts.data.map((a) => (
                      <tr key={a.tenantId} className="border-t border-stone-200">
                        <td className="px-3 py-2 font-medium">{a.tenantName}</td>
                        <td className="px-3 py-2">{a.tenantPhone}</td>
                        <td className="px-3 py-2"><RuleStatusBadge status={a.status} /></td>
                        <td className="px-3 py-2">{a.acceptedAt ? formatDateTime(a.acceptedAt) : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}