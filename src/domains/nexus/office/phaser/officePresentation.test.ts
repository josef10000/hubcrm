import { describe, expect, it } from "vitest";
import { compactAgentState, nightIntensity } from "./officePresentation";

describe("compact office presentation", () => {
  it("keeps action states visible and shows rest only on interaction", () => {
    expect(compactAgentState("working", false).label).toBe("Em tarefa");
    expect(compactAgentState("review", false).label).toBe("Revisão");
    expect(compactAgentState("blocked", false).label).toBe("Bloqueado");
    expect(compactAgentState("break", false).label).toBe("");
    expect(compactAgentState("break", true).label).toBe("Descanso");
    expect(compactAgentState("idle", true).label).toBe("");
  });
  it("always preserves a minimum usable night light", () => {
    expect(nightIntensity(0)).toBe(25);
    expect(nightIntensity(200)).toBe(100);
    expect(nightIntensity(NaN)).toBe(75);
  });
});
