import type { PriceChange } from "../api/types";
import { formatDate, money, percentChange, signedMoney } from "../lib/format";

// changes is sorted newest first.
export default function PriceHistory({ changes, initialLabel = "Initial price" }: { changes: PriceChange[]; initialLabel?: string }) {
  if (changes.length === 0) return <p className="text-sm text-stone-500">No price history yet.</p>;

  const first = changes[changes.length - 1];
  const latest = changes[0];
  const total = latest.newPrice - first.newPrice;

  return (
    <div>
      <p className="mb-3 text-sm text-stone-700">
        {changes.length === 1 ? (
          <>Price has stayed at {money(latest.newPrice)} since {formatDate(first.date)}.</>
        ) : (
          <>
            Started at {money(first.newPrice)} on {formatDate(first.date)}, now {money(latest.newPrice)}.{" "}
            <span className={`font-medium ${total >= 0 ? "text-teal-700" : "text-red-700"}`}>
              {total === 0 ? "No change overall." : `${total > 0 ? "Up" : "Down"} ${money(Math.abs(total))} (${percentChange(first.newPrice, latest.newPrice)}) in total.`}
            </span>
          </>
        )}
      </p>

      <div className="overflow-x-auto rounded border border-stone-200">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-stone-100 text-stone-600">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Date changed</th>
              <th className="px-3 py-2 text-right font-medium">Old price</th>
              <th className="px-3 py-2 text-right font-medium">New price</th>
              <th className="px-3 py-2 text-right font-medium">Change</th>
            </tr>
          </thead>
          <tbody>
            {changes.map((c) => {
              const diff = c.oldPrice === null ? 0 : c.newPrice - c.oldPrice;
              return (
                <tr key={c.id} className="border-t border-stone-200">
                  <td className="px-3 py-2">{formatDate(c.date)}</td>
                  <td className="px-3 py-2 text-right">{c.oldPrice === null ? "-" : money(c.oldPrice)}</td>
                  <td className="px-3 py-2 text-right font-medium">{money(c.newPrice)}</td>
                  <td className={`px-3 py-2 text-right font-medium ${c.oldPrice === null ? "text-stone-500" : diff > 0 ? "text-teal-700" : "text-red-700"}`}>
                    {c.oldPrice === null ? initialLabel : `${signedMoney(diff)} (${percentChange(c.oldPrice, c.newPrice)})`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}