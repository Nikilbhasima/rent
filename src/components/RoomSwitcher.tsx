import type { MyRoom } from "../api/types";
import { money } from "../lib/format";

interface Props {
  rooms: MyRoom[];
  selectedId?: string;
  onSelect: (tenancyId: string) => void;
}

export default function RoomSwitcher({ rooms, selectedId, onSelect }: Props) {
  if (rooms.length < 2) return null;

  return (
    <div role="group" aria-label="Choose a room" className="flex flex-wrap gap-2">
      {rooms.map((r) => {
        const active = r.tenancyId === selectedId;
        return (
          <button
            key={r.tenancyId}
            onClick={() => onSelect(r.tenancyId)}
            aria-pressed={active}
            className={`rounded-md border px-4 py-2 text-left text-sm ${active ? "border-teal-700 bg-teal-50 text-teal-900" : "border-stone-300 bg-white hover:bg-stone-100"}`}
          >
            <span className="block font-medium">{r.flatName}, {r.roomName}</span>
            <span className="block text-xs text-stone-500">{money(r.monthlyRent)} per month</span>
          </button>
        );
      })}
    </div>
  );
}