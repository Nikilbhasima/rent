import { useState } from "react";
import { useOutletContext } from "react-router";
import { api } from "../api/api";
import type { MemberInput, TenantOutletContext } from "../api/types";
import MemberForm from "../components/MemberForm";
import { useAction } from "../hooks/useAction";
import { useAsync } from "../hooks/useAsync";
import { ageFrom } from "../lib/format";
import { primaryBtn, secondaryBtn } from "../lib/ui";

const MAX_MEMBERS = 15;

type Mode = { kind: "none" } | { kind: "add" } | { kind: "edit"; id: string };

export default function MembersPage() {
  const { tenantId } = useOutletContext<TenantOutletContext>();
  const list = useAsync(() => api.getMyMembers(tenantId), [tenantId]);
  const [mode, setMode] = useState<Mode>({ kind: "none" });
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const remove = useAction();

  const members = list.data ?? [];
  const editing = mode.kind === "edit" ? members.find((m) => m.id === mode.id) : undefined;
  const atLimit = members.length >= MAX_MEMBERS;

  async function save(input: MemberInput) {
    if (mode.kind === "edit") {
      await api.updateMember(tenantId, mode.id, input);
      setMessage(`${input.fullName.trim()} updated.`);
    } else {
      await api.addMember(tenantId, input);
      setMessage(`${input.fullName.trim()} added.`);
    }
    await list.reload();
    setMode({ kind: "none" });
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Members</h1>
          <p className="text-sm text-stone-600">Family members and friends who live with you. {members.length} of {MAX_MEMBERS} added.</p>
        </div>
        {mode.kind === "none" && (
          <button
            onClick={() => {
              setMessage(null);
              setMode({ kind: "add" });
            }}
            disabled={atLimit || !list.data}
            className={primaryBtn}
          >
            Add member
          </button>
        )}
      </div>

      {message && <p role="status" className="text-sm text-teal-800">{message}</p>}
      {atLimit && <p className="text-sm text-stone-600">You have reached the limit of {MAX_MEMBERS} members. Remove one to add another.</p>}

      {mode.kind === "add" && <MemberForm onSubmit={save} onCancel={() => setMode({ kind: "none" })} />}
      {mode.kind === "edit" && editing && <MemberForm key={editing.id} initial={editing} onSubmit={save} onCancel={() => setMode({ kind: "none" })} />}

      {list.error && <p role="alert" className="text-red-700">{list.error}</p>}
      {remove.error && <p role="alert" className="text-red-700">{remove.error}</p>}
      {list.loading && !list.data && <p className="text-stone-500">Loading members...</p>}

      {list.data && members.length === 0 && mode.kind === "none" && (
        <div className="rounded-lg border border-stone-200 bg-white p-6 text-center">
          <p className="text-stone-700">You have not added any members yet.</p>
          <p className="mt-1 text-sm text-stone-500">Add the people who live with you, such as family members or friends.</p>
        </div>
      )}

      {members.length > 0 && (
        <div className="overflow-x-auto rounded border border-stone-200 bg-white">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-stone-100 text-stone-600">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Name</th>
                <th className="px-3 py-2 text-left font-medium">Type</th>
                <th className="px-3 py-2 text-left font-medium">Relationship</th>
                <th className="px-3 py-2 text-left font-medium">Phone</th>
                <th className="px-3 py-2 text-right font-medium">Age</th>
                <th className="px-3 py-2 text-left font-medium">Occupation</th>
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => {
                const confirming = removingId === m.id;
                return (
                  <tr key={m.id} className="border-t border-stone-200 align-top">
                    <td className="px-3 py-2 font-medium">{m.fullName}</td>
                    <td className="px-3 py-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${m.type === "family" ? "bg-teal-100 text-teal-800" : "bg-amber-100 text-amber-800"}`}>
                        {m.type === "family" ? "Family" : "Friend"}
                      </span>
                    </td>
                    <td className="px-3 py-2">{m.relationship || "-"}</td>
                    <td className="px-3 py-2">{m.phone ?? "-"}</td>
                    <td className="px-3 py-2 text-right">{m.dateOfBirth ? ageFrom(m.dateOfBirth) : "-"}</td>
                    <td className="px-3 py-2">{m.occupation ?? "-"}</td>
                    <td className="px-3 py-2">
                      {confirming ? (
                        <div className="flex flex-wrap justify-end gap-2">
                          <span className="w-full text-right text-xs text-stone-600">Remove {m.fullName}?</span>
                          <button
                            disabled={remove.busy}
                            onClick={() =>
                              remove.run(async () => {
                                await api.removeMember(tenantId, m.id);
                                await list.reload();
                                setRemovingId(null);
                                setMessage(`${m.fullName} removed.`);
                              })
                            }
                            className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-60"
                          >
                            Yes, remove
                          </button>
                          <button onClick={() => setRemovingId(null)} className={`${secondaryBtn} !px-3 !py-1.5 text-xs`}>Cancel</button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => {
                              setMessage(null);
                              setMode({ kind: "edit", id: m.id });
                            }}
                            className={`${secondaryBtn} !px-3 !py-1.5 text-xs`}
                            aria-label={`Edit ${m.fullName}`}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              setMessage(null);
                              setRemovingId(m.id);
                            }}
                            className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs text-red-700 hover:bg-red-50"
                            aria-label={`Remove ${m.fullName}`}
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}