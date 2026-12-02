import type { BillType } from "../api/types";

export const money = (n: number) => `Rs. ${n.toLocaleString()}`;

export const billLabels: Record<BillType, string> = {
  electricity: "Electricity bill",
  water: "Water bill",
};

// Current month as "2026-11", in local time.
export const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// Parsed as local time. new Date("2026-03-01") is UTC and can show the previous day in some time zones.
const toDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d ?? 1);
};

export const formatDate = (iso: string) =>
  toDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const formatMonth = (iso: string) =>
  toDate(iso).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

// Today as "2026-11-24", in local time.
export const today = () => `${currentMonth()}-${String(new Date().getDate()).padStart(2, "0")}`;

export const signedMoney = (n: number) => `${n > 0 ? "+" : n < 0 ? "-" : ""}Rs. ${Math.abs(n).toLocaleString()}`;

export const percentChange = (from: number, to: number) => {
  const p = Number((((to - from) / from) * 100).toFixed(1));
  return `${p > 0 ? "+" : ""}${p}%`;
};

// Age in whole years from an ISO date of birth.
export const ageFrom = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  const now = new Date();
  const hadBirthday = now.getMonth() + 1 > m || (now.getMonth() + 1 === m && now.getDate() >= d);
  return now.getFullYear() - y - (hadBirthday ? 0 : 1);
};

// For an ISO date and time such as "2026-11-24T09:30:00.000Z", shown in the viewer's local time.
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

// 1 becomes "1st", 5 becomes "5th", 22 becomes "22nd".
export const ordinal = (n: number) => {
  const v = n % 100;
  const suffix = v >= 11 && v <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${suffix}`;
};