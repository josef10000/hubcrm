import { it, expect, vi, afterEach } from "vitest";
import { driveClient, episode, MoveFolder } from "./directDrive";
import { File } from "node:buffer";
import { createHash } from "node:crypto";
import { part } from "./seedTransfer";
afterEach(() => {
  vi.unstubAllGlobals();
});
const data = new Uint8Array(part + 3);
const sha256Checksum = createHash("sha256").update(data).digest("hex");
const job = {
  name: "Teste.mp4",
  file: new File([data], "Teste.mp4") as unknown as globalThis.File,
  root: "raiz",
  path: [],
  series: false,
};
const send = () =>
  driveClient("teste", new AbortController().signal, async () => {})(
    job,
    () => {},
  );
const ok = () => Response.json({ capabilities: { canAddChildren: true } });
const record = {
  name: job.name,
  id: "id",
  parents: ["raiz"],
  size: data.length,
  sha256Checksum,
};
it("identifica temporadas sem confundir filmes", () => {
  expect(episode("Minha.Série.S02E01.pt-BR.srt")).toEqual([
    "Minha Série",
    "Temporada 2",
  ]);
  expect(episode("Nome 1x02.mkv")).toEqual(["Nome", "Temporada 1"]);
  expect(episode("Cinema 2008.mp4")).toBeUndefined();
});
it("confere a localização antes de gravar", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(
        Response.json({ files: [{ id: "a", parents: ["outra"] }] }),
      ),
  );
  await expect(send()).rejects.toBeInstanceOf(MoveFolder);
});
it("não reenvia um arquivo confirmado", async () => {
  const mock = vi
    .fn()
    .mockResolvedValueOnce(ok())
    .mockResolvedValueOnce(Response.json({ files: [record] }));
  vi.stubGlobal("fetch", mock);
  expect(await send()).toBe("Já enviado");
  expect(mock).toHaveBeenCalledTimes(2);
});
it.each([true, false])(
  "retoma do último byte confirmado e valida a cópia %s",
  async (good) => {
    const mock = vi
      .fn()
      .mockResolvedValueOnce(ok())
      .mockResolvedValueOnce(Response.json({ files: [] }))
      .mockResolvedValueOnce(Response.json({ storageQuota: {} }))
      .mockResolvedValueOnce(
        new Response(null, {
          headers: { Location: "https://www.googleapis.com/upload/test" },
        }),
      )
      .mockRejectedValueOnce(Error())
      .mockResolvedValueOnce(
        new Response(null, {
          status: 308,
          headers: { Range: "bytes=0-" + (part - 1) },
        }),
      )
      .mockResolvedValueOnce(Response.json({ id: "id" }))
      .mockResolvedValueOnce(
        Response.json({
          ...record,
          sha256Checksum: good ? sha256Checksum : "bad",
        }),
      );
    vi.stubGlobal("fetch", mock);
    if (good) expect(await send()).toBe("Verificado");
    else await expect(send()).rejects.toThrow(/não confirmada/);
    expect(mock.mock.calls[5][1].headers["Content-Range"]).toBe(
      "bytes */" + data.length,
    );
    expect(mock.mock.calls[6][1].headers["Content-Range"]).toBe(
      "bytes " + part + "-" + (data.length - 1) + "/" + data.length,
    );
  },
);
