import { summaries } from "../../data";
export const revalidate = 600;
export async function GET() {
  const games = await summaries();
  return Response.json(
    {
      source: "Loterias CAIXA",
      updatedAt: games
        .map((x) => x.updatedAt)
        .sort()
        .at(-1),
      games,
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, s-maxage=300",
      },
    },
  );
}
