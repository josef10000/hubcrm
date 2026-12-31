import { origin, publicSite } from "../../../packages/seo";
import { keys } from "../../../packages/lottery-engine";
import { latest } from "./data";
export const revalidate = 600;
export default async function sitemap() {
  if (!publicSite) return [];
  const rows = await latest();
  return [
    "",
    "calendario",
    "metodologia",
    "privacidade",
    "termos",
    "contato",
    "ferramentas/conferidor",
    "ferramentas/probabilidades",
    ...keys.flatMap((k) => [k, k + "/historico", k + "/estatisticas"]),
    ...(rows || []).map((d) => d.game + "/concurso/" + d.number),
  ].map((path) => ({ url: origin + "/" + path }));
}
