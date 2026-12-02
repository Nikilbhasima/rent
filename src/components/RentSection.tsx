import { useState } from "react";
import { api } from "../api/api";
import type { Payment } from "../api/types";
import { useAction } from "../hooks/useAction";
import { formatMonth, money } from "../lib/format";

const field =
  "mt-1 block rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/30";

interface Props {
  tenancyId: string;
  monthlyRent: number;
  rows: Payment[];
  readOnly: boolean;
  onChange: () => Promise<void>;
}

function RentBadge({ due, paid }: { due: number; paid: number }) {
  const [label, style] =
    paid >= due
      ? ["Paid", "bg-teal-100 text-teal-800"]
      : paid > 0
        ? ["Partly paid", "bg-amber-100 text-amber-800"]
        : ["Unpaid", "bg-red-100 text-red-800"];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>{label}</span>;
}

function RecordPaymentForm({ tenancyId, rows, onChange }: Pick<Props, "tenancyId" | "rows" | "onChange">) {
  const [month, setMonth] = useState("");
  const [amount, setAmount] = useState<string | null>(null); // null = use the full pending amount
  const { busy, error, run } = useAction();

  // Months that still have rent to pay, oldest first.
  const pending = rows
    .flatMap((r) => (r.rent && r.rent.amount > r.rent.paidAmount ? [{ month: r.month, due: r.rent.amount - r.rent.paidAmount }] : []))
    .sort((a, b) => a.month.localeCompare(b.month));
  const selected = pending.find((p) => p.month === month) ?? pending[0];

  if (!selected) {
    return (
      <div className="rounded border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">
        All rent is paid up. Nothing is pending.
      </div>
    );
  }

  const value = amount ?? String(selected.due);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await api.recordRentPayment(tenancyId, selected.month, Number(value));
          setAmount(null);
          await onChange();
        });
      }}
      className="rounded border border-stone-200 bg-stone-50 p-3"
    >
      <h4 className="mb-2 text-sm font-medium">Record rent paid by tenant</h4>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block text-sm">
          Month
          <select
            value={selected.month}
            onChange={(e) => {
              setMonth(e.target.value);
              setAmount(null);
            }}
            className={`${field} w-60`}
          >
            {pending.map((p) => (
              <option key={p.month} value={p.month}>
                {formatMonth(`${p.month}-01`)} (pending {money(p.due)})
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Amount received (Rs.)
          <input type="number" required min="0" step="any" inputMode="decimal" value={value} onChange={(e) => setAmount(e.target.value)} className={`${field} w-36`} />
        </label>
        <button type="submit" disabled={busy} className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60">
          Record payment
        </button>
      </div>
      <p className="mt-2 text-xs text-stone-500">The full pending amount is filled in. Lower it if the tenant paid only part.</p>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </form>
  );
}

export default function RentSection({ tenancyId, monthlyRent, rows, readOnly, onChange }: Props) {
  const rentRows = rows.flatMap((r) => (r.rent ? [{ id: r.id, month: r.month, due: r.rent.amount, paid: r.rent.paidAmount }] : []));

  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-medium">Room rent</h3>
        {!readOnly && (
          <p className="text-xs text-stone-500">
            Rent due each month: {money(monthlyRent)}. Change it in the Details tab.
          </p>
        )}
      </div>

      {!readOnly && (
        <div className="mb-3">
          <RecordPaymentForm tenancyId={tenancyId} rows={rows} onChange={onChange} />
        </div>
      )}

      {rentRows.length === 0 ? (
        <p className="text-sm text-stone-500">No rent recorded yet.</p>
      ) : (
        <div className="overflow-x-auto rounded border border-stone-200">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-stone-100 text-stone-600">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Month</th>
                <th className="px-3 py-2 text-right font-medium">Rent due</th>
                <th className="px-3 py-2 text-right font-medium">Paid</th>
                <th className="px-3 py-2 text-right font-medium">Pending</th>
                <th className="px-3 py-2 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rentRows.map((r) => {
                const pending = r.due - r.paid;
                return (
                  <tr key={r.id} className="border-t border-stone-200">
                    <td className="px-3 py-2">{formatMonth(`${r.month}-01`)}</td>
                    <td className="px-3 py-2 text-right">{money(r.due)}</td>
                    <td className="px-3 py-2 text-right">{money(r.paid)}</td>
                    <td className={`px-3 py-2 text-right font-medium ${pending > 0 ? "text-red-700" : "text-teal-700"}`}>{money(pending)}</td>
                    <td className="px-3 py-2 text-right"><RentBadge due={r.due} paid={r.paid} /></td>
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