import { useState, type FormEvent } from "react";
import { Navigate } from "react-router";
import { homePath, useAuth } from "../auth/AuthContext";
import { useAction } from "../hooks/useAction";
import { field, primaryBtn } from "../lib/ui";

export default function LoginPage() {
  const { session, login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, run } = useAction();

  // After a successful login the session is set, and this sends the user to the right place.
  if (session) return <Navigate to={homePath(session)} replace />;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await login(identifier, password);
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-lg border border-stone-200 bg-white p-6">
        <h1 className="text-xl font-semibold text-teal-800">Log in</h1>
        <label className="block text-sm font-medium">
          Email or phone number
          <input required autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} className={field} />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className={`${primaryBtn} w-full`}>
          {busy ? "Logging in..." : "Log in"}
        </button>
        <div className="space-y-1 text-xs text-stone-500">
          <p>Demo owner: owner@example.com / password123</p>
          <p>Demo tenant: 9841000001 / tenant123</p>
        </div>
      </form>
    </div>
  );
}