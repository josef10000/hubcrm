import { revalidatePath, revalidateTag } from "next/cache";
import { createHmac, timingSafeEqual } from "node:crypto";
import { valid } from "../../../../../packages/lottery-engine";
export async function POST(req: Request) {
  const secret = process.env.WEB_SECRET,
    stamp = req.headers.get("x-hub-time") || "",
    sig = req.headers.get("x-hub-signature") || "";
  const deny = () => new Response(null, { status: 403 });
  if (
    !secret ||
    secret.length < 32 ||
    !/^\d{13}$/.test(stamp) ||
    Math.abs(Date.now() - Number(stamp)) > 300000 ||
    !/^[0-9a-f]{64}$/.test(sig)
  )
    return deny();
  const body = await req.text();
  if (
    !timingSafeEqual(
      createHmac("sha256", secret)
        .update(stamp + "." + body)
        .digest(),
      Buffer.from(sig, "hex"),
    )
  )
    return deny();
  const { lottery_id: k, contest_number: n } = JSON.parse(body);
  if (!valid(k) || !Number.isSafeInteger(n) || n < 1) return deny();
  for (const path of [
    "/",
    "/" + k,
    "/" + k + "/historico",
    "/" + k + "/estatisticas",
    "/" + k + "/concurso/" + n,
    "/calendario",
    "/sitemap.xml",
  ])
    revalidatePath(path);
  revalidateTag("draws", { expire: 0 });
  return Response.json({ ok: true });
}
