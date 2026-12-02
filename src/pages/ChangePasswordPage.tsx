import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { api } from "../api/api";
import { useAuth } from "../auth/AuthContext";
import { useAction } from "../hooks/useAction";
import { field, primaryBtn } from "../lib/ui";

export default function ChangePasswordPage() {
  const { session, passwordChanged } = useAuth();
  const navigate = useNavigate();
  const forced = session?.mustChangePassword ?? false;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const { busy, error, run } = useAction();

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      if (next !== confirm) throw new Error("The new passwords do not match.");
      await api.changePassword(session?.tenantId ?? "", current, next);
      passwordChanged();
      navigate("/tenant", { replace: true });
    });
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-4 rounded-lg border border-stone-200 bg-white p-6">
      <div>
        <h1 className="text-xl font-semibold">{forced ? "Set your own password" : "Change password"}</h1>
        {forced && <p className="mt-1 text-sm text-stone-600">Your account started with a default password from the owner. Choose a new one to continue.</p>}
      </div>
      <label className="block text-sm font-medium">
        {forced ? "Default password" : "Current password"}
        <input type="password" required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={field} />
      </label>
      <label className="block text-sm font-medium">
        New password (at least 8 characters)
        <input type="password" required minLength={8} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={field} />
      </label>
      <label className="block text-sm font-medium">
        Confirm new password
        <input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className={`${primaryBtn} w-full`}>{busy ? "Saving..." : "Save password"}</button>
    </form>
  );
}