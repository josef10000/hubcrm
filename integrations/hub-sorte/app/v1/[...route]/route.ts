import { api } from "../../data";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ route: string[] }> },
) {
  const u = new URL(req.url),
    parts = (await params).route,
    path = parts.join("/");
  const limit = u.searchParams.get("limit") ?? "30",
    cursor = u.searchParams.get("cursor") ?? "99999999";
  if (
    !/^[1-9]\d?$/.test(limit) ||
    +limit > 50 ||
    !/^[1-9]\d{0,7}$/.test(cursor)
  )
    return Response.json(
      { error: "Consulta inválida", status: 400 },
      { status: 400 },
    );
  if (
    !/^(lotteries|results\/latest|calendar|status|[a-z-]+\/(latest|history|statistics|draws\/[1-9]\d{0,7}))$/.test(
      path,
    )
  )
    return Response.json(
      { error: "Rota inválida", status: 404 },
      { status: 404 },
    );
  const data = await api(path + "?limit=" + limit + "&cursor=" + cursor);
  if (!data)
    return Response.json(
      { error: "Concurso ausente", status: 404 },
      { status: 404 },
    );
  return Response.json(
    {
      data,
      status: "ok",
      servedAt: new Date().toISOString(),
      source: "Loterias CAIXA",
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public,s-maxage=600",
      },
    },
  );
}
