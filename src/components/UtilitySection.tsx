import { useState } from "react";
import { api } from "../api/api";
import type { Bill, BillType, Payment } from "../api/types";
import { useAction } from "../hooks/useAction";
import { billLabels, currentMonth, formatMonth, money } from "../lib/format";

const TYPES: BillType[] = ["electricity", "water"];

const field =
  "mt-1 block rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/30";

const sum = (bills: Bill[]) => bills.reduce((total, b) => total + b.amount, 0);

interface Props {
  tenancyId: string;
  rows: Payment[];
  readOnly: boolean;
  onChange: () => Promise<void>;
}

function UtilityForm({ tenancyId, onChange }: Pick<Props, "tenancyId" | "onChange">) {
  const month = currentMonth();
  const [type, setType] = useState<BillType>("electricity");
  const [amount, setAmount] = useState("");
  const { busy, error, run } = useAction();

  const save = (paid: boolean) =>
    run(async () => {
      await api.addBill(tenancyId, month, type, Number(amount), paid);
      setAmount("");
      await onChange();
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save(false);
      }}
      className="mb-3 rounded border border-stone-200 bg-stone-50 p-3"
    >
      <h4 className="mb-2 text-sm font-medium">Add bill for {formatMonth(`${month}-01`)}</h4>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block text-sm">
          Bill
          <select value={type} onChange={(e) => setType(e.target.value as BillType)} className={field}>
            {TYPES.map((t) => (
              <option key={t} value={t}>{billLabels[t]}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Amount (Rs.)
          <input type="number" required min="0" step="any" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} w-36`} />
        </label>
        <button type="submit" disabled={busy} className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60">
          Add
        </button>
        <button type="button" disabled={busy} onClick={() => void save(true)} className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60">
          Paid
        </button>
      </div>
      <p className="mt-2 text-xs text-stone-500">Add saves the bill as unpaid (shown in red). Paid saves it as already paid.</p>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </form>
  );
}

interface EditorProps {
  title: string;
  bill: Bill | null; // null means the bill has not been added yet
  onSave: (amount: number) => Promise<void>;
  onMarkPaid: (amount: number) => Promise<void>;
  onClose: () => void;
}

function BillEditor({ title, bill, onSave, onMarkPaid, onClose }: EditorProps) {
  const [amount, setAmount] = useState(bill ? String(bill.amount) : "");
  const { busy, error, run } = useAction();
  const status = bill === null ? "not added yet" : bill.paid ? "paid" : "unpaid";

  return (
    <div className="mt-3 rounded border border-stone-300 bg-stone-50 p-3">
      <p className="mb-2 text-sm font-medium">
        {title}{" "}
        <span className={bill?.paid ? "text-teal-700" : bill ? "text-red-700" : "text-stone-500"}>({status})</span>
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="block text-sm">
          Amount (Rs.)
          <input type="number" min="0" step="any" inputMode="decimal" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} w-36`} />
        </label>
        <button
          disabled={busy}
          onClick={() => run(() => onSave(Number(amount)))}
          className={bill ? "rounded-md border border-stone-300 bg-white px-3 py-2 text-sm hover:bg-stone-100 disabled:opacity-60" : "rounded-md bg-red-700 px-3 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"}
        >
          {bill ? "Save amount" : "Add"}
        </button>
        {!bill?.paid && (
          <button disabled={busy} onClick={() => run(() => onMarkPaid(Number(amount)))} className="rounded-md bg-teal-700 px-3 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60">
            {bill ? "Mark paid" : "Paid"}
          </button>
        )}
        <button onClick={onClose} className="px-2 py-2 text-sm text-stone-600 hover:text-stone-900">Close</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}

export default function UtilitySection({ tenancyId, rows, readOnly, onChange }: Props) {
  const [editing, setEditing] = useState<{ paymentId: string; type: BillType } | null>(null);

  // Past tenants only show months that had a bill. The current tenant also shows rent-only months, so a bill can be added there.
  const tableRows = (readOnly ? rows.filter((r) => r.electricity || r.water) : rows).map((r) => {
    const bills = TYPES.map((t) => r[t]).filter((b): b is Bill => b !== null);
    const billed = sum(bills);
    const paid = sum(bills.filter((b) => b.paid));
    return { ...r, billed, paid, pending: billed - paid };
  });

  const editRow = editing ? rows.find((r) => r.id === editing.paymentId) : undefined;

  async function save(amount: number, markPaid: boolean) {
    if (!editing || !editRow) return;
    if (editRow[editing.type] === null) {
      await api.addBill(tenancyId, editRow.month, editing.type, amount, markPaid);
    } else {
      await api.updateBill(editRow.id, editing.type, markPaid ? { amount, paid: true } : { amount });
    }
    await onChange();
    setEditing(null);
  }

  return (
    <section>
      <h3 className="mb-2 font-medium">Electricity and water bills</h3>

      {!readOnly && <UtilityForm tenancyId={tenancyId} onChange={onChange} />}

      {tableRows.length === 0 ? (
        <p className="text-sm text-stone-500">No bills recorded yet.</p>
      ) : (
        <div className="overflow-x-auto rounded border border-stone-200">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-stone-100 text-stone-600">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Month</th>
                <th className="px-3 py-2 text-right font-medium">Electricity</th>
                <th className="px-3 py-2 text-right font-medium">Water</th>
                <th className="px-3 py-2 text-right font-medium">Total billed</th>
                <th className="px-3 py-2 text-right font-medium">Paid</th>
                <th className="px-3 py-2 text-right font-medium">Pending</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((r) => (
                <tr key={r.id} className="border-t border-stone-200">
                  <td className="px-3 py-2">{formatMonth(`${r.month}-01`)}</td>
                  {TYPES.map((t) => {
                    const bill = r[t];
                    return (
                      <td key={t} className="px-3 py-2 text-right">
                        {bill ? (
                          readOnly ? (
                            <span>{money(bill.amount)}</span>
                          ) : (
                            <button
                              onClick={() => setEditing({ paymentId: r.id, type: t })}
                              title="Click to update or mark paid"
                              className={`rounded px-1 hover:bg-stone-100 hover:underline ${bill.paid ? "" : "font-medium text-red-700"}`}
                            >
                              {money(bill.amount)}
                            </button>
                          )
                        ) : readOnly ? (
                          <span className="text-stone-400">-</span>
                        ) : (
                          <button
                            onClick={() => setEditing({ paymentId: r.id, type: t })}
                            title={`Add ${billLabels[t].toLowerCase()} for this month`}
                            className="rounded px-1 text-teal-800 hover:bg-stone-100 hover:underline"
                          >
                            + Add
                          </button>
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
      )}

      {editRow && editing && (
        <BillEditor
          key={`${editing.paymentId}-${editing.type}`}
          title={`${formatMonth(`${editRow.month}-01`)}, ${billLabels[editing.type]}`}
          bill={editRow[editing.type]}
          onSave={(amount) => save(amount, false)}
          onMarkPaid={(amount) => save(amount, true)}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}