import type { OfficeRuntimeEvent } from './useOfficeRuntime';
import { createContext, useEffect, useRef, useState } from "react";
import type { Transaction } from "@/types";
import { localDateKey } from "./officeModel";

export const OfficeSale = createContext(0);

export function paidSales(rows: Transaction[], day: string) {
  return rows
    .filter(
      (row) =>
        row.type === "INCOME" &&
        row.status === "PAID" &&
        row.amount > 0 &&
        (row.offerId ||
          /^(sales?|vendas?|checkout)$/i.test(row.categoryId) ||
          /\bvendas?\b/i.test(row.categoryName ?? "")) &&
        localDateKey(new Date(row.paymentDate ?? row.date)) === day,
    )
    .map((row) => row.id);
}

// The first snapshot establishes a baseline. A reconnect or an edited receipt must not replay a sale.
export function useSaleReaction(rows: Transaction[] | undefined, scope: string) {
  const history = useRef<{ scope: string; seen: Set<string> } | null>(null);
  const [reaction, setReaction] = useState({ scope: "", until: 0 });
  useEffect(() => {
    if (!rows) return;
    const ids = paidSales(rows, localDateKey());
    if (history.current?.scope !== scope) {
      history.current = { scope, seen: new Set(ids) };
      return;
    }
    const { seen } = history.current;
    if (ids.some((id) => !seen.has(id))) {
      ids.forEach((id) => seen.add(id));
      setReaction({ scope, until: Date.now() + 2600 });
    }
  }, [rows, scope]);
  return reaction.scope === scope ? reaction.until : 0;
}

export const OfficeSignal=createContext<{online?:boolean;events?:OfficeRuntimeEvent[]}>({});
