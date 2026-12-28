import assert from "node:assert/strict";
const origin = "http://127.0.0.1:8825";
let room;
async function post(token, a, args = {}, ok = true) {
  const r = await fetch(origin + "/api", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ room, a, token, ...args }),
  });
  const j = await r.json();
  assert.equal(r.ok, ok, a + " " + j.error);
  return j;
}
const h = await post(null, "create", { name: "Host" });
room = h.view.room;
try {
  const tv = await post(null, "pair", { pin: h.view.pin });
  await post(tv.token, "awake");
  const g = await post(null, "join", { name: "B" });
  const v = await post(null, "join", { name: "C" });
  await post(h.token, "battle");
  for (const [i, singer] of [h, g].entries()) {
    const song = await post(singer.token, "add", {
      link: "https://youtu.be/testFake45" + i,
      title: "Teste",
    });
    const id = song.view.queue[0].id;
    await post(singer.token, "ready", { id });
    await post(h.token, "shuffle");
    await post(h.token, "start", { id });
    const done = await post(tv.token, "finish", { id });
    if (i === 1) {
      assert.equal(done.view.duel.count[id], 0);
      await post(g.token, "choose", { id }, false);
      await post(v.token, "choose", { id });
      await post(v.token, "choose", { id }, false);
    }
  }
  console.log("OK battle, random draw, spectator vote");
} finally {
  await post(h.token, "end");
}
