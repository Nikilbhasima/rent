import type { ComplaintCategory, ComplaintStatus } from "../api/types";

export const STATUSES: ComplaintStatus[] = ["pending", "in_progress", "completed"];

export const statusLabels: Record<ComplaintStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
};

export const statusStyles: Record<ComplaintStatus, string> = {
  pending: "bg-red-100 text-red-800",
  in_progress: "bg-amber-100 text-amber-800",
  completed: "bg-teal-100 text-teal-800",
};

export const dotStyles: Record<ComplaintStatus, string> = {
  pending: "bg-red-600",
  in_progress: "bg-amber-500",
  completed: "bg-teal-600",
};

export const categoryLabels: Record<ComplaintCategory, string> = {
  plumbing: "Plumbing",
  electrical: "Electrical",
  water: "Water supply",
  cleaning: "Cleaning",
  noise: "Noise",
  other: "Other",
};

export const CATEGORIES = Object.keys(categoryLabels) as ComplaintCategory[];