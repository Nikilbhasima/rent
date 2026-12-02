import { useEffect, useState } from "react";
import { api } from "../api/api";
import type { Payment } from "../api/types";
import { money } from "../lib/format";
import RentSection from "./RentSection";
import UtilitySection from "./UtilitySection";

const sum = (nums: number[]) => nums.reduce((total, n) => total + n, 0);

interface Props {
  tenancyId: string;
  monthlyRent?: number; // prefills the rent form
  readOnly?: boolean; // true for past tenants and the tenant portal: no forms, no editing
  fetchRows?: () => Promise<Payment[]>; // the tenant portal passes its own loader
  showSummary?: boolean; // the owner sees a summary table, the tenant does not
}

export default function PaymentsTab({ tenancyId, monthlyRent = 0, readOnly = false, fetchRows, showSummary = true }: Props) {
  const [rows, setRows] = useState<Payment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => (fetchRows ? fetchRows() : api.getPayments(tenancyId));

  useEffect(() => {
    let cancelled = false;
    setRows(null);
    setError(null);
    load()
      .then((data) => !cancelled && setRows(data))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Something went wrong."));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenancyId]);

  const refresh = async () => setRows(await load());

  if (error) return <p role="alert" className="text-sm text-red-700">{error}</p>;
  if (!rows) return <p className="text-sm text-stone-500">Loading payments...</p>;

  const summary = [
    {
      label: "Room rent",
      billed: sum(rows.map((r) => r.rent?.amount ?? 0)),
      paid: sum(rows.map((r) => r.rent?.paidAmount ?? 0)),
    },
    {
      label: "Electricity",
      billed: sum(rows.map((r) => r.electricity?.amount ?? 0)),
      paid: sum(rows.map((r) => (r.electricity?.paid ? r.electricity.amount : 0))),
    },
    {
      label: "Water",
      billed: sum(rows.map((r) => r.water?.amount ?? 0)),
      paid: sum(rows.map((r) => (r.water?.paid ? r.water.amount : 0))),
    },
  ];
  const total = { label: "Total", billed: sum(summary.map((s) => s.billed)), paid: sum(summary.map((s) => s.paid)) };
  const lines = [...summary, total];

  return (
    <div className="space-y-8">
      {showSummary && (
      <section>
        <h3 className="mb-2 font-medium">Summary</h3>
        <div className="overflow-x-auto rounded border border-stone-200">
          <table className="w-full min-w-[480px] text-sm">
            <thead className="bg-stone-100 text-stone-600">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Type</th>
                <th className="px-3 py-2 text-right font-medium">Total billed</th>
                <th className="px-3 py-2 text-right font-medium">Paid</th>
                <th className="px-3 py-2 text-right font-medium">Pending</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => {
                const pending = line.billed - line.paid;
                const isTotal = i === lines.length - 1;
                return (
                  <tr key={line.label} className={`border-t border-stone-200 ${isTotal ? "bg-stone-50 font-semibold" : ""}`}>
                    <td className="px-3 py-2">{line.label}</td>
                    <td className="px-3 py-2 text-right">{money(line.billed)}</td>
                    <td className="px-3 py-2 text-right">{money(line.paid)}</td>
                    <td className={`px-3 py-2 text-right font-medium ${pending > 0 ? "text-red-700" : "text-teal-700"}`}>{money(pending)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
 )}
      <RentSection tenancyId={tenancyId} monthlyRent={monthlyRent} rows={rows} readOnly={readOnly} onChange={refresh} />
      <UtilitySection tenancyId={tenancyId} rows={rows} readOnly={readOnly} onChange={refresh} />
    </div>
  );
}