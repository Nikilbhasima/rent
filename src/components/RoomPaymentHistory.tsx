import { useState } from "react";
import { api } from "../api/api";
import type { RoomPaymentRow } from "../api/types";
import { useAsync } from "../hooks/useAsync";
import { formatMonth, money } from "../lib/format";

const billedOf = (r: RoomPaymentRow) => (r.rent?.amount ?? 0) + (r.electricity?.amount ?? 0) + (r.water?.amount ?? 0);

const paidOf = (r: RoomPaymentRow) =>
  (r.rent?.paidAmount ?? 0) + (r.electricity?.paid ? r.electricity.amount : 0) + (r.water?.paid ? r.water.amount : 0);

const sum = (rows: RoomPaymentRow[], pick: (r: RoomPaymentRow) => number) => rows.reduce((total, r) => total + pick(r), 0);

const monthsIn = (rows: RoomPaymentRow[]) => new Set(rows.map((r) => r.month)).size;

function Stat({ label, value, tone }: { label: string; value: string; tone?: "red" | "green" }) {
  return (
    <div className="rounded border border-stone-200 bg-stone-50 p-3">
      <dt className="text-xs text-stone-500">{label}</dt>
      <dd className={`text-lg font-semibold ${tone === "red" ? "text-red-700" : tone === "green" ? "text-teal-700" : ""}`}>{value}</dd>
    </div>
  );
}

function BillCell({ bill }: { bill: { amount: number; paid: boolean } | null }) {
  if (!bill) return <span className="text-stone-400">-</span>;
  return <span className={bill.paid ? "" : "font-medium text-red-700"}>{money(bill.amount)}</span>;
}

export default function RoomPaymentHistory({ roomId }: { roomId: string }) {
  const history = useAsync(() => api.getRoomPaymentHistory(roomId), [roomId]);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);

  if (history.error) return <p role="alert" className="text-sm text-red-700">{history.error}</p>;
  if (!history.data) return <p className="text-sm text-stone-500">Loading payment history...</p>;

  const rows = history.data;
  if (rows.length === 0) return <p className="text-sm text-stone-500">No payments have been recorded for this room yet.</p>;

  const years = [...new Set(rows.map((r) => r.month.slice(0, 4)))].sort().reverse();
  const year = selectedYear && years.includes(selectedYear) ? selectedYear : years[0];
  const yearRows = rows.filter((r) => r.month.startsWith(year));

  const yearBilled = sum(yearRows, billedOf);
  const yearPaid = sum(yearRows, paidOf);
  const yearPending = yearBilled - yearPaid;
  const rentTotal = sum(yearRows, (r) => r.rent?.amount ?? 0);
  const electricityTotal = sum(yearRows, (r) => r.electricity?.amount ?? 0);
  const waterTotal = sum(yearRows, (r) => r.water?.amount ?? 0);

  return (
    <div className="space-y-5">
      <div className="rounded border border-teal-200 bg-teal-50 p-4">
        <p className="text-sm text-teal-900">Total paid in this room</p>
        <p className="text-2xl font-semibold text-teal-900">{money(sum(rows, paidOf))}</p>
        <p className="text-xs text-teal-800">All years, all tenants</p>
      </div>

      <div role="group" aria-label="Filter by year" className="flex flex-wrap gap-2">
        {years.map((y) => {
          const active = y === year;
          return (
            <button
              key={y}
              onClick={() => setSelectedYear(y)}
              aria-pressed={active}
              className={`rounded-md border px-3 py-1.5 text-sm ${active ? "border-teal-700 bg-teal-50 font-medium text-teal-900" : "border-stone-300 bg-white hover:bg-stone-100"}`}
            >
              {y} ({monthsIn(rows.filter((r) => r.month.startsWith(y)))} months)
            </button>
          );
        })}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={`Billed in ${year}`} value={money(yearBilled)} />
        <Stat label={`Paid in ${year}`} value={money(yearPaid)} tone="green" />
        <Stat label="Pending" value={money(yearPending)} tone={yearPending > 0 ? "red" : "green"} />
        <Stat label="Months rented" value={String(monthsIn(yearRows))} />
      </dl>

      <div className="overflow-x-auto rounded border border-stone-200">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-stone-100 text-stone-600">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Month</th>
              <th className="px-3 py-2 text-left font-medium">Paid by</th>
              <th className="px-3 py-2 text-right font-medium">Rent</th>
              <th className="px-3 py-2 text-right font-medium">Electricity</th>
              <th className="px-3 py-2 text-right font-medium">Water</th>
              <th className="px-3 py-2 text-right font-medium">Total billed</th>
              <th className="px-3 py-2 text-right font-medium">Paid</th>
              <th className="px-3 py-2 text-right font-medium">Pending</th>
            </tr>
          </thead>
          <tbody>
            {yearRows.map((r) => {
              const pending = billedOf(r) - paidOf(r);
              return (
                <tr key={r.id} className="border-t border-stone-200 align-top">
                  <td className="px-3 py-2">{formatMonth(`${r.month}-01`)}</td>
                  <td className="px-3 py-2">
                    <span className="block font-medium">{r.tenantName}</span>
                    <span className="block text-xs text-stone-500">{r.tenantPhone}</span>
                  </td>
                  <td className="px-3 py-2 text-right">{r.rent ? money(r.rent.amount) : <span className="text-stone-400">-</span>}</td>
                  <td className="px-3 py-2 text-right"><BillCell bill={r.electricity} /></td>
                  <td className="px-3 py-2 text-right"><BillCell bill={r.water} /></td>
                  <td className="px-3 py-2 text-right font-medium">{money(billedOf(r))}</td>
                  <td className="px-3 py-2 text-right">{money(paidOf(r))}</td>
                  <td className={`px-3 py-2 text-right font-medium ${pending > 0 ? "text-red-700" : "text-teal-700"}`}>{money(pending)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t-2 border-stone-300 bg-stone-50 font-semibold">
            <tr>
              <td className="px-3 py-2" colSpan={2}>Total for {year}</td>
              <td className="px-3 py-2 text-right">{money(rentTotal)}</td>
              <td className="px-3 py-2 text-right">{money(electricityTotal)}</td>
              <td className="px-3 py-2 text-right">{money(waterTotal)}</td>
              <td className="px-3 py-2 text-right">{money(yearBilled)}</td>
              <td className="px-3 py-2 text-right">{money(yearPaid)}</td>
              <td className={`px-3 py-2 text-right ${yearPending > 0 ? "text-red-700" : "text-teal-700"}`}>{money(yearPending)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}