import assert from "node:assert/strict";
const origin = process.env.STAGE_URL || "http://127.0.0.1:8825";
const book = crypto.randomUUID();
let room, token;
async function post(a, data = {}, ok = true) {
  const r = await fetch(origin + "/api", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({ a, room, token, ...data }),
  });
  const j = await r.json();
  assert.equal(r.ok, ok, a + JSON.stringify(j.error));
  assert(!j.view?.book);
  return j;
}
async function start(book) {
  const h = await post("create", { name: "Anfitrião", book, approval: true });
  room = h.view.room;
  token = h.token;
}
await start(book);
const g = await post("join", { name: "Visitante", token: null });
const { view } = await post("add", {
  link: "https://youtu.be/testFake987",
  title: "Canção de Verão",
  token: g.token,
});
assert.equal((await post("catalog")).total, 0);
await post("approve", { id: view.queue[0].id });
await post("delete", { token: g.token, video: "testFake987" }, false);
await post("end");
await start(book);
const { items } = await post("catalog", { query: "verao cancao" });
assert.equal(items[0].title, "Canção de Verão");
const x = await post("add", {
  link: "https://www.youtube.com/watch?v=testFake987",
});
assert.equal(x.view.queue[0].title, items[0].title);
assert.equal((await post("catalog")).items[0].uses, 2);
await post("rename", { video: "testFake987", title: "Novo nome" });
assert.equal((await post("catalog", { query: "novo" })).items.length, 1);
await post("delete", { video: "testFake987" });
assert.equal((await post("catalog")).total, 0);
await post("end");
console.log(
  "OK review, private catalog, two rooms, diacritics, reuse by video, rename, delete",
);
