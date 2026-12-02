import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

interface Props {
  name: string;
  subtitle?: string;
  locked?: boolean; // true until the tenant sets a new password: only Log out is available
  onLogout: () => void;
  links?: { to: string; label: string }[];
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

const item = "block w-full px-4 py-2 text-left text-sm text-stone-800 hover:bg-stone-100 focus-visible:bg-stone-100 focus-visible:outline-none";
const TENANT_LINKS = [
  { to: "/tenant/profile", label: "Profile" },
  { to: "/tenant/password", label: "Change password" },
];
export default function ProfileMenu({ name, subtitle, locked = false, links = TENANT_LINKS, onLogout }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const initials = initialsOf(name);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}t
        aria-controls="profile-menu"
        aria-label={`Account menu for ${name}`}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-teal-700"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-sm font-medium text-white">
          {initials ? <span aria-hidden="true">{initials}</span> : <PersonIcon />}
        </span>
        <span className="hidden max-w-32 truncate text-sm text-stone-700 sm:inline">{name}</span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-stone-500" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div id="profile-menu" className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-lg">
          <div className="border-b border-stone-200 px-4 py-3">
            <p className="truncate text-sm font-medium">{name}</p>
            {subtitle && <p className="text-xs text-stone-500">{subtitle}</p>}
          </div>
                    {!locked &&
            links.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={item}>{l.label}</Link>
            ))}
          <button
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className={`${item} ${!locked && links.length > 0 ? "border-t border-stone-200" : ""}`}
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}