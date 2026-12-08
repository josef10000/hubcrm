import { beforeEach, describe, it, expect, vi } from "vitest";
const { state } = vi.hoisted(() => ({
  state: new Map<string, Record<string, unknown>>(),
}));
vi.mock("../_utils/firebase.js", () => {
  function reference(path: string): unknown {
    return {
      id: path.split("/").at(-1),
      path,
      collection: (name: string) => reference(path + "/" + name),
      doc: (id: string) => reference(path + "/" + id),
      get: async () => snapshot(path),
    };
  }
  function snapshot(path: string) {
    return {
      exists: state.has(path),
      data: () => state.get(path),
      get: (field: string) => state.get(path)?.[field],
    };
  }
  return {
    db: {
      collection: (name: string) => reference(name),
      runTransaction: async (callback: (tx: unknown) => Promise<unknown>) => {
        const writes: Array<() => void> = [];
        const tx = {
          get: async (ref: { path: string }) => snapshot(ref.path),
          create: (ref: { path: string }, data: Record<string, unknown>) =>
            writes.push(() => {
              if (state.has(ref.path)) throw new Error("duplicate");
              state.set(ref.path, data);
            }),
          set: (
            ref: { path: string },
            data: Record<string, unknown>,
            options?: { merge: boolean },
          ) =>
            writes.push(() =>
              state.set(
                ref.path,
                options?.merge ? { ...state.get(ref.path), ...data } : data,
              ),
            ),
        };
        const result = await callback(tx);
        writes.forEach((write) => write());
        return result;
      },
    },
  };
});
import { collectEvent, keyOf, parsePublicEvent } from "./ingestion";
import { firebaseQuotaDay } from "./journeyKeys";
const site = { enabled: true, origin: "https://blog.test", productIds: ["p"], dailyLimit: 100 };
const collect = async (orgId: string, input: unknown, origin: string) =>
  collectEvent(orgId, parsePublicEvent(input), origin, site);
const event = () => ({
  id: "event-1",
  siteId: "site",
  visitorId: "visitor",
  sessionId: "session",
  kind: "page_view",
  consent: true,
  occurredAt: Date.now(),
  productId: "p",
  path: "/article?email=secret@example.test",
  source: "instagram",
});
beforeEach(() => {
  state.clear();
});
describe("journey event intake", () => {
  it("deduplicates retries and counts one session per stage", async () => {
    await collect("org", event(), "https://blog.test");
    await collect("org", event(), "https://blog.test");
    await collect(
      "org",
      { ...event(), id: "event-2" },
      "https://blog.test",
    );
    const daily = [...state.entries()].filter(([path]) =>
      path.includes("/growth_daily/"),
    );
    expect(daily).toHaveLength(1);
    expect(daily[0][1].steps).toEqual({ page_view: 1 });
    expect(
      [...state.keys()].filter((path) => path.includes("/growth_events/")),
    ).toHaveLength(2);
  });
  it("caps legacy events across organizations without writing for blocked or duplicate events", async () => {
    const key = "growthTrackerBudgets/" + firebaseQuotaDay(Date.now());
    state.set(key, { count: 999 });
    const input = event();
    await collect("org", input, site.origin);
    expect(state.get(key)?.count).toBe(1000);
    expect(await collect("org", input, site.origin)).toMatchObject({ duplicate: true });
    await expect(collect("other-org", { ...input, id: "event-2" }, site.origin))
      .rejects.toMatchObject({ status: 429, code: "daily_limit" });
    expect(state.get(key)?.count).toBe(1000);
    expect([...state.keys()].some(path => path.startsWith("organizations/other-org/"))).toBe(false);
  });
  it("rejects foreign origins, product injection, missing consent and public paid events", async () => {
    await expect(
      collect("org", event(), "https://other.test"),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      collect(
        "org",
        { ...event(), productId: "other" },
        "https://blog.test",
      ),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      collect("org", { ...event(), consent: false }, "https://blog.test"),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      collect("org", { ...event(), kind: "paid" }, "https://blog.test"),
    ).rejects.toMatchObject({ status: 400 });
  });
  it("keeps identifiers isolated by site and strips query strings from recorded paths", async () => {
    await collect("org", event(), "https://blog.test");
    const stored = state.get(
      "organizations/org/growth_events/" + keyOf("site", "event-1"),
    );
    expect(stored?.path).toBe("/article");
    expect(keyOf("site", "visitor")).not.toBe(keyOf("another-site", "visitor"));
  });
  it("preserves chronological first and last touches when delivery order differs", async () => {
    const now = Date.now();
    await collect(
      "org",
      { ...event(), occurredAt: now },
      "https://blog.test",
    );
    await collect(
      "org",
      {
        ...event(),
        id: "earlier",
        occurredAt: now - 1000,
        source: "pinterest",
      },
      "https://blog.test",
    );
    const visitor = state.get(
      "organizations/org/growth_visitors/" + keyOf("site", "visitor"),
    );
    expect(visitor?.firstTouch).toMatchObject({ source: "pinterest" });
    expect(visitor?.lastTouch).toMatchObject({ source: "instagram" });
  });
});
