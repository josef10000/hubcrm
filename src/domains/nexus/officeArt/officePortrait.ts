import { readAppearance, type OfficeAppearance } from "./wardrobe";
import { officeAppearance } from "./HabblaudCharacter";
import { renderCharacter, CHAR_W, CHAR_H } from "./art/character/render";
const portraits = new Map<string, string>();
export function officePortrait(seed: number, outfit: string, custom?: OfficeAppearance, name?: string) {
  const safe = readAppearance(custom);
  const key = JSON.stringify([seed, outfit, safe, name]);
  const cached = portraits.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = CHAR_W;
  canvas.height = CHAR_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const sprite = renderCharacter({
    appearance: officeAppearance(seed, outfit, safe, name),
    costume: safe?.costume === "none" ? undefined : safe?.costume,
    dir: "down",
    pose: "stand",
    frame: 0,
    seated: false,
  });
  ctx.putImageData(new ImageData(sprite.buf.data, CHAR_W, CHAR_H), 0, 0);
  const url = canvas.toDataURL();
  if (portraits.size >= 256) portraits.clear();
  portraits.set(key, url);
  return url;
}
