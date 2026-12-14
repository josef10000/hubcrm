import { HubSelect } from "@/shared/components/HubSelect";
import type { FurniturePack } from "./furniturePack";
import { useEffect, useMemo, useRef, useState } from "react";
import { useOrgQueryScope } from "@/hooks/queries/useOrgQueryScope";
import type { OfficeProp } from "../officeModel";
import { toast } from "sonner";

export type LocalFurniture = Record<string, HTMLImageElement>;
export function useLocalFurniture() {
  const { uid, orgId } = useOrgQueryScope();
  const scope = "hub-office-art:" + JSON.stringify([uid, orgId]);
  const [loaded, setLoaded] = useState<{ scope: string; images: LocalFurniture }>();
  const [session, setSession] = useState<{
    scope: string;
    pack: FurniturePack;
    name: string;
    items: LocalFurniture;
  }>();
  const active = session?.scope === scope ? session : undefined;
  const [custom, setCustom] = useState<string[]>([]);
  const [installed, setInstalled] = useState("");
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let disposed = false;
    const images: LocalFurniture = {};
    async function load() {
      try {
        const theme = localStorage.getItem(scope + ":limezu");
        setInstalled(theme ? scope : "");
        const saved = JSON.parse(localStorage.getItem(scope) || "{}");
        setCustom(Object.keys(saved));
        const rows = Object.entries({ ...JSON.parse(theme || "{}"), ...saved });
        await Promise.allSettled(
          rows.map(async ([kind, src]) => {
            if (typeof src !== "string" || !src.startsWith("data:image/png;base64,")) return;
            const image = new Image();
            image.src = src;
            await image.decode();
            images[kind] = image;
          }),
        );
      } catch {
        /* Storage may be disabled. */
      }
      if (!disposed) setLoaded({ scope, images });
    }
    void load();
    return () => {
      disposed = true;
    };
  }, [scope, revision]);
  function save(kind: string, src?: string) {
    try {
      const rows = JSON.parse(localStorage.getItem(scope) || "{}");
      if (src) rows[kind] = src;
      else delete rows[kind];
      localStorage.setItem(scope, JSON.stringify(rows));
      refresh((n) => n + 1);
      toast.success(src ? "Arte aplicada neste navegador." : "Arte original restaurada.");
    } catch {
      toast.error("Não foi possível salvar a arte neste navegador.");
    }
  }
  const base = loaded?.scope === scope ? loaded.images : undefined;
  const images = useMemo(() => (active ? { ...base, ...active.items } : base), [base, active]);
  async function preview(kind: string, src: string) {
    const image = new Image();
    image.src = src;
    await image.decode();
    setSession((old) =>
      old && old.pack === active?.pack ? { ...old, items: { ...old.items, [kind]: image } } : old,
    );
  }
  async function install(file?: File) {
    try {
      if (file) {
        const { modernInteriors } = await import("./furniturePack");
        const sprites = await modernInteriors(file);
        localStorage.setItem(scope + ":limezu", JSON.stringify(sprites));
      } else localStorage.removeItem(scope + ":limezu");
      setSession(undefined);
      refresh((n) => n + 1);
      toast.success(file ? "Modern Interiors aplicado neste navegador." : "Decoração anterior restaurada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao aplicar a decoração.");
    }
  }
  return {
    images,
    custom,
    save,
    active,
    preview,
    install,
    installed: installed === scope,
    close: () => setSession(undefined),
    select: (pack: FurniturePack, name: string) =>
      setSession((old) => ({
        scope,
        pack,
        name,
        items: old?.pack === pack && old.scope === scope ? old.items : {},
      })),
  };
}

export function ModernInteriorsPicker({ art }: { art: ReturnType<typeof useLocalFurniture> }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="w-full flex flex-wrap items-center gap-2 text-xs">
      <input
        hidden
        type="file"
        accept=".zip"
        aria-label="ZIP Modern Interiors Free v2.2"
        ref={input}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void art.install(file);
        }}
      />
      <button type="button" onClick={() => (art.installed ? void art.install() : input.current?.click())}>
        {art.installed ? "Restaurar decoração anterior" : "Importar Modern Interiors (.zip)"}
      </button>
      <a
        className="underline"
        href="https://limezu.itch.io/moderninteriors"
        target="_blank"
        rel="noopener noreferrer"
      >
        LimeZu · Free v2.2
      </a>
      <small>8 tipos de móveis · Uso não comercial · Salvo só neste navegador</small>
    </div>
  );
}

