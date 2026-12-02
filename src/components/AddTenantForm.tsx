import { useState, type FormEvent } from "react";
import { api } from "../api/api";
import { useAction } from "../hooks/useAction";
import { field, primaryBtn } from "../lib/ui";

const MAX_MB = 5;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export interface CreatedTenant {
  phone: string;
  defaultPassword: string;
}

export default function AddTenantForm({ onCreated }: { onCreated: (created: CreatedTenant) => Promise<void> }) {
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [card, setCard] = useState<File | null>(null);
  const [cardKey, setCardKey] = useState(0); // changing the key empties the file input
  const [cardError, setCardError] = useState<string | null>(null);
  const { busy, error, run } = useAction();

  function onCard(file: File | undefined) {
    setCardError(null);
    if (!file) return setCard(null);
    if (!TYPES.includes(file.type)) setCardError("Use a JPG, PNG or WebP photo.");
    else if (file.size > MAX_MB * 1024 * 1024) setCardError(`The photo must be smaller than ${MAX_MB} MB.`);
    else return setCard(file);
    setCard(null);
    setCardKey((k) => k + 1);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const { tenant, defaultPassword } = await api.createTenant({ phone, email, fullName, citizenshipCard: card });
      setPhone("");
      setEmail("");
      setFullName("");
      setCard(null);
      setCardKey((k) => k + 1);
      await onCreated({ phone: tenant.phone, defaultPassword });
    });
  }

  return (
    <form onSubmit={onSubmit} className="rounded-lg border border-stone-200 bg-white p-5">
      <h2 className="mb-1 text-lg font-medium">Create tenant account</h2>
      <p className="mb-3 text-sm text-stone-600">Phone and email create the login. Name and citizenship card are optional here, and the tenant can add them after logging in.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          Phone number
          <input required type="tel" inputMode="tel" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
        </label>
        <label className="block text-sm">
          Email (Gmail)
          <input required type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
        <label className="block text-sm">
          Full name (optional)
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={field} />
        </label>
        <label className="block text-sm">
          Citizenship card photo (optional)
          <input key={cardKey} type="file" accept={TYPES.join(",")} onChange={(e) => onCard(e.target.files?.[0])} className={`${field} file:mr-3 file:rounded file:border-0 file:bg-stone-100 file:px-3 file:py-1`} />
        </label>
      </div>
      {cardError && <p role="alert" className="mt-2 text-sm text-red-700">{cardError}</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className={`${primaryBtn} mt-4`}>{busy ? "Creating..." : "Create account"}</button>
    </form>
  );
}