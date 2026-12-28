import { Meter, dayOf } from "./quota.js";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync(":memory:");
const sql = { exec: (q, ...p) => ({ toArray: () => db.prepare(q).all(...p) }) };
let time = Date.parse("2026-07-02T06:59:59Z"),
  requests = 0;
const meter = new Meter(sql, "test", () => time);
global.fetch = async (url) => {
  requests++;
  const items = url.includes("/search?")
    ? [{ id: { videoId: "testFake123" } }]
    : [
        {
          id: "testFake123",
          status: { embeddable: true },
          snippet: {
            liveBroadcastContent: "none",
            title: "Demo",
            channelTitle: "Test",
          },
          contentDetails: { duration: "PT4M" },
        },
      ];
  return Response.json({ items });
};
const run = (query) => meter.handle({ query });
await Promise.all([run("Canção!"), run("cancao")]);
assert.equal(requests, 2);
assert.equal(meter.usage().hits, 1);
assert.equal((await meter.handle({ video: "testFake123" })).source, "cache");
assert.equal(meter.usage().videos, 1);
assert.equal(meter.usage().search, 1);
time += 2000;
assert.equal(meter.usage().search, 0);
assert.equal((await run("CANÇÃO")).source, "cache");
for (let i = 0; i < 100; i++) meter.count("search");
await assert.rejects(run("abc"), /Limite/);
assert.equal((await run("canção")).source, "cache");
time += 86400000;
meter.purge();
assert.equal((await run("Canção")).source, "youtube");
assert.equal(requests, 4);
global.fetch = async () => new Response("", { status: 403 });
await assert.rejects(run("failed"));
await assert.rejects(run("failed"));
assert.equal(meter.usage().search, 3);
assert.equal(dayOf(Date.parse("2026-01-02T07:59:59Z")), "2026-01-01");
console.log("OK concurrency, quota, expiry, errors, Pacific midnight and DST");
