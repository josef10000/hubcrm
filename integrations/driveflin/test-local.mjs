import { request } from "playwright";

import assert from "node:assert/strict";
const baseURL = "http://localhost:8802",
  hub = "https://hubcrm.hubsymples.com.br";
const client = await request.newContext({ baseURL, maxRedirects: 0 });
const pass = process.env.LOCAL_CINEMA_TEST_PASSWORD;
if (!pass || process.env.CINEMA_DISPOSABLE_DB !== "yes")
  throw Error("Use apenas com D1 local descartável e senha fictícia.");
async function op(path, data, origin = baseURL, want = 200) {
  const r = await client.fetch("/cinema/" + path, {
    method: data ? "POST" : "GET",
    headers: { Origin: origin, "X-Cinema": "1" },
    data,
  });
  console.log(path, r.status());
  if (origin === hub)
    assert.equal(r.headers()["access-control-allow-origin"], hub);
  assert.equal(r.status(), want);
  return r.json();
}
await op("login", { password: pass });
const panel = await op("manage", null, hub);
assert.ok(panel.files.length);
await op("style", { name: "Play", color: "#ffaa55" }, hub);
await op(
  "style",
  { name: "Fake", color: "#aaaaaa" },
  "https://example.org",
  403,
);
const name = "Test" + Date.now();
await op("profile", { name }, hub);
const profile = (await op("me")).profiles.find((p) => p.name === name).id;
await op("edit", { id: profile, name, pin: "7283", kids: true }, hub);
await op("enter", { profile, pin: "2222" }, baseURL, 403);
await op("enter", { profile, pin: "7283" });
const id = panel.files[0].id;
await op("family", { id, allow: false }, hub);
assert.ok(!(await op("list", { profile })).items.some(i=>i.id===id));
await op("family", { id, allow: true }, hub);
assert.ok((await op("list", { profile })).items.length);
const { room } = await op("room", { id });
assert.equal(
  (await op("room", { room, id, time: 17, publish: true })).position,
  17,
);
await op("stats", { id, seconds: 8, end: true });
assert.equal((await op("list", { profile })).history[0].seconds, 8);
assert.equal((await op("me")).active, profile);
await op("discover", { mode: "trending" }, baseURL, 403);
await op("personal", { kind: "rating", item: id, value: "love" });
assert.ok((await op("list", { profile })).notes.some(n=>n.value==="love"));
assert.ok((await op("family6", { ids: ["home"] })).ids.includes(id));
await op(
  "edit",
  { id: profile, name, options: { paused: true }, kids: true },
  hub,
);
await op("enter", { profile, pin: "7283" }, baseURL, 403);
await op("edit", { id: profile, name, options: { age: 14 }, kids: true }, hub);
await op("enter", { profile, pin: "7283" });
await op("edit",{id:profile,name,options:{private:true},kids:true},hub);
await op("enter",{profile,pin:"7283"});
await op("progress",{profile,id,position:37,duration:90});
const page=await op("list",{profile,pageSize:100});
assert.ok(page.items.length<=100);
assert.notEqual(page.items.find(i=>i.id===id)?.position,37);
await op("personal",{item:id,kind:"shelf9",value:"Domingo"});
assert.ok((await op("list",{profile})).notes.some(n=>n.kind==="shelf9" && n.value==="Domingo"));
await op("remove", { id: profile }, hub);
await op("list", { profile }, baseURL, 403);
assert.ok((await op("me")).trash.some((t) => t.id === profile));
await op("enter", { profile, pin: "7283" }, baseURL, 400);
await op("restore", { id: profile });
await op("enter", { profile, pin: "7283" });
assert.ok((await op("list", { profile })).notes.some(n=>n.value==="love"));
await op("remove", { id: profile }, hub);
await op("exit", {});
console.log("PASS");
