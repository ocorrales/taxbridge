import { Filing } from "./filing";

const KEY = "5472_filings";

export function listFilings(): Filing[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") as Filing[]; } catch { return []; }
}

export function saveFiling(filing: Filing) {
  const all = listFilings();
  const next = { ...filing, updatedAt: new Date().toISOString() };
  const index = all.findIndex((item) => item.id === filing.id);
  if (index >= 0) all[index] = next; else all.unshift(next);
  localStorage.setItem(KEY, JSON.stringify(all));
  return next;
}

export function removeFiling(id: string) {
  localStorage.setItem(KEY, JSON.stringify(listFilings().filter((item) => item.id !== id)));
}

export function clearFilings() { localStorage.removeItem(KEY); }
