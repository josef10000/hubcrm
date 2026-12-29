import { it, expect, vi } from "vitest";
import { createHash } from "node:crypto";
import { copyVerified, confirmed, part } from "./seedTransfer";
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
