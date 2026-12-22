export type Physical = {
  id: string;
  name: string;
  category: string;
  status: string;
  missingCosts: number;
  variants: number;
  units: number;
  gross: number;
  cost: number;
  unknownCost: boolean;
  conflicts: number;
  channels: string[];
  supplier: string;
  updated: number;
};
export interface Ledger {
  id: string;
  income: number;
  expenses: number;
  entries: number;
}
export type Audit = {
  physical: Physical[];
  ledger: Ledger[];
  missingLines: number;
  partial: boolean;
  at: number;
  clients: number;
  duplicates: { by: string; names: string[] }[];
};
