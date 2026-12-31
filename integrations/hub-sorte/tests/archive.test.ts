import test from "node:test";
import assert from "node:assert/strict";
import { keys, chance, minimum } from "../app/games";
import { list, summary, api } from "../app/data";
test("Integridade e ordem do acervo oficial", async () => {
  assert.equal(keys.length, 10);
  for (const k of keys) {
    const all = list(k);
    assert.equal(all.at(-1)?.number, 1);
    assert.equal(all.length, summary(k).total);
    assert.equal(new Set(all.map((d) => d.number)).size, all.length);
    assert.ok(all.every((d, i) => !i || d.number < all[i - 1].number));
    assert.ok(all.every((d) => Number.isFinite(Date.parse(d.date))));
    if (k !== "federal") assert.equal(summary(k).gaps, 0);
    assert.deepEqual(await api(k + "/draws/1"), all.at(-1));
  }
});
test("Probabilidade do prêmio principal por sorteio", () => {
  const expected = [
    50063860, 3268760, 24040016, 11372636, 15890700, 26472637, 2629575,
    10000000, 238360500,
  ];
  keys
    .slice(0, -1)
    .forEach((k, i) =>
      assert.equal(Math.round(chance(k, minimum(k))), expected[i], k),
    );
});
