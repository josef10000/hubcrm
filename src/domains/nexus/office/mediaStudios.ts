import type { FloorKit } from "./floorKit";

type Pen = CanvasRenderingContext2D;
export const studioFrames = [41, 143, 777, 879];
export function printArt(
  c: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  i: number,
) {
  const [sky, sun, land] = [
    ["#295079", "#ffd278", "#0b243b"],
    ["#b13554", "#ffad57", "#3f1932"],
    ["#327e85", "#b5f8d2", "#0e273b"],
    ["#60438d", "#fb83af", "#22193e"],
  ][i % 4];
  c.save();
  c.translate(x, y);
  c.scale(w / 40, h / 60);
  c.fillStyle = sky;
  c.fillRect(0, 0, 40, 60);
  c.fillStyle = sun;
  c.beginPath();
  c.arc(i % 2 ? 14 : 26, 20, 10, 0, 7);
  c.fill();
  for (let k = 0; k < 40; k += 2) {
    const top =
      26 + Math.floor(6 * Math.sin(k / 7 + i * 3) + 3 * Math.cos(k / 3));
    c.fillStyle = land;
    c.fillRect(k, top, 2, 60 - top);
    c.fillStyle = sun;
    c.fillRect(k, 42 + ((k + i) % 3), 1, 1);
  }
  c.fillRect(6, 51, 28, 2);
  c.fillRect(12, 55, 16, 1);
  c.restore();
}
function studio(music: boolean): FloorKit {
  const ink = "#121326",
    accent = music ? "#ff719e" : "#ffad60",
    wood = music ? "#483655" : "#713e39";
  return {
    name: music ? "Symples Music" : "Symples Play",
    color: wood,
    walls: [
      { x: 500, y: 110, w: 1000, h: 220 },
      ...[164, 836].map((x) => ({ x, y: 275, w: 242, h: 78 })),
      ...[382, 618].map((x) => ({ x, y: 416, w: 142, h: 66 })),
      ...[100, 900].map((x) => ({ x, y: 515, w: 140, h: 58 })),
    ],
    stations: [
      {
        x: 415,
        y: 274,
        label: music ? "Ensaio" : "Sessão de cinema",
        facing: "up",
      },
      {
        x: 585,
        y: 274,
        label: music ? "Karaokê" : "Pré-estreia",
        facing: "up",
      },
      { x: 380, y: 355, label: music ? "Mixagem" : "Montagem", facing: "up" },
      { x: 620, y: 355, label: music ? "Produção" : "Revisão", facing: "up" },
    ],
    draw(c) {
      const r = (x: number, y: number, w: number, h: number, color: string) => {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
      };
      const disc = (x: number, y: number, s: number, color: string) => {
        c.fillStyle = color;
        c.beginPath();
        c.arc(x, y, s, 0, 7);
        c.fill();
      };
      function sign(text: string, x: number, y: number, size: number) {
        c.fillStyle = "#fff3db";
        c.textAlign = "center";
        c.font = "900 " + size + "px sans-serif";
        c.fillText(text, x, y);
      }
      r(0, 0, 1000, 640, ink);
      for (let y = 210; y < 640; y += 18)
        for (let x = -(y % 5) * 38; x < 1000; x += 166)
          r(
            Math.max(0, x),
            y,
            Math.min(1000, x + 164) - Math.max(0, x),
            16,
            (x + y) % 4 ? wood : music ? "#503c61" : "#794641",
          );
      r(0, 211, 1000, 429, "#100e2866");
      r(294, 219, 412, 363, ink);
      r(300, 220, 400, 355, music ? "#30254f" : "#582231");
      for (const x of [308, 689]) r(x, 220, 3, 355, accent);
      // Recessed aisle lights, with a pool of light on the carpet.
      for (const x of [320, 680])
        for (const y of [246, 330, 414, 498]) {
          const light = c.createRadialGradient(x, y, 0, x, y, 54);
          light.addColorStop(0, accent + "55");
          light.addColorStop(1, accent + "00");
          c.fillStyle = light;
          c.fillRect(x - 54, y - 54, 108, 108);
          r(x - 5, y - 2, 10, 4, "#fff1bc");
        }
      for (const x of [100, 900]) {
        disc(x, 432, 31, ink);
        if (music) {
          for (const radius of [26, 21, 16, 11]) {
            disc(x, 432, radius, "#524468");
            disc(x, 432, radius - 2, ink);
          }
          disc(x, 432, 8, accent);
          disc(x, 432, 2, ink);
        } else {
          disc(x, 432, 26, "#cca27a");
          for (let i = 0; i < 5; i++)
            disc(
              x + 16 * Math.cos(i * 1.2566),
              432 + 16 * Math.sin(i * 1.2566),
              6,
              ink,
            );
          disc(x, 432, 4, ink);
        }
      }
      for (let x = 0; x < 1000; x += 14) r(x, 4, 9, 200, wood);
      r(0, 0, 1000, 56, ink);
      r(0, 55, 1000, 3, accent);
      sign(music ? "Symples Music" : "Symples Play", 518, 39, 28);
      sign(music ? "01   /   GRAVAÇÃO" : "01   /   PROJEÇÃO", 135, 34, 13);
      sign(music ? "02   /   KARAOKÊ" : "02   /   MONTAGEM", 860, 34, 13);
      studioFrames.forEach((x, i) => {
        const h = music ? 80 : 120,
          y = music ? 91 : 72;
        r(x - 6, y - 6, 92, h + 14, ink);
        r(x - 2, y - 2, 84, h + 4, accent);
        printArt(c, x, y, 80, h, i);
        if (music)
          for (let j = 0; j < 14; j++)
            r(x + j * 6, 181, 4, 16, [ink, accent, "#aa81d6"][j % 3]);
      });
      r(264, 62, 472, 146, ink);
      if (music) {
        r(274, 69, 452, 122, "#272443");
        for (let x = 284; x < 720; x += 16) r(x, 74, 8, 106, "#413165");
        for (const x of [300, 652]) {
          r(x, 84, 48, 100, ink);
          for (const y of [108, 156]) {
            disc(x + 24, y, 19, "#543e6c");
            disc(x + 24, y, 13, ink);
            disc(x + 24, y, 5, accent);
          }
        }
        for (const x of [425, 572]) {
          r(x, 115, 4, 65, "#ccc9e6");
          r(x - 16, 178, 36, 4, "#ccc9e6");
          disc(x + 2, 110, 12, ink);
          r(x - 4, 102, 12, 14, accent);
        }
        for (const x of [370, 505, 601]) {
          c.fillStyle = "#c8eafa22";
          c.beginPath();
          c.moveTo(x, 69);
          c.lineTo(x + 44, 69);
          c.lineTo(x - 12, 190);
          c.lineTo(x - 56, 190);
          c.fill();
        }
        sign("●  NO AR", 500, 90, 12);
      } else {
        const g = c.createLinearGradient(0, 72, 0, 196);
        g.addColorStop(0, "#49285c");
        g.addColorStop(1, "#ff8448");
        c.fillStyle = g;
        c.fillRect(274, 71, 452, 126);
        disc(524, 130, 40, "#ffe69e");
        for (let x = 274; x < 726; x += 4) {
          const h = Math.round(
            38 + Math.cos(x / 37) * 18 + Math.sin(x / 15) * 9,
          );
          r(x, 197 - h, 4, h, "#372039");
          const front = Math.round(19 + Math.sin(x / 48) * 13);
          r(x, 197 - front, 4, front, ink);
        }
        for (let x = 274; x < 726; x += 15)
          for (const y of [65, 201]) r(x, y, 8, 3, accent);
      }
      for (const x of [164, 836]) {
        r(x - 122, 237, 244, 84, "#11142470");
        r(x - 120, 232, 240, 78, ink);
        r(x - 116, 236, 232, 58, "#905e58");
        for (const dx of [-54, 54]) {
          r(x + dx - 50, 219, 100, 55, ink);
          r(x + dx - 46, 224, 92, 45, "#253044");
          for (let j = 0; j < 21; j++)
            r(
              x + dx - 41 + j * 4,
              244 - (j % 6),
              3,
              6 + ((j * 11) % 13),
              j % 3 ? accent : "#6cffdd",
            );
          for (let j = 0; j < 8; j++)
            r(x + dx - 40 + j * 10, 280, 8, 7, j % 3 ? "#342945" : "#ffb273");
        }
      }
      for (const x of [382, 618]) {
        r(x - 74, 393, 148, 65, "#12092270");
        r(x - 70, 382, 140, 64, ink);
        if (music) {
          disc(x - 31, 414, 28, "#574568");
          disc(x - 31, 414, 25, "#090e1d");
          disc(x - 31, 414, 9, accent);
          for (let j = 0; j < 7; j++) {
            r(x + 6 + j * 8, 390, 5, 45, "#374260");
            r(x + 6 + j * 8, 397 + ((j * 9) % 31), 5, 6, "#ffede1");
          }
        } else
          for (const dx of [-65, 3]) {
            r(x + dx, 384, 62, 54, "#9c3644");
            r(x + dx + 6, 388, 50, 28, "#ce5151");
            r(x + dx + 6, 418, 50, 15, "#612736");
          }
      }
      for (const x of [30, 830]) {
        r(x, 482, 140, 64, ink);
        for (let i = 0; i < 22; i++)
          r(
            x + 5 + i * 6,
            490,
            4,
            32 + (i % 5),
            [accent, wood, "#ae8a99", "#9277cb"][i % 4],
          );
        r(x, 529, 140, 5, wood);
      }
      sign(
        music
          ? "S Y M P L E S   •   S E S S I O N S"
          : "S Y M P L E S   •   C I N E M A",
        500,
        528,
        13,
      );
    },
    animate(g, t) {
      for (const x of [164, 836])
        for (let j = 0; j < 16; j++) {
          const h = 4 + Math.round((15 * (1 + Math.sin(t / 230 + j * 7))) / 2);
          g.fillStyle(j > 12 ? 0xff7661 : 0x79efd1).fillRect(
            x - 90 + j * 5,
            265 - h,
            3,
            h,
          );
        }
      if (music) {
        for (const x of [351, 587])
          g.fillStyle(0xffffff).fillCircle(
            x + 17 * Math.cos(t / 600),
            414 + 17 * Math.sin(t / 600),
            2,
          );
        for (let i = 0; i < 15; i++) {
          const h = 6 + Math.round(28 * Math.abs(Math.sin(i + t / 310)));
          g.fillStyle(0xff7ca1, 0.85).fillRect(457 + i * 6, 146 - h / 2, 4, h);
        }
      } else
        for (let i = 0; i < 12; i++)
          g.fillStyle(0xffeabc, 0.9).fillRect(
            284 + ((i * 57 + t / 100) % 430),
            83 + ((i * 27) % 32),
            3,
            2,
          );
    },
  };
}
export const mediaStudios = {
  playStudio: studio(false),
  musicStudio: studio(true),
};
