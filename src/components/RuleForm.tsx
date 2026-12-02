import { useState, type FormEvent } from "react";
import type { House, Rule, RuleInput } from "../api/types";
import { useAction } from "../hooks/useAction";
import { field, primaryBtn, secondaryBtn } from "../lib/ui";

interface Props {
  house: House;
  initial?: Rule; // set when editing
  onSubmit: (input: RuleInput) => Promise<void>;
  onCancel: () => void;
}

export default function RuleForm({ house, initial, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [details, setDetails] = useState(initial?.details ?? "");
  const [scope, setScope] = useState<"house" | "all">(initial && initial.houseId === null ? "all" : "house");
  const { busy, error, run } = useAction();
  const editing = initial !== undefined;

  function submit(e: FormEvent) {
    e.preventDefault();
    void run(() => onSubmit({ houseId: scope === "all" ? null : house.id, title, details }));
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="mb-3 text-lg font-medium">{editing ? `Edit "${initial.title}"` : "Add a rule"}</h2>

      <div className="space-y-3">
        <label className="block text-sm">
          Title
          <input required autoFocus maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="For example: Paint the room when you leave" className={field} />
        </label>
        <label className="block text-sm">
          Explain the rule
          <textarea required rows={4} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Say clearly what the tenant must do, and what happens if they do not." className={field} />
          <span className="mt-1 block text-right text-xs text-stone-500">{details.length} of 1000</span>
        </label>

        <fieldset>
          <legend className="mb-1 text-sm">This rule applies to</legend>
          <div className="space-y-1 text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="rule-scope" checked={scope === "house"} onChange={() => setScope("house")} className="h-4 w-4 accent-teal-700" />
              Only {house.name}
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="rule-scope" checked={scope === "all"} onChange={() => setScope("all")} className="h-4 w-4 accent-teal-700" />
              All houses
            </label>
          </div>
        </fieldset>
      </div>

      <p className="mt-3 text-xs text-stone-500">Saving asks the tenants it applies to accept the rules again.</p>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Saving..." : editing ? "Save changes" : "Add rule"}</button>
        <button type="button" onClick={onCancel} className={secondaryBtn}>Cancel</button>
      </div>
    </form>
  );
}