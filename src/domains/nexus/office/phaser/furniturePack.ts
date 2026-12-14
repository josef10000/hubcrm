import { unzipSync } from "fflate";

export interface FurniturePack {
  sheets: string[];
  license: string;
  read: (name: string) => Blob;
}

export function openFurniturePack(data: Uint8Array): FurniturePack {
  if (data.length > 16_000_000 || data.length < 22) throw Error("ZIP inválido ou maior que 16 MB.");
  const sheets: string[] = [];
  let terms = "";
  let entries = 0;
  // Only decompress the selected sheet. Never write paths from the archive.
  const text = unzipSync(data, {
    filter: ({ name, size, originalSize }) => {
      if (++entries > 4096) throw Error("O pacote tem arquivos demais.");
      if (/(^|[/\\])(\.|__MACOSX)/i.test(name) || name.length > 512) return false;
      if (!terms && /(^|[/\\])licen[sc]e\.txt$/i.test(name) && Math.max(size, originalSize) <= 65536) {
        terms = name;
        return true;
      }
      if (/\.png$/i.test(name) && Math.max(size, originalSize) <= 12_000_000) sheets.push(name);
      return false;
    },
  });
  if (!sheets.length) throw Error("O ZIP não contém folhas PNG compatíveis.");
  const rank = (s: string) =>
    (/interior|furniture|living/i.test(s) ? -1 : 0) +
    (/character|animation|example/i.test(s) ? 5 : 0) +
    (/16x16/i.test(s) ? -2 : 0);
  sheets.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return {
    sheets,
    license: terms ? new TextDecoder().decode(text[terms]) : "",
    read(name) {
      if (!sheets.includes(name)) throw Error("Folha desconhecida.");
      let found = false;
      const bytes = unzipSync(data, {
        filter: (file) => {
          if (found || file.name !== name || Math.max(file.size, file.originalSize) > 12_000_000)
            return false;
          found = true;
          return true;
        },
      })[name];
      if (!bytes || bytes.length < 24) throw Error("PNG inválido.");
      const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const width = header.getUint32(16),
        height = header.getUint32(20);
      if (
        header.getUint32(0) !== 0x89504e47 ||
        header.getUint32(4) !== 0x0d0a1a0a ||
        !width ||
        !height ||
        width * height > 16_000_000 ||
        Math.max(width, height) > 16384
      )
        throw Error("Escolha um PNG válido de até 16 megapixels.");
      return new Blob([new Uint8Array(bytes)], { type: "image/png" });
    },
  };
}

// Native 16 px sheet coordinates. No sprites are shipped in the app.
const modernPieces = {
  sofa: [16, 1157, 48, 27],
  bookshelf: [160, 1094, 32, 34],
  plant: [167, 713, 18, 31],
  "coffee-table": [117, 216, 38, 21],
  whiteboard: [160, 640, 32, 25],
  chair: [64, 341, 16, 26],
  desk: [32, 579, 48, 21],
  pouf: [64, 714, 16, 16],
} as const;

export async function modernInteriors(file: File) {
  if (file.size > 16_000_000) throw Error("Escolha a versão Free v2.2.");
  const pack = openFurniturePack(new Uint8Array(await file.arrayBuffer()));
  const sheet = pack.sheets.find((name) => /(^|\/)Interiors_free_16x16\.png$/i.test(name));
  if (!sheet) throw Error("Não encontrei Interiors_free_16x16.png no ZIP.");
  const image = await createImageBitmap(pack.read(sheet));
  try {
    if (image.width !== 256 || image.height !== 1424)
      throw Error("Folha incompatível com a versão Free v2.2.");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    const sprites: Record<string, string> = {};
    for (const [kind, [x, y, w, h]] of Object.entries(modernPieces)) {
      canvas.width = w;
      canvas.height = h;
      context.drawImage(image, x, y, w, h, 0, 0, w, h);
      sprites[kind] = canvas.toDataURL();
    }
    return sprites;
  } finally {
    image.close();
  }
}
