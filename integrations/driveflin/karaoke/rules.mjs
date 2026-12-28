import assert from "node:assert/strict";
const origin = process.env.STAGE_URL || "http://127.0.0.1:8810";
let room;
async function send(token, a, data = {}, ok = true) {
  const res = await fetch(origin + "/api", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ room, token, a, ...data }),
  });
  const j = await res.json();
  assert.equal(res.ok, ok, a + " " + j.error);
  return j;
}
const h = await send(null, "create", { name: "A", approval: true });
room = h.view.room;
try {
  const g = await send(null, "join", { name: "B" });
  const track = {
    link: "https://youtu.be/testFake456",
    title: "Teste",
    duet: h.view.me,
  };
  await send(
    g.token,
    "add",
    { ...track, link: "https://youtube.com.example.org/watch?v=testFake456" },
    false,
  );
  const song = (await send(g.token, "add", track)).view.queue[0];
  await send(g.token, "add", track, false);
  const data = { id: song.id };
  await send(h.token, "start", data, false);
  await send(h.token, "approve", data);
  await send(h.token, "start", data, false);
  await send(h.token, "accept", data);
  await send(h.token, "start", data, false);
  const tv = await send(null, "pair", { pin: h.view.pin });
  await send(tv.token, "awake");
  await send(h.token, "start", data, false);
  await send(g.token, "ready", data);
  await send(h.token, "start", data);
  await send(h.token, "emoji", { ...data, index: 4 }, false);
  const done = await send(h.token, "finish", data);
  assert.equal(done.view.history[0].points, null);
  await send(h.token, "lock");
  await send(null, "join", { name: "C" }, false);
  await send(h.token, "transfer", { id: g.view.me });
  await send(h.token, "end", {}, false);
  await send(g.token, "end");
  console.log(
    "OK URL, duplicates, approval, consent, no self-vote, lock, transfer",
  );
} catch (error) {
  await send(h.token, "end").catch(() => {});
  throw error;
}
await send(h.token, "state", {}, false);
