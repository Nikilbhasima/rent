import type { RoomStatus } from "../api/types";

export default function StatusBadge({ status }: { status: RoomStatus }) {
  const style = status === "rented" ? "bg-teal-100 text-teal-800" : "bg-amber-100 text-amber-800";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>{status === "rented" ? "Rented" : "Vacant"}</span>;
}