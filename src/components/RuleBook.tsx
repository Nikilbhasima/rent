import type { Rule } from "../api/types";
import { ordinal } from "../lib/format";

export default function RuleBook({ rentDueDay, rules }: { rentDueDay: number; rules: Rule[] }) {
  return (
    <ol className="space-y-3">
      <li className="rounded-lg border border-stone-200 bg-white p-4">
        <h3 className="font-medium"><span className="mr-2 text-stone-500">1.</span>Rent due date</h3>
        <p className="mt-1 text-sm text-stone-700">
          Rent must be paid by the {ordinal(rentDueDay)} of every month. After that day, unpaid rent is shown as overdue.
        </p>
      </li>
      {rules.map((r, i) => (
        <li key={r.id} className="rounded-lg border border-stone-200 bg-white p-4">
          <h3 className="font-medium"><span className="mr-2 text-stone-500">{i + 2}.</span>{r.title}</h3>
          <p className="mt-1 whitespace-pre-line text-sm text-stone-700">{r.details}</p>
        </li>
      ))}
    </ol>
  );
}