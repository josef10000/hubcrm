import { it, expect } from "vitest";
import { memoryId, revise, empty } from "@/shared/memory/library";
import { buildStudioGraph } from "./studioGraph";
it("maps only approved memories and links them bidirectionally without altering other records", () => {
  const base = { ...empty, title: "Teste", body: "A", source: "Hub", evidence: "Feito" };
  const one = revise(undefined, base, "Aprovada");
  const two = revise(
    undefined,
    { ...base, body: "B", links: [memoryId(one.id), "studio:canvas:c"] },
    "Aprovada",
  );
  const nodes = buildStudioGraph({
    ideas: [],
    products: [],
    icps: [],
    funnels: [],
    creatives: [],
    blueprints: [],
    canvases: [{ id: "c", title: "Prancheta" }],
    orgId: "x",
    standalone: true,
    memories: [one, two, revise(undefined, base), revise(undefined, base, "Lixeira")],
  });
  expect(nodes).toHaveLength(3);
  expect(nodes.find((n) => n.sourceId === two.id)?.relations).toHaveLength(2);
  expect(nodes.find((n) => n.sourceId === one.id)?.relations[0].id).toBe(memoryId(two.id));
});
