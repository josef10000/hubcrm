import { it, expect } from "vitest";
import { apply, command, emptyBoard, page, used, type Command } from "./flow";
const now = Date.UTC(2026, 8, 1);
const project = {
  action: "project",
  project: "Alpha",
  limit: 100,
  memory: "TEST",
} as const;
const task = {
  action: "create",
  project: "Alpha",
  title: "Landing",
  brief: "Test",
  url: "",
  kind: "Página",
  reserve: 75,
} as const;
const decision = {
  action: "decision",
  id: "a",
  decision: "Aprovar",
  reason: "ok",
  cost: 0,
} as const;
const start = apply(emptyBoard(), project, now, "p", false);
const open = apply(start, task, now, "a", false);
const review = apply(
  open,
  { action: "review", id: "a", url: "", evidence: "tested" },
  now,
  "b",
  false,
);
const approved = apply(review, decision, now, "c", false);
const close = (cost: number): Command => ({
  ...decision,
  decision: "Concluir",
  cost,
});
it("reserves once and enforces project cap", () => {
  expect(used(open, "Alpha", now)).toBe(75);
  expect(() => apply(open, task, now, "d", false)).toThrow();
  expect(() =>
    apply(open, { ...project, limit: 74 }, now, "e", false),
  ).toThrow();
  expect(start.tasks).toHaveLength(0);
});
it("requires review and respects pause", () => {
  expect(() => apply(open, decision, now, "d", false)).toThrow();
  expect(() => apply(review, decision, now, "d", true)).toThrow();
  expect(() => apply(start, task, now, "d", true)).toThrow();
  expect(() => apply(approved, close(85), now, "d", false)).toThrow();
});
it("settles once, resets by UTC month and carries open reservations", () => {
  const done = apply(approved, close(51), now, "d", false);
  expect(used(done, "Alpha", now)).toBe(51);
  expect(used(done, "Alpha", Date.UTC(2026, 9))).toBe(0);
  expect(used(open, "Alpha", Date.UTC(2026, 9))).toBe(75);
  expect(() => apply(done, close(0), now, "e", false)).toThrow();
});
it("can cancel while paused", () =>
  expect(
    used(
      apply(open, { ...decision, decision: "Cancelar" }, now, "d", true),
      "Alpha",
      now,
    ),
  ).toBe(0));
it("escapes content and restricts destinations", () => {
  expect(page("<script>", "<img>", "")).not.toContain("<script>");
  for (const url of [
    "javascript:alert(1)",
    "https://admin:pwd@example.org",
    "bad",
  ])
    expect(command.safeParse({ ...task, url }).success).toBe(false);
});
