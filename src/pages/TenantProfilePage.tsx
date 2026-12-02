import { useState, type FormEvent } from "react";
import { useOutletContext } from "react-router";
import { api } from "../api/api";
import type { TenantAccount, TenantOutletContext } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { useAction } from "../hooks/useAction";
import { useAsync } from "../hooks/useAsync";
import { today } from "../lib/format";
import { field, primaryBtn } from "../lib/ui";

const MAX_MB = 5;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const readOnlyField = `${field} cursor-not-allowed bg-stone-100 text-stone-600`;

function ProfileForm({ tenantId, profile, onSaved }: { tenantId: string; profile: TenantAccount; onSaved: () => Promise<void> }) {
  const { updateDisplayName } = useAuth();
  const [fullName, setFullName] = useState(profile.fullName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(profile.dateOfBirth ?? "");
  const [address, setAddress] = useState(profile.address ?? "");
  const [occupation, setOccupation] = useState(profile.occupation ?? "");
  const [emergencyName, setEmergencyName] = useState(profile.emergencyName ?? "");
  const [emergencyPhone, setEmergencyPhone] = useState(profile.emergencyPhone ?? "");
  const [citizenshipNumber, setCitizenshipNumber] = useState(profile.citizenshipNumber ?? "");
  const [card, setCard] = useState<File | null>(null);
  const [cardKey, setCardKey] = useState(0); // changing the key empties the file input
  const [cardError, setCardError] = useState<string | null>(null);
  const [showCard, setShowCard] = useState(false);
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();

  const incomplete = !profile.fullName || !profile.citizenshipCardUrl;

  function onCard(file: File | undefined) {
    setCardError(null);
    setSaved(false);
    if (!file) return setCard(null);
    if (!TYPES.includes(file.type)) setCardError("Use a JPG, PNG or WebP photo.");
    else if (file.size > MAX_MB * 1024 * 1024) setCardError(`The photo must be smaller than ${MAX_MB} MB.`);
    else return setCard(file);
    setCard(null);
    setCardKey((k) => k + 1);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaved(false);
    void run(async () => {
      const updated = await api.updateMyProfile(tenantId, {
        fullName, dateOfBirth, address, occupation, emergencyName, emergencyPhone, citizenshipNumber, newCitizenshipCard: card,
      });
      updateDisplayName(updated.fullName ?? updated.phone);
      setCard(null);
      setCardKey((k) => k + 1);
      await onSaved();
      setSaved(true);
    });
  }

  const section = "rounded-lg border border-stone-200 bg-white p-5";

  return (
    <form onSubmit={onSubmit} onChange={() => setSaved(false)} className="space-y-6">
      {incomplete && (
        <div role="status" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Your profile is not complete. Please add your full name and a photo of your citizenship card, so the owner has them on file.
        </div>
      )}

      <section className={section}>
        <h2 className="mb-1 text-lg font-medium">Login details</h2>
        <p className="mb-3 text-sm text-stone-600">The owner set these when creating your account. To change them, please contact the owner.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Phone number
            <input readOnly value={profile.phone} className={readOnlyField} />
          </label>
          <label className="block text-sm">
            Email
            <input readOnly value={profile.email} className={readOnlyField} />
          </label>
        </div>
      </section>

      <section className={section}>
        <h2 className="mb-3 text-lg font-medium">Personal details</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Full name (required)
            <input required autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={field} />
          </label>
          <label className="block text-sm">
            Date of birth
            <input type="date" max={today()} autoComplete="bday" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className={field} />
          </label>
          <label className="block text-sm sm:col-span-2">
            Permanent address
            <input autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} className={field} />
          </label>
          <label className="block text-sm">
            Occupation
            <input value={occupation} onChange={(e) => setOccupation(e.target.value)} className={field} />
          </label>
        </div>
      </section>

      <section className={section}>
        <h2 className="mb-1 text-lg font-medium">Emergency contact</h2>
        <p className="mb-3 text-sm text-stone-600">Someone the owner can call if they cannot reach you.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Contact name
            <input value={emergencyName} onChange={(e) => setEmergencyName(e.target.value)} className={field} />
          </label>
          <label className="block text-sm">
            Contact phone
            <input type="tel" inputMode="tel" value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} className={field} />
          </label>
        </div>
      </section>

      <section className={section}>
        <h2 className="mb-1 text-lg font-medium">Citizenship proof</h2>
        <p className="mb-3 text-sm text-stone-600">Only you and the owner can see this.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Citizenship number
            <input value={citizenshipNumber} onChange={(e) => setCitizenshipNumber(e.target.value)} className={field} />
          </label>
          <label className="block text-sm">
            {profile.citizenshipCardUrl ? "Replace card photo" : "Card photo"}
            <input
              key={cardKey}
              type="file"
              accept={TYPES.join(",")}
              onChange={(e) => onCard(e.target.files?.[0])}
              className={`${field} file:mr-3 file:rounded file:border-0 file:bg-stone-100 file:px-3 file:py-1`}
            />
          </label>
        </div>
        {cardError && <p role="alert" className="mt-2 text-sm text-red-700">{cardError}</p>}
        {card && <p className="mt-2 text-sm text-stone-700">New photo selected: {card.name}. Press Save profile to upload it.</p>}

        <p className="mt-3 text-sm">
          Current card: {profile.citizenshipCardUrl ? "uploaded" : <span className="text-amber-800">not uploaded yet</span>}
          {profile.citizenshipCardUrl && (
            <button type="button" onClick={() => setShowCard((v) => !v)} className="ml-3 text-teal-800 hover:underline">
              {showCard ? "Hide" : "View"}
            </button>
          )}
        </p>
        {showCard && profile.citizenshipCardUrl && (
          <img src={profile.citizenshipCardUrl} alt="Your citizenship card" className="mt-2 max-h-56 rounded border border-stone-200" />
        )}
      </section>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {saved && <p role="status" className="text-sm text-teal-800">Profile saved.</p>}
      <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Saving..." : "Save profile"}</button>
    </form>
  );
}

export default function TenantProfilePage() {
  const { tenantId } = useOutletContext<TenantOutletContext>();
  const profile = useAsync(() => api.getMyProfile(tenantId), [tenantId]);

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Profile</h1>
      {profile.error && <p role="alert" className="text-red-700">{profile.error}</p>}
      {profile.loading && !profile.data && <p className="text-stone-500">Loading your profile...</p>}
      {profile.data && <ProfileForm key={tenantId} tenantId={tenantId} profile={profile.data} onSaved={profile.reload} />}
    </section>
  );
}