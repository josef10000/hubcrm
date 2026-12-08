import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eventSchema } from "../../src/shared/growth/contracts.js";
import { d1FromDay, pruneD1Journey, readD1Daily, readD1Events, readD1Sessions, readD1Visitor, storeD1Event } from "./d1Journey.js";
import { keyOf, reportDay } from "./journeyKeys.js";

const time = Date.parse("2026-12-08T15:00:00Z");
const day = reportDay(time);
const org = "hub";
const visitor = keyOf("site", "visitor");
const range = { from: day, to: day };
const payload = eventSchema.parse({
  id: "visit", siteId: "site", visitorId: "visitor", sessionId: "session", consent: true,
  occurredAt: time, kind: "session_started", productId: "product-a", source: "blog",
});
let database: DatabaseSync;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(time);
  vi.stubEnv("HUB_JOURNEY_D1_ACCOUNT_ID", "a".repeat(32));
  vi.stubEnv("HUB_JOURNEY_D1_DATABASE_ID", "00000000-0000-0000-0000-000000000000");
  vi.stubEnv("HUB_JOURNEY_D1_TOKEN", "mock-token");
  vi.stubEnv("HUB_JOURNEY_D1_FROM_DAY", day);
  database = new DatabaseSync(":memory:");
  database.exec(readFileSync(new URL("../../deploy/growth-d1/schema.sql", import.meta.url), "utf8"));
  vi.stubGlobal("fetch", vi.fn(async (_url: string, options: RequestInit) => {
    const { sql, params }: { sql: string; params: Array<string | number> } = JSON.parse(String(options.body));
    try {
      const statement = database.prepare(sql);
      const result = /^SELECT/i.test(sql)
        ? { results: statement.all(...params) }
        : { results: [], meta: statement.run(...params) };
      return Response.json({ success: true, result: [{ success: true, ...result }] });
    } catch (error) {
      return Response.json({ success: false, errors: [{ message: String(error) }] }, { status: 400 });
    }
  }));
});
afterEach(() => {
  database.close();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("D1 journey storage", () => {
  it("deduplicates delivery and counts each stage once per session and product", async () => {
    expect(await storeD1Event(org, payload, 100, day)).toEqual({ accepted: true, duplicate: false });
    expect(await storeD1Event(org, payload, 100, day)).toEqual({ accepted: true, duplicate: true });
    await storeD1Event(org, { ...payload, id: "page-1", kind: "page_view", source: "direct" }, 100, day);
    await storeD1Event(org, { ...payload, id: "page-2", kind: "page_view" }, 100, day);
    await storeD1Event(org, { ...payload, id: "another-product", productId: "product-b" }, 100, day);
    await storeD1Event("other-org", payload, 100, day);
    expect(await readD1Daily(org, range, "product-a")).toMatchObject([
      { source: "blog", steps: { session_started: 1, page_view: 1 } },
    ]);
    expect(await readD1Sessions(org, range)).toHaveLength(2);
    expect(await readD1Events(org, [visitor])).toHaveLength(4);
  });

  it("uses a stable timeline cursor and lets daily rollups outlive raw events", async () => {
    await storeD1Event(org, payload, 100, day);
    await storeD1Event(org, { ...payload, id: "early", source: "pinterest", occurredAt: time - 1000 }, 100, day);
    await storeD1Event(org, { ...payload, id: "late", source: "instagram", occurredAt: time + 1000 }, 100, day);
    const events = await readD1Events(org, [visitor]);
    expect(events.map(event => event.source)).toEqual(["instagram", "blog", "pinterest"]);
    expect((await readD1Events(org, [visitor], [events[1].occurredAt, events[1].id])).map(event => event.source))
      .toEqual(["pinterest"]);
    expect(await readD1Visitor(org, [visitor])).toMatchObject({
      visitorId: "visitor", firstTouch: { source: "pinterest" }, lastTouch: { source: "instagram" },
    });
    vi.setSystemTime(time + 91 * 86400000);
    await pruneD1Journey();
    expect(await readD1Events(org, [visitor])).toEqual([]);
    expect(database.prepare("SELECT count(*) AS total FROM journey_events").get()?.total).toBe(0);
    expect(await readD1Daily(org, range)).toHaveLength(1);
  });

  it("rolls back a site or shared daily cap atomically and rejects incomplete switching credentials", async () => {
    await storeD1Event(org, payload, 1, day);
    await expect(storeD1Event(org, { ...payload, id: "blocked" }, 1, day)).rejects.toMatchObject({ status: 429 });
    expect(await readD1Events(org, [visitor])).toHaveLength(1);
    database.prepare("UPDATE journey_quotas SET count = 5000 WHERE org_id = ''").run();
    await expect(storeD1Event("another-org", payload, 100, day)).rejects.toMatchObject({ status: 429 });
    vi.stubEnv("HUB_JOURNEY_D1_TOKEN", "");
    expect(() => d1FromDay()).toThrow(/incompleta/i);
  });
});
