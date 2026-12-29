import { DatabaseSync } from "node:sqlite";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { probe930, inspectMkv1100 } from "./audio930.ts";
import { test } from "node:test";
test("Drive: fila incremental, metadados e cache", async () => {
  const folder = mkdtempSync(tmpdir() + "/inspect-");
  const db = new DatabaseSync(":memory:");
  const orig = global.fetch;
  try {
    db.exec(
      "CREATE TABLE Items(Id TEXT,FileId TEXT,Size INTEGER,Type TEXT,DateCreated TEXT); CREATE TABLE Config(Key PRIMARY KEY,Value)",
    );
    const files = {};
    for (const ext of ["mp4", "mkv"]) {
      const path = folder + "/fixture." + ext;
      execFileSync("ffmpeg", [
        "-loglevel",
        "error",
        "-f",
        "lavfi",
        "-i",
        "testsrc2=size=320x180:rate=12",
        "-f",
        "lavfi",
        "-i",
        "anullsrc",
        "-t",
        "2",
        "-c:v",
        "libx264",
        "-c:a",
        process.env.FIXTURE || "ac3",
        "-strict",
        "-2",
        "-ar",
        "48000",
        "-metadata:s:a:0",
        "language=por",
        path,
      ]);
      files[ext] = readFileSync(path);
    }
    for (let i = 0; i < 12; i++) {
      const ext = i % 2 ? "mp4" : "mkv";
      db.prepare("INSERT INTO Items VALUES(?,?,?,'Movie',0)").run(
        "film-" + i,
        ext,
        files[ext].length,
      );
    }
    let calls = 0;
    global.fetch = async (url, { headers }) => {
      calls++;
      const file = files[new URL(url).pathname.split("/").pop()];
      const [a, b] = headers.Range.slice(6).split("-").map(Number);
      return new Response(file.subarray(a, b + 1), { status: 206 });
    };
    const inspect = () =>
      probe930(
        {
          prepare: (sql) => ({
            bind: (...args) => ({
              all: () => ({ results: db.prepare(sql).all(...args) }),
              run: () => db.prepare(sql).run(...args),
            }),
          }),
        },
        { getAccessToken: async () => "" },
      );
    await inspect();
    assert.equal(db.prepare("select count(*) n from Config").get().n, 10);
    await inspect();
    const rows = db.prepare("select Value from Config").all();
    assert.equal(rows.length, 12);
    for (const r of rows) {
      const d = JSON.parse(r.Value);
      assert.match(
        d.codec,
        process.env.FIXTURE === "dca"
          ? /^(dtsc|A_DTS)$/
          : process.env.FIXTURE === "truehd"
            ? /^(mlpa|A_TRUEHD)$/
            : /^(ac-3|A_AC3)$/,
      );
      assert(d.tracks.some((t) => t.codec === d.codec && !t.width));
      assert.equal(new Set(d.tracks.map((t) => t.codec)).size, 2);
      assert(d.tracks.some((t) => t.width === 320 && t.height === 180));
      assert(d.tracks.some((t) => t.lang === "por"));
    }
    const before = calls;
    await inspect();
    assert.equal(calls, before);
    assert.equal(inspectMkv1100(files.mkv.subarray(0, 20)).complete, false);
  } finally {
    global.fetch = orig;
    db.close();
    rmSync(folder, { recursive: true });
  }
});