export function LocalFurniturePicker({
  prop,
  art,
}: {
  prop: OfficeProp;
  art: ReturnType<typeof useLocalFurniture>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [sheet, setSheet] = useState<HTMLImageElement>();
  const [grid, setGrid] = useState(16);
  const [origin, setOrigin] = useState<number[]>();
  const [clip, setClip] = useState<string>();
  const serial = useRef(0);
  const pack = art.active?.pack;
  const selected = art.active?.name;
  useEffect(() => {
    if (!pack || !selected) {
      setSheet(undefined);
      setClip(undefined);
      ++serial.current;
      return;
    }
    setGrid(Number(selected.match(/(16|32|48)x\1/i)?.[1] ?? 16));
    setSheet(undefined);
    setClip(undefined);
    ++serial.current;
    try {
      void open(pack.read(selected));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao ler a folha.");
    }
  }, [pack, selected]);
  async function choose(file: File) {
    const id = ++serial.current;
    setSheet(undefined);
    setClip(undefined);
    if (!/\.zip$/i.test(file.name)) {
      return open(file);
    }
    if (file.size > 16_000_000) return toast.error("Escolha um ZIP de até 16 MB.");
    try {
      const { openFurniturePack } = await import("./furniturePack");
      const next = openFurniturePack(new Uint8Array(await file.arrayBuffer()));
      if (serial.current === id) art.select(next, next.sheets[0]);
    } catch {
      toast.error("Não foi possível abrir o ZIP. Verifique se contém folhas PNG.");
    }
  }
  async function open(file: Blob) {
    const id = ++serial.current;
    const url = URL.createObjectURL(file);
    try {
      if (file.type !== "image/png" || file.size > 12_000_000) throw Error();
      const image = new Image();
      image.src = url;
      await image.decode();
      if (serial.current !== id) return;
      if (image.width * image.height > 16000000) throw Error();
      setOrigin(undefined);
      setSheet(image);
      setClip(
        image.width <= 256 && image.height <= 256 ? crop(image, 0, 0, image.width, image.height) : undefined,
      );
    } catch {
      toast.error("Escolha uma folha PNG de até 12 MB e 16 megapixels.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function crop(image: HTMLImageElement, x: number, y: number, w: number, h: number) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(image, x, y, w, h, 0, 0, w, h);
    return canvas.toDataURL();
  }
  useEffect(() => {
    const canvas = ref.current;
    if (!sheet || !canvas) return;
    canvas.width = sheet.width;
    canvas.height = sheet.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(sheet, 0, 0);
    ctx.strokeStyle = "#ffffff40";
    for (let x = 0; x < sheet.width; x += grid)
      for (let y = 0; y < sheet.height; y += grid) ctx.strokeRect(x + 0.5, y + 0.5, grid, grid);
    if (origin) {
      ctx.strokeStyle = "#00ffdc";
      ctx.strokeRect(origin[0] + 0.5, origin[1] + 0.5, grid - 1, grid - 1);
    }
  }, [sheet, grid, origin]);
  return (
    <details className="w-full overflow-auto text-left text-xs">
      <summary>Arte local · {prop.name}</summary>
      <p className="my-2">
        PNG para salvar neste navegador ou ZIP para testar a decoração temporariamente. Modern Interiors Free
        permite apenas uso não comercial.
      </p>
      {!pack && (
        <input
          type="file"
          aria-label="Escolher PNG ou ZIP de móveis"
          accept="image/png,.zip"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void choose(file);
          }}
        />
      )}
      {pack && selected && (
        <>
          <HubSelect
            aria-label="Folha do pacote"
            value={selected}
            onChange={(e) => art.select(pack, e.target.value)}
          >
            {pack.sheets.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </HubSelect>
          {pack.license && (
            <details>
              <summary>Licença do pacote</summary>
              <pre className="whitespace-pre-wrap">{pack.license}</pre>
            </details>
          )}
        </>
      )}
      {sheet && (
        <>
          <div className="flex gap-2">
            {[16, 32, 48].map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={n === grid}
                onClick={() => {
                  setGrid(n);
                  setOrigin(undefined);
                  setClip(undefined);
                }}
              >
                {n} px {grid === n ? "✓" : ""}
              </button>
            ))}
          </div>
          <p>{origin ? "Clique no último quadrado do móvel." : "Clique no primeiro quadrado do móvel."}</p>
          <div className="max-h-36 overflow-auto">
            <canvas
              ref={ref}
              style={{ maxWidth: "none", cursor: "crosshair" }}
              onClick={(e) => {
                const box = e.currentTarget.getBoundingClientRect();
                const x = Math.floor(((e.clientX - box.left) * sheet.width) / box.width / grid) * grid,
                  y = Math.floor(((e.clientY - box.top) * sheet.height) / box.height / grid) * grid;
                if (!origin) {
                  setOrigin([x, y]);
                  setClip(undefined);
                  return;
                }
                setOrigin(undefined);
                const w = Math.abs(x - origin[0]) + grid,
                  h = Math.abs(y - origin[1]) + grid;
                if (w > 256 || h > 256) return toast.error("Selecione uma peça de até 256 × 256 pixels.");
                setClip(crop(sheet, Math.min(x, origin[0]), Math.min(y, origin[1]), w, h));
              }}
            />
          </div>
          {clip && (
            <>
              <img src={clip} alt="Prévia do móvel" className="max-h-24" />
              <button
                type="button"
                onClick={() => (pack ? void art.preview(prop.kind, clip) : art.save(prop.kind, clip))}
              >
                {pack ? "Testar neste tipo" : "Aplicar a este tipo"}
              </button>
            </>
          )}
        </>
      )}
      {!pack && art.custom.includes(prop.kind) && (
        <button type="button" onClick={() => art.save(prop.kind)}>
          Restaurar arte original
        </button>
      )}
      <a
        href="https://limezu.itch.io/moderninteriors"
        target="_blank"
        rel="noopener noreferrer"
        className="block py-2 underline"
      >
        Modern Interiors · LimeZu ↗
      </a>
    </details>
  );
}
