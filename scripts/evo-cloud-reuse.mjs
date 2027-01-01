import assert from "node:assert/strict";
import { load } from "../public/evolution/cloud.js";
import { createHash } from "node:crypto";
const image = "data:image/jpeg;base64,Zm90bw==";
let delta = false;
global.fetch = async (_, opts) => {
  const { known, after, space } = JSON.parse(opts.body);
  if (delta) {
    assert.equal(space, "test");
    assert.equal(known.a, createHash("sha256").update(image).digest("hex"));
  } else assert.deepEqual(known, {});
  return Response.json({
    space: "test",
    rev: delta ? 2 : 1,
    rows: after
      ? [{ id: "b", photo: delta ? "updated" : "old" }]
      : [delta ? { id: "a" } : { id: "a", photo: image }],
    after: after ? null : "a",
    reused: !after && delta ? ["a"] : [],
  });
};
const first = await load();
delta = true;
const second = await load(() => true, first.rows);
assert.equal(second.rows[0].photo, image);
assert.equal(second.rows[1].photo, "updated");
delta = false;
await load();
console.log("OK reuse");
