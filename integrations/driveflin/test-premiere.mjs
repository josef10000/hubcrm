import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
const context = vm.createContext({
  document: { addEventListener() {} },
  window: { addEventListener() {} },
  sorted: (items) => items.slice().sort((a, b) => a.episode - b.episode),
  library: { history: [], notes: [], top: [] },
  me: { style: {} },
  suggestions: () => [],
  noteFor: (id) => context.library.notes.find((n) => n.item === id)?.value,
  duration9: (i) => i.duration,
  setting12: () => null,
  localStorage: { getItem: () => null },
  pref: (x) => x,
});
vm.runInContext(
  readFileSync(new URL("cinema/premiere.js", import.meta.url), "utf8"),
  context,
);
vm.runInContext(
  'stage12=()=>"";rail12=()=>"";button=()=>"";this.ids=()=>slides12.map(i=>i.id)',
  context,
);
test("Abertura curta, retomada, conclusão e arquivamento", () => {
  context.library.notes = [
    { item: "hidden", kind: "state12", value: "hide" },
    { item: "done", kind: "state12", value: "done" },
  ];
  const items = ["new", "hidden", "done", "recent", "paused", "touch"].map(
    (id, n) => ({
      id,
      updated: n,
      position: [0, 100, 100, 80, 60, 2][n],
      duration: 700,
    }),
  );
  assert.equal(
    context
      .queue12(items)
      .queue.map((i) => i.id)
      .join(),
    "paused,recent",
  );
  context.landing(items);
  assert.equal(context.ids().includes("recent"), true);
  assert.equal(context.ids().includes("paused"), true);
  assert.equal(context.ids().includes("hidden"), true);
});
test("Uma série aparece uma vez com o próximo episódio", () => {
  context.library.history = [{ item: "e1", ends: 1 }];
  const series = [1, 2, 3].map((episode) => ({
    episode,
    id: "e" + episode,
    series: "A",
    season: 1,
    updated: episode === 1 ? 42 : 0,
  }));
  assert.equal(
    context
      .queue12(series)
      .queue.map((i) => i.id)
      .join(),
    "e2",
  );
});
test("Destaque editorial fixado e limite de cinco títulos", () => {
  const items = Array.from({ length: 30 }, (_, id) => ({
    id,
    backdrop: "/f.jpg",
  }));
  context.me.style.focus = 25;
  context.landing(items);
  assert.equal(context.ids()[0], 25);
  assert.equal(new Set(context.ids()).size, 5);
});
test("Capa continua disponível com todo o acervo em andamento", () => {
  context.me.style = {};
  context.library.history = [];
  context.library.notes = [];
  const items = ["a", "b", "c"].map((id) => ({
    id,
    position: 60,
    duration: 800,
    backdrop: "/art.jpg",
  }));
  context.landing(items);
  assert.equal(context.ids().join(), "a,b,c");
  assert.equal(context.queue12(items).queue.length, 3);
});
