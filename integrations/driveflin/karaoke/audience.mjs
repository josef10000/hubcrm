import assert from "node:assert/strict";
const origin = "http://127.0.0.1:8825";
let room;
async function send(a, token, args = {}, ok = true) {
  const r = await fetch(origin + "/api", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ room, a, token, ...args }),
  });
  const j = await r.json();
  assert.equal(r.ok, ok, a + " " + j.error);
  return j;
}
const h = await send("create", null, { name: "Host", score: true, limit: 50 });
room = h.view.room;
try {
  const t = await send("pair", null, { pin: h.view.pin });
  await send("awake", t.token);
  const guests = await Promise.all(
    Array.from({ length: 49 }, (_, i) => send("join", null, { name: "P" + i })),
  );
  await send("join", null, { name: "Overflow" }, false);
  const song = (
    await send("add", h.token, {
      link: "https://youtu.be/testFake444",
      title: "Stress",
    })
  ).view.queue[0];
  const id = song.id;
  await send("ready", h.token, { id });
  await send("start", h.token, { id });
  await send("emoji", guests[0].token, { id, index: 5 }, false);
  await send("report", t.token, { id, state: 1 });
  await Promise.all(
    guests.map((g) => send("emoji", g.token, { id, index: 5 })),
  );
  const j = await send("finish", t.token, { id });
  assert.equal(j.view.history[0].cheers, 49);
  assert.equal(j.view.history[0].points, 90);
  assert.equal(
    (await send("final", guests[0].token, { id, value: 5 })).view.history[0]
      .points,
    100,
  );
  await send("final", guests[0].token, { id, value: 5 }, false);
  await send("final", h.token, { id, value: 5 }, false);
  console.log(
    "OK 50 participants, 49 concurrent reactions, playback gate, final vote",
  );
} finally {
  await send("end", h.token);
}
