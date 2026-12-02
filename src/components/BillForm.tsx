import { useState, type FormEvent } from "react";
import { api } from "../api/api";
import type { BillType } from "../api/types";
import { billLabels, currentMonth, formatMonth } from "../lib/format";

interface Props {
  tenancyId: string;
  monthlyRent: number;
  onSaved: () => Promise<void>;
}

export default function BillForm({ tenancyId, monthlyRent, onSaved }: Props) {
  const month = currentMonth();
  const [type, setType] = useState<BillType>("electricity");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onTypeChange(next: BillType) {
    setType(next);
    setError(null);
    if (next === "rent" && amount === "") setAmount(String(monthlyRent));
  }

  async function save(paid: boolean) {
    setError(null);
    setBusy(true);
    try {
      await api.addBill(tenancyId, month, type, Number(amount), paid);
      setAmount("");
      await onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the bill.");
    } finally {
      setBusy(false);
    }
  }

  const field = "mt-1 rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/30";

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void save(false);
      }}
      className="mb-4 rounded border border-stone-200 bg-stone-50 p-3"
    >
      <h3 className="mb-2 text-sm font-medium">Add bill for {formatMonth(`${month}-01`)}</h3>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block text-sm">
          Bill
          <select value={type} onChange={(e) => onTypeChange(e.target.value as BillType)} className={`${field} block`}>
            {(Object.keys(billLabels) as BillType[]).map((t) => (
              <option key={t} value={t}>{billLabels[t]}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Amount (Rs.)
          <input type="number" min="0" step="any" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} block w-36`} />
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