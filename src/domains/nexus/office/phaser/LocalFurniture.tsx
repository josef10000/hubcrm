import { useEffect, useRef, useState } from "react";
import { useOrgQueryScope } from "@/hooks/queries/useOrgQueryScope";
import type { OfficeProp } from "../officeModel";
import { toast } from "sonner";

export type LocalFurniture = Record<string, HTMLImageElement>;
export function useLocalFurniture() {
  const { uid, orgId } = useOrgQueryScope();
  const scope = "hub-office-art:" + JSON.stringify([uid, orgId]);
  const [loaded, setLoaded] = useState<{ scope: string; images: LocalFurniture }>();
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let disposed = false;
    const images: LocalFurniture = {};
    async function load() {
      try {
        const rows = Object.entries(JSON.parse(localStorage.getItem(scope) || "{}"));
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
  return { images: loaded?.scope === scope ? loaded.images : undefined, save };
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
  async function open(file: File) {
    const url = URL.createObjectURL(file);
    try {
      if (file.type !== "image/png" || file.size > 12_000_000) throw Error();
      const image = new Image();
      image.src = url;
      await image.decode();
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
      <p className="my-2">PNG próprio ou licenciado. Substitui este tipo de móvel apenas neste navegador.</p>
      <input
        type="file"
        accept="image/png"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void open(file);
        }}
      />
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
              <button type="button" onClick={() => art.save(prop.kind, clip)}>
                Aplicar a este tipo
              </button>
            </>
          )}
        </>
      )}
      {art.images?.[prop.kind] && (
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
