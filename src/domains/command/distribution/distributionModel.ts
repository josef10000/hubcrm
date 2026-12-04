import { useState, useEffect } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
export type Publication = {
  id: string;
  product: string;
  creative: string;
  channel: string;
  profile: string;
  niche: string;
  url: string;
  published: string;
  visits?: number | null;
  views: number | null;
  clicks: number | null;
  sales: number | null;
  source: string;
  updated: string;
  checkoutSales?: number;
  checkoutChecked?: string;
};
export type Commission = {
  id: string;
  product: string;
  platform: string;
  url: string;
  cents: number;
  status: string;
  publication: string;
};
export type Review = {
  id: string;
  product: string;
  week: string;
  action: string;
};
export const field =
  "rounded-lg border border-white/20 bg-slate-900 px-3 py-2 text-white min-w-0";
export const panel = "space-y-3 rounded-xl border border-white/15 p-4";
export const stages = ["Prevista", "Confirmada", "Paga", "Estornada"];
export const date = (day: Date) =>
  new Date(day.getTime() - day.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export function useRecords<T extends { id: string }>(
  org: string,
  name: string,
) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(
    () =>
      onSnapshot(
        collection(db, "organizations", org, name),
        (snap) => {
          setRows(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T));
          setError(false);
        },
        () => {
          setRows(null);
          setError(true);
        },
      ),
    [org, name],
  );
  return { rows, error };
}
export function webUrl(value: string) {
  const url = new URL(value);
  if (!["https:", "http:"].includes(url.protocol))
    throw new Error("Informe um link HTTP ou HTTPS.");
  return url.href;
}
