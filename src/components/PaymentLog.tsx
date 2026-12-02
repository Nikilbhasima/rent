import { useEffect, useState } from "react";
import { api } from "../api/api";
import type { Bill, BillType, Payment } from "../api/types";
import { billLabels, formatMonth, money } from "../lib/format";
import BillForm from "./BillForm";

const TYPES: BillType[] = ["rent", "electricity", "water"];

const headers = [
  { label: "Month", right: false },
  { label: "Rent", right: true },
  { label: "Electricity", right: true },
  { label: "Water", right: true },
  { label: "Total billed", right: true },
  { label: "Paid", right: true },
  { label: "Pending", right: true },
];

const sum = (bills: Bill[]) => bills.reduce((total, b) => total + b.amount, 0);

interface EditorProps {
  title: string;
  bill: Bill;
  onSave: (amount: number) => Promise<void>;
  onMarkPaid: (amount: number) => Promise<void>;
  onClose: () => void;
}

function BillEditor({ title, bill, onSave, onMarkPaid, onClose }: EditorProps) {
  const [amount, setAmount] = useState(String(bill.amount));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 rounded border border-stone-300 bg-stone-50 p-3">
      <p className="mb-2 text-sm font-medium">
        {title}{" "}
        <span className={bill.paid ? "text-teal-700" : "text-red-700"}>({bill.paid ? "paid" : "unpaid"})</span>
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="block text-sm">
          Amount (Rs.)
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 block w-36 rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
          />
        </label>
        <button disabled={busy} onClick={() => run(() => onSave(Number(amount)))} className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm hover:bg-stone-100 disabled:opacity-60">
          Save amount
        </button>
        {!bill.paid && (
          <button disabled={busy} onClick={() => run(() => onMarkPaid(Number(amount)))} className="rounded-md bg-teal-700 px-3 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60">
            Mark paid
          </button>
        )}
        <button onClick={onClose} className="px-2 py-2 text-sm text-stone-600 hover:text-stone-900">Close</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}

// Pass monthlyRent to show the "add bill" form (current tenant only).
export default function PaymentLog({ tenancyId, monthlyRent }: { tenancyId: string; monthlyRent?: number }) {
  const [rows, setRows] = useState<Payment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ paymentId: string; type: BillType } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setRows(null);
    setEditing(null);
    api
      .getPayments(tenancyId)
      .then((data) => !cancelled && setRows(data))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Something went wrong."));
    return () => {
      cancelled = true;
    };
  }, [tenancyId]);

  const refresh = async () => setRows(await api.getPayments(tenancyId));

  if (error) return <p role="alert" className="text-sm text-red-700">{error}</p>;
  if (!rows) return <p className="text-sm text-stone-500">Loading payments...</p>;

  const summary = rows.map((r) => {
    const bills = TYPES.map((t) => r[t]).filter((b): b is Bill => b !== null);
    const billed = sum(bills);
    const paid = sum(bills.filter((b) => b.paid));
    return { ...r, billed, paid, pending: billed - paid };
  });
  const totalPending = summary.reduce((total, r) => total + r.pending, 0);

  const editRow = editing ? summary.find((r) => r.id === editing.paymentId) : undefined;
  const editBill = editRow && editing ? editRow[editing.type] : null;

  async function update(changes: { amount?: number; paid?: boolean }) {
    if (!editing) return;
    await api.updateBill(editing.paymentId, editing.type, changes);
    await refresh();
    setEditing(null);
  }

  return (
    <div>
      {monthlyRent !== undefined && <BillForm tenancyId={tenancyId} monthlyRent={monthlyRent} onSaved={refresh} />}

      {summary.length === 0 ? (
        <p className="text-sm text-stone-500">No bills recorded yet.</p>
      ) : (
        <>
          <p className="mb-2 text-sm">
            Total pending:{" "}
            <span className={`font-semibold ${totalPending > 0 ? "text-red-700" : "text-teal-700"}`}>{money(totalPending)}</span>
          </p>
          <div className="overflow-x-auto rounded border border-stone-200">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-stone-100 text-stone-600">
                <tr>
                  {headers.map((h) => (
                    <th key={h.label} className={`px-3 py-2 font-medium ${h.right ? "text-right" : "text-left"}`}>{h.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {summary.map((r) => (
                  <tr key={r.id} className="border-t border-stone-200">
                    <td className="px-3 py-2">{formatMonth(`${r.month}-01`)}</td>
                    {TYPES.map((t) => {
                      const bill = r[t];
                      return (
                        <td key={t} className="px-3 py-2 text-right">
                          {bill ? (
                            <button
                              onClick={() => setEditing({ paymentId: r.id, type: t })}
                              title="Click to update or mark paid"
                              className={`rounded px-1 hover:bg-stone-100 hover:underline ${bill.paid ? "" : "font-medium text-red-700"}`}
                            >
                              {money(bill.amount)}
                            </button>
                          ) : (
                            <span className="text-stone-400">-</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-right font-medium">{money(r.billed)}</td>
                    <td className="px-3 py-2 text-right">{money(r.paid)}</td>
                    <td className={`px-3 py-2 text-right font-medium ${r.pending > 0 ? "text-red-700" : "text-teal-700"}`}>{money(r.pending)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {editRow && editBill && editing && (
        <BillEditor
          key={`${editing.paymentId}-${editing.type}`}
          title={`${formatMonth(`${editRow.month}-01`)}, ${billLabels[editing.type]}`}
          bill={editBill}
          onSave={(amount) => update({ amount })}
          onMarkPaid={(amount) => update({ amount, paid: true })}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}