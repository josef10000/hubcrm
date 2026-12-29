import { it, expect, vi } from "vitest";
import { createHash } from "node:crypto";
import {
  pairFiles,
  checkCaption,
  subtitleName,
  copyVerified,
  confirmed,
  part,
} from "./seedTransfer";
const bytes = new Uint8Array(part + 16).fill(11);
const file = {
  name: "Test.mkv",
  size: bytes.length,
  folder: "cinema",
  etag: "stable",
  matches: [],
};
const hash = createHash("sha256").update(bytes).digest("hex");
const record = {
  id: "movie",
  parents: ["cinema"],
  size: String(bytes.length),
  sha256Checksum: hash,
  trashed: false,
};
it("verify every byte and the last partial upload", async () => {
  const uploaded = vi.fn(),
    progress = vi.fn();
  expect(
    await copyVerified(
      file,
      async (n) => bytes.slice(n, n + part),
      uploaded,
      progress,
    ),
  ).toBe(hash);
  expect(uploaded.mock.calls.map(([n, b]) => [n, b.length])).toEqual([
    [0, part],
    [part, 16],
  ]);
  expect(progress).toHaveBeenLastCalledWith(bytes.length);
  expect(confirmed(file, hash, record, "cinema")).toBe("movie");
});
it("check an existing copy without writing", async () => {
  expect(
    await copyVerified(
      file,
      async (n) => bytes.slice(n, n + part),
      undefined,
      () => {},
    ),
  ).toBe(hash);
});
it("reject incomplete ranges", async () => {
  await expect(
    copyVerified(
      file,
      async () => bytes.slice(0, 10),
      undefined,
      () => {},
    ),
  ).rejects.toThrow();
});
it("never authorize cleanup on inconsistent metadata", () => {
  for (const diff of [
    { id: "" },
    { trashed: true },
    { size: "1" },
    { sha256Checksum: "other" },
    { parents: ["wrong"] },
  ])
    expect(() =>
      confirmed(file, hash, { ...record, ...diff }, "cinema"),
    ).toThrow();
});
it("identifica o par em qualquer ordem", () => {
  const sub = { ...file, name: "Outra.pt-BR.srt" };
  for (const pair of [
    [file, sub],
    [sub, file],
  ])
    expect(pairFiles(pair)).toEqual({ video: file, subtitle: sub });
  expect(pairFiles([file]).subtitle).toBeUndefined();
  for (const invalid of [[sub], [file, file], [file, sub, sub]])
    expect(() => pairFiles(invalid)).toThrow();
  expect(subtitleName(file.name, sub.name)).toBe("Test.pt-BR.srt");
  expect(subtitleName("A.B.mp4", "legenda.VTT")).toBe("A.B.vtt");
});
it("verifica tempos e cabeçalho", () => {
  const test = (s: string, n = "a.srt") =>
    checkCaption(new TextEncoder().encode(s), n);
  const cue = "00:00:01,000 --> 00:00:02,000\nTeste";
  test(cue);
  test("WEBVTT\n\n" + cue.replaceAll(",", "."), "a.vtt");
  expect(() => test(cue, "a.vtt")).toThrow();
  expect(() => test("<html>Expired</html>")).toThrow();
});
