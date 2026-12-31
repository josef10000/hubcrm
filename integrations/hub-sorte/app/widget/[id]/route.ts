import { api, type Published } from "../../data";
import { valid, digits, games, suffix } from "../../games";
import { date } from "../../../packages/shared";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!valid(id)) return new Response(null, { status: 404 });
  const d = await api<Published>(id + "/latest");
  if (!d) return new Response(null, { status: 404 });
  return new Response(
    `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${games[id].label}</title><style>body{background:#10312d;color:white;margin:18px;font:15px/1.6 system-ui}strong{display:block;color:#c1f599;font-size:22px}a{color:white}</style><b>${games[id].label} · ${d.number}</b> · ${date(d.date)}<strong>${d.numbers.map((n) => digits(id, n)).join(" ")}</strong>${suffix(id, d.extra).replace(/[<>&]/g, "")}<br><a target="_blank" rel="noopener" href="/${id}">Hub Sorte ↗</a> · Fonte CAIXA · 18+</html>`,
    {
      headers: {
        "Content-Type": "text/html;charset=utf-8",
        "Content-Security-Policy":
          "default-src 'none';style-src 'unsafe-inline'",
        "Cache-Control": "public,s-maxage=600",
      },
    },
  );
}
