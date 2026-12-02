import { useCallback, useEffect, useState, type ReactNode } from "react";

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

function Panel({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Notifications" className="fixed inset-0 z-50 bg-black/40" onClick={onClose}>
      <div className="ml-auto mr-2 mt-14 w-[calc(100%-1rem)] max-w-md rounded-lg bg-white shadow-xl sm:mr-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
          <h2 className="font-semibold">Notifications</h2>
          <button autoFocus onClick={onClose} className="text-sm text-stone-600 hover:text-stone-900">Close</button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-3">{children}</div>
      </div>
    </div>
  );
}

interface Props {
  count: number;
  loading: boolean;
  emptyText: string;
  children: (close: () => void) => ReactNode; // the list of notifications
}

export default function NotificationShell({ count, loading, emptyText, children }: Props) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={count > 0 ? `Notifications, ${count} to review` : "Notifications, none"}
        className="relative rounded-full p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-teal-700"
      >
        <BellIcon />
        {count > 0 && (
          <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-700 px-1 text-xs font-medium text-white">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {open && (
        <Panel onClose={close}>
          {loading ? (
            <p className="p-2 text-sm text-stone-500">Checking...</p>
          ) : count === 0 ? (
            <p className="p-2 text-sm text-stone-600">{emptyText}</p>
          ) : (
            children(close)
          )}
        </Panel>
      )}
    </>
  );
}