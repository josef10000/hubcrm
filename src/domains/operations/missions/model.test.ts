import { expect, it } from "vitest";
import {
  blocked,
  cloneMission,
  draft,
  records,
  requestFor,
  runSchedules,
  executionFor,
  complete,
} from "./model";
import type { Execution } from "@/shared/operations/contracts";

it("keeps parallel launch stages gated until both deliveries have been accepted", () => {
  const plan = draft("launch");
  const steps = plan.steps;
  expect(records.safeParse([plan]).success).toBe(true);
  expect(blocked(plan, steps[0])).toBe(false);
  expect(blocked(plan, steps[1])).toBe(true);
  steps[0].acceptedAt = 10;
  steps[1].acceptedAt = 15;
  expect(blocked(plan, steps[2])).toBe(false);
  expect(blocked(plan, steps[3])).toBe(false);
  steps[3].acceptedAt = 30;
  expect(blocked(plan, steps[4])).toBe(true);
  steps[2].acceptedAt = 40;
  expect(blocked(plan, steps[4])).toBe(false);
  expect(blocked({ ...plan, state: "paused" }, steps[4])).toBe(true);
  expect(blocked({ ...plan, state: "cancelled" }, steps[4])).toBe(true);
  expect(complete(plan)).toBe(false);
  steps[0].requires = [steps[5].id];
  expect(records.safeParse([plan]).success).toBe(false);
});

it("retries using stable request keys, matches only the right execution and resets cloned approvals", () => {
  const plan = draft("launch");
  const step = plan.steps[0];
  step.agentId = "davinci";
  const request = requestFor(plan, step);
  step.submitted = true;
  expect(requestFor(plan, step)).toEqual(request);
  const execution = { ...request, status: "queued" } as Execution;
  expect(executionFor(step, [{ ...execution, agentId: "other" }])).toBeUndefined();
  expect(executionFor(step, [execution])).toBe(execution);
  step.acceptedAt = 10;
  step.cost = 500;
  const copy = cloneMission(plan, 100);
  expect(records.safeParse([copy]).success).toBe(true);
  expect(copy.steps[0].cost).toBeUndefined();
  expect(copy.steps[0].acceptedAt).toBeUndefined();
  expect(copy.steps[0].submitted).toBe(false);
  expect(requestFor(copy, copy.steps[0]).requestKey).not.toBe(request.requestKey);
});

it("handles monthly rollover, quiet times and missed days without duplicate dispatches", () => {
  const plan = draft("sales");
  plan.repeat = "monthly";
  plan.next = new Date(2027, 0, 31, 23).getTime();
  plan.anchor = 31;
  plan.quietFrom = "20:00";
  plan.quietTo = "06:00";
  const items = [plan];
  expect(runSchedules(items, [], plan.next)).toBe(items);
  const next = runSchedules(items, [], new Date(2027, 1, 1, 9).getTime());
  expect(next).toHaveLength(2);
  expect(next[0].repeat).toBe("once");
  expect(next[1].next).toBe(new Date(2027, 1, 28, 23).getTime());
  const now = new Date(2027, 2, 1, 9).getTime();
  const march = runSchedules(next, [], now);
  expect(march.at(-1)?.next).toBe(new Date(2027, 2, 31, 23).getTime());
  expect(runSchedules(march, [], now)).toBe(march);
  expect(runSchedules(march, [], new Date(2028, 6, 4, 9).getTime())).toHaveLength(4);
});

it("coalesces recent events, ignores mission feedback and respects suspended routines", () => {
  const plan = draft("health");
  plan.repeat = "failed";
  plan.next = 100;
  const event = { status: "failed", requestKey: "request", updatedAtMs: 120 } as Execution;
  const paused = [{ ...plan, state: "paused" as const }];
  expect(runSchedules(paused, [event], 150)).toBe(paused);
  const active = [plan];
  expect(runSchedules(active, [{ ...event, requestKey: "mission.abc" }], 150)).toBe(active);
  const next = runSchedules(active, [event, event], 150);
  expect(next).toHaveLength(2);
  expect(runSchedules(next, [event], 200)).toBe(next);
});

it("only shares explicitly selected context and excludes it from future routine drafts", () => {
  const plan = draft("health");
  const [first, next] = plan.steps;
  next.agentId = "davinci";
  first.evidence = "private notes";
  first.acceptedAt = 100;
  expect(requestFor(plan, next).instructions).not.toContain(first.evidence);
  next.context = "approved excerpt";
  expect(requestFor(plan, next).instructions).toContain(next.context);
  const copy = cloneMission(plan, 200);
  expect(copy.steps[1].context).toBeUndefined();
  expect(copy.steps[0].evidence).toBe("");
});
