import { history } from "../../../data";
import { valid, digits, suffix } from "../../../games";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!valid(id)) return new Response(null, { status: 404 });
  const rows = (await history(id)).map((d) =>
    [
      d.number,
      d.date,
      d.numbers.map((n) => digits(id, n)).join(" "),
      suffix(id, d.extra).replace(/[;"\r\n]/g, " "),
      d.source,
    ].join(";"),
  );
  return new Response(
    "\ufeffConcurso;Data;Resultado;Complemento;Fonte\r\n" + rows.join("\r\n"),
    {
      headers: {
        "Content-Type": "text/csv;charset=utf-8",
        "Content-Disposition": 'attachment; filename="' + id + '.csv"',
        "Cache-Control": "public,s-maxage=1800",
      },
    },
  );
}
