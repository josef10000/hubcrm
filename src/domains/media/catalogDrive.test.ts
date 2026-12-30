import { it, expect, vi, afterEach } from "vitest";
import {
  driveAccess,
  subtitle,
  clean,
  duplicateKey,
  genres,
  type Item,
} from "./catalogDrive";
const entry = {
  id: "test",
  name: "Filme.mp4",
  parents: ["root"],
  size: "12",
  version: "1",
  trashed: false,
  mimeType: "video/mp4",
  capabilities: { canTrash: true, canUntrash: true },
};
const item: Item = {
  id: "film",
  kind: "Movie",
  title: "Filme",
  fileId: "test",
  bytes: 12,
  added: 0,
  root: "root",
};
afterEach(() => vi.unstubAllGlobals());
it("encontra apenas legendas correspondentes e normaliza buscas", () => {
  expect(subtitle("Filme.mp4", "Filme.pt-BR.srt")).toBe(true);
  expect(subtitle("Filme.mp4", "Filme.forced.vtt")).toBe(true);
  expect(subtitle("Filme.mp4", "Filme 2.srt")).toBe(false);
  expect(subtitle("Filme.mp4", "Filme.mp4")).toBe(false);
  expect(clean(" Ação ")).toBe("acao");
  expect(genres({ ...item, genres: '["Ação","Terror"]' })).toEqual([
    "Ação",
    "Terror",
  ]);
  expect(duplicateKey(item)).toBe(duplicateKey({ ...item, id: "copy" }));
});
it("move e restaura por PATCH sem exclusão permanente", async () => {
  const changes: boolean[] = [];
  let state = { ...entry };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      expect(
        url.startsWith("https://www.googleapis.com/drive/v3/files/test?"),
      ).toBe(true);
      if (init.method) {
        expect(init.method).toBe("PATCH");
        const data = JSON.parse(String(init.body));
        expect(Object.keys(data)).toEqual(["trashed"]);
        changes.push(data.trashed);
        state = {
          ...state,
          trashed: data.trashed,
          version: String(+state.version + 1),
        };
      }
      return Response.json(state);
    }),
  );
  const client = driveAccess("demo", () => {});
  const selected = await client.prepare(item);
  expect(changes).toEqual([]);
  const file = await client.move(selected, true);
  expect(file.trashed).toBe(true);
  expect((await client.move({ ...selected, file }, false)).trashed).toBe(false);
  expect(changes).toEqual([true, false]);
});
it("recusa pasta, troca de versão, tamanho divergente ou falta de permissão", async () => {
  const mock = vi.fn(async () => Response.json(entry));
  vi.stubGlobal("fetch", mock);
  const client = driveAccess("demo", () => {});
  const change = await client.prepare(item);
  await expect(client.prepare({ ...item, bytes: 14 })).rejects.toThrow();
  await expect(client.prepare({ ...item, kind: "Series" })).rejects.toThrow();
  for (const update of [
    { version: "2" },
    { parents: [] },
    { capabilities: { canTrash: false } },
    { mimeType: "application/vnd.google-apps.folder" },
  ]) {
    mock.mockResolvedValueOnce(Response.json({ ...entry, ...update }));
    await expect(client.move(change, true)).rejects.toThrow();
  }
  expect(
    mock.mock.calls.every(
      (c) => !(c as unknown as [string, RequestInit])[1].method,
    ),
  ).toBe(true);
});
