import { useState } from "react";
import { useOutletContext } from "react-router";
import { api } from "../api/api";
import type { TenantOutletContext } from "../api/types";
import RuleBook from "../components/RuleBook";
import { useAction } from "../hooks/useAction";
import { useAsync } from "../hooks/useAsync";
import { formatDateTime } from "../lib/format";
import { primaryBtn } from "../lib/ui";

export default function TenantRulesPage() {
  const { tenantId, refreshRules } = useOutletContext<TenantOutletContext>();
  const book = useAsync(() => api.getMyRulebook(tenantId), [tenantId]);
  const [agree, setAgree] = useState(false);
  const { busy, error, run } = useAction();
  const data = book.data;

  function accept() {
    void run(async () => {
      await api.acceptMyRules(tenantId);
      await Promise.all([book.reload(), refreshRules()]);
      setAgree(false);
    });
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Rule book</h1>
        {data && <p className="text-sm text-stone-600">Rules for living at {data.houseName}. Please read them carefully.</p>}
      </div>

      {book.error && <p role="alert" className="text-red-700">{book.error}</p>}
      {book.loading && !book.data && <p className="text-stone-500">Loading the rules...</p>}
      {book.data === null && (
        <p className="rounded border border-stone-200 bg-white p-4 text-sm text-stone-600">
          No room has been assigned to you yet. Your rule book will appear here once the owner gives you a room.
        </p>
      )}

      {data && (
        <>
          {data.status === "not_accepted" && (
            <div role="status" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              You have not accepted these rules yet. Read them below, then accept at the bottom of the page.
            </div>
          )}
          {data.status === "outdated" && (
            <div role="status" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              The rules have changed since you accepted them{data.acceptedAt ? ` on ${formatDateTime(data.acceptedAt)}` : ""}. Please read them again and accept.
            </div>
          )}

          <RuleBook rentDueDay={data.rentDueDay} rules={data.rules} />

          {data.status === "accepted" ? (
            <p role="status" className="rounded border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">
              You accepted these rules on {data.acceptedAt ? formatDateTime(data.acceptedAt) : "an earlier date"}.
            </p>
          ) : (
            <div className="rounded-lg border border-stone-200 bg-white p-5">
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-700" />
                I have read all the rules above and I agree to follow them while I rent a room in {data.houseName}.
              </label>
              {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
              <button onClick={accept} disabled={!agree || busy} className={`${primaryBtn} mt-4`}>
                {busy ? "Saving..." : "Accept rules"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}