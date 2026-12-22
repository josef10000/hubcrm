export type CostRow = {
  id: string;
  name: string;
  count: number;
  completed: number;
  cost: number;
  estimates: number;
  unknown: number;
};
export type Insight = {
  suppliers: { name: string; value: number }[];
  agents: CostRow[];
  flows: CostRow[];
  partial: boolean;
  invalid: number;
};
export type Row = Record<string, unknown>;
export function operationalCosts(
  purchases: Row[],
  executions: Row[],
  runs: Row[],
  names: Map<string, string>,
  partial: boolean,
): Insight {
  let invalid = 0;
  const suppliers = new Map<string, { name: string; value: number }>();
  for (const order of purchases) {
    if (order.status === 'cancelled') continue;
    if (!Array.isArray(order.lines)) {
      invalid++;
      continue;
    }
    const id = String(order.supplierId || order.supplierName || 'unknown');
    const row = suppliers.get(id) || { name: String(order.supplierName || 'Sem fornecedor'), value: 0 };
    for (const line of order.lines) {
      if (
        !Number.isSafeInteger(line?.qtyReceived) ||
        line.qtyReceived < 0 ||
        !Number.isSafeInteger(line?.unitCostCents) ||
        line.unitCostCents < 0
      ) {
        invalid++;
        continue;
      }
      row.value += line.qtyReceived * line.unitCostCents;
    }
    if (row.value) suppliers.set(id, row);
  }
  function group(entries: Row[], agent: boolean) {
    const groups = new Map<string, CostRow>();
    for (const e of entries) {
      const id = String(agent ? e.agentId : e['flow.id']);
      const name = agent ? names.get(id) : String(e['flow.name'] || 'Automação');
      const row = groups.get(id) || {
        id,
        name: name || 'Agente sem cadastro',
        count: 0,
        completed: 0,
        cost: 0,
        estimates: 0,
        unknown: 0,
      };
      row.count++;
      if (e.status === 'completed') row.completed++;
      if (
        agent &&
        typeof e.actualCostCents === 'number' &&
        Number.isSafeInteger(e.actualCostCents) &&
        e.actualCostCents >= 0
      ) {
        row.cost += e.actualCostCents;
        if (e.costEstimated) row.estimates++;
      } else row.unknown++;
      groups.set(id, row);
    }
    return [...groups.values()].sort((a, b) => b.cost - a.cost || b.count - a.count);
  }
  return {
    suppliers: [...suppliers.values()].sort((a, b) => b.value - a.value),
    agents: group(executions, true),
    flows: group(runs, false),
    partial,
    invalid,
  };
}
