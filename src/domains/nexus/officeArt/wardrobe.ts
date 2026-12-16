import type { Appearance, CharacterFrameRequest } from "./art/api";

export type OfficeAppearance = Partial<Omit<Appearance, "top">> & {
  seasonal?: boolean;
  gesture?: "normal" | "subtle" | "lively";
  costume?: CharacterFrameRequest["costume"] | "none";
};

export const wardrobeOptions = {
  look: { f: "Feminina", m: "Masculina" },
  face: { round: "Redondo", oval: "Oval", square: "Quadrado" },
  facialHair: {
    none: "Sem barba",
    stubble: "Por fazer",
    beard: "Cheia",
    mustache: "Bigode",
    goatee: "Cavanhaque",
  },
  hairStyle: {
    short: "Curto",
    buzz: "Raspado",
    spiky: "Espetado",
    side_part: "Repartido",
    curly: "Cacheado",
    afro: "Afro",
    bob: "Chanel",
    long: "Longo",
    ponytail: "Rabo de cavalo",
    bun: "Coque",
    pigtails: "Maria-chiquinha",
    mohawk: "Moicano",
    bald: "Careca",
    wavy: "Ondulado",
  },
  hairVariant: { classic: "Natural", streak: "Mecha", fade: "Degradê" },
  topStyle: {
    tshirt: "Camiseta",
    shirt_tie: "Camisa e gravata",
    hoodie: "Moletom",
    sweater: "Suéter",
    jacket: "Jaqueta",
    blouse: "Blusa",
    polo: "Polo",
  },
  pattern: { plain: "Lisa", stripe: "Listras", dots: "Poá", check: "Xadrez", sports: "Esportiva" },
  bottomStyle: { pants: "Calça", shorts: "Bermuda", skirt: "Saia" },
  accessory: {
    none: "Nenhum",
    glasses: "Óculos",
    sunglasses: "Óculos escuros",
    headphones: "Fones",
    cap: "Boné",
    beanie: "Gorro",
    earrings: "Brincos",
    bow: "Laço",
  },
  height: { short: "Baixa", regular: "Média", tall: "Alta" },
  build: { slim: "Fino", regular: "Médio", broad: "Largo" },
  gesture: { subtle: "Discretos", normal: "Naturais", lively: "Expressivos" },
  costume: { none: "Roupa habitual", santa: "Natal", witch: "Bruxa", pumpkin: "Abóbora", vampire: "Vampiro" },
} satisfies { [K in keyof OfficeAppearance]?: Record<NonNullable<OfficeAppearance[K]> & string, string> };

const colors = ["hair", "skin", "eyes", "topAccent", "bottom", "shoes", "accessoryColor", "lanyard"];
export function readAppearance(value: unknown): OfficeAppearance | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const fields = Object.entries(value).filter(([key, item]) => {
    if (key === "seasonal" || key === "watch") return typeof item === "boolean";
    if (key === "lanyard" && item === null) return true;
    if (typeof item !== "string") return false;
    if (colors.includes(key)) return /^#[a-f0-9]{6}$/i.test(item);
    return (
      Object.hasOwn(wardrobeOptions, key) &&
      Object.hasOwn(wardrobeOptions[key as keyof typeof wardrobeOptions], item)
    );
  });
  return Object.fromEntries(fields);
}

export const signatureLooks: Record<string, OfficeAppearance> = {
  davinci: {
    hairStyle: "side_part",
    facialHair: "beard",
    topStyle: "jacket",
    watch: true,
    look: "m",
    accessory: "none",
  },
  noah: { hairStyle: "curly", topStyle: "hoodie", accessory: "headphones", look: "m" },
  ravi: {
    hairStyle: "spiky",
    hairVariant: "streak",
    topStyle: "tshirt",
    pattern: "sports",
    shoes: "#f1975d",
    look: "m",
  },
  simone: { hairStyle: "bun", topStyle: "blouse", accessory: "earrings", watch: true, look: "f" },
};
