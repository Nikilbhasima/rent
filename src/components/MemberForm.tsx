import { useState, type FormEvent } from "react";
import type { Member, MemberInput, MemberType } from "../api/types";
import { useAction } from "../hooks/useAction";
import { today } from "../lib/format";
import { field, primaryBtn, secondaryBtn } from "../lib/ui";

const SUGGESTIONS: Record<MemberType, string[]> = {
  family: ["Wife", "Husband", "Son", "Daughter", "Father", "Mother", "Brother", "Sister"],
  friend: ["Friend", "Colleague", "Classmate", "Roommate"],
};

interface Props {
  initial?: Member; // set when editing
  onSubmit: (input: MemberInput) => Promise<void>;
  onCancel: () => void;
}

export default function MemberForm({ initial, onSubmit, onCancel }: Props) {
  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [type, setType] = useState<MemberType>(initial?.type ?? "family");
  const [relationship, setRelationship] = useState(initial?.relationship ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(initial?.dateOfBirth ?? "");
  const [occupation, setOccupation] = useState(initial?.occupation ?? "");
  const { busy, error, run } = useAction();
  const editing = initial !== undefined;

  function submit(e: FormEvent) {
    e.preventDefault();
    void run(() => onSubmit({ fullName, type, relationship, phone, dateOfBirth, occupation }));
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="mb-3 text-lg font-medium">{editing ? `Edit ${initial.fullName}` : "Add a member"}</h2>

      <fieldset className="mb-3">
        <legend className="mb-1 text-sm">This person is a</legend>
        <div className="flex gap-5 text-sm">
          {(["family", "friend"] as const).map((t) => (
            <label key={t} className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="member-type" checked={type === t} onChange={() => setType(t)} className="h-4 w-4 accent-teal-700" />
              {t === "family" ? "Family member" : "Friend"}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          Full name (required)
          <input required autoFocus value={fullName} onChange={(e) => setFullName(e.target.value)} className={field} />
        </label>
        <label className="block text-sm">
          Relationship to you
          <input list="relationship-options" value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder={type === "family" ? "Wife, Son..." : "Friend, Colleague..."} className={field} />
          <datalist id="relationship-options">
            {SUGGESTIONS[type].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <label className="block text-sm">
          Phone number (optional)
          <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
        </label>
        <label className="block text-sm">
          Date of birth (optional)
          <input type="date" max={today()} value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className={field} />
        </label>
        <label className="block text-sm sm:col-span-2">
          Occupation (optional)
          <input value={occupation} onChange={(e) => setOccupation(e.target.value)} className={field} />
        </label>
      </div>

      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={busy} className={primaryBtn}>
          {busy ? "Saving..." : editing ? "Save changes" : "Add member"}
        </button>
        <button type="button" onClick={onCancel} className={secondaryBtn}>Cancel</button>
      </div>
    </form>
  );
}