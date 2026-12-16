import { comparisonResults } from "./library";
import { describe, it, expect } from "vitest";
import { approved, issue, revise, restore, empty, storageKey, expired } from "./library";
const scope = { orgId: "org", userId: "uid" };
const item = revise(
  undefined,
  { ...empty, title: "Preço", body: "Teste A", source: "Relatório", evidence: "Grupo A", agents: ["agent"] },
  "Aprovada",
);
describe("Memórias do Hub", () => {
  it("limits export to active, approved and explicitly permitted records", () => {
    expect(approved([item], "other")).toEqual([]);
    expect(approved([item], "agent")[0]).toMatchObject({ title: item.title });
    expect(approved([item], "agent")[0]).not.toHaveProperty("history");
    for (const record of [
      revise(item, item, "Lixeira"),
      revise(item, item),
      revise(item, item, "Rejeitada"),
      { ...item, expires: "2020-01-01" },
      revise(item, { ...item, category: "Pessoal" }, "Aprovada"),
    ])
      expect(approved([record], "agent")).toEqual([]);
  });
  it("invalidates approval on edit and retains history", () => {
    const next = revise(item, { ...item, body: "Teste B" });
    expect(next.history[0].body).toBe(item.body);
    expect(next.state).toBe("Em análise");
    expect(() => revise(next, { ...next, evidence: "" }, "Aprovada")).toThrow();
    expect(expired({ ...next, expires: "2020-02-02" })).toBe(true);
  });
  it("protects signed-in user and organization scopes and rejects untrusted backup approvals", () => {
    const json = JSON.stringify({ ...scope, version: 1, records: [item] });
    expect(storageKey(scope)).not.toBe(storageKey({ ...scope, userId: "other" }));
    expect(() => restore(json, { ...scope, orgId: "other" }, [])).toThrow();
    expect(() => restore(json, { ...scope, userId: "other" }, [])).toThrow();
    expect(restore(json, scope, [])[0]).toMatchObject({ state: "Em análise", agents: [] });
    expect(restore(json, scope, [item])).toEqual([item]);
  });
  it("flags potential contradictions and duplicate text", () => {
    const different = revise(undefined, { ...item, title: "PRECO", body: "Teste B" });
    expect(issue(different, [item])).toContain("divergentes");
    expect(issue({ ...item, title: "Custo" }, [item])).toContain("duplicado");
    expect(approved([item, different], "agent")).toEqual([]);
  });
});

it("leaves out local evidence, sensitive content, and histories from approved packages", () => {
  const note = revise(
    undefined,
    {
      ...empty,
      title: "Estratégia",
      type: "Decisão",
      source: "wiki",
      body: "Separar os canais",
      agents: ["davinci"],
    },
    "Aprovada",
  );
  expect(approved([note], "davinci")[0]).not.toHaveProperty("source");
  expect(approved([{ ...note, body: "Meu CPF" }], "davinci")).toEqual([]);
  expect(approved([{ ...note, subject: "Financeiro" }], "davinci")).toEqual([]);
});
it("checks denominators and shows observed percentage points without estimating impact", () => {
  const comparison = {
    control: { visitors: 100, conversions: 5 },
    variant: { visitors: 200, conversions: 20 },
  };
  expect(comparisonResults(comparison).points).toBeCloseTo(5);
  expect(() =>
    revise(undefined, { ...item, comparison: { ...comparison, control: { visitors: 0, conversions: 5 } } }),
  ).toThrow();
  expect(() =>
    revise(undefined, { ...item, comparison: { ...comparison, control: { visitors: 4, conversions: 5 } } }),
  ).toThrow();
});
