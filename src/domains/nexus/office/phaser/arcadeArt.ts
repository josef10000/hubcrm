import type Phaser from "phaser";
const colors = ["#53ecff", "#ff728f", "#e3a0ff", "#ffd676", "#72ffd5", "#ff89dc"];
type Ctx = CanvasRenderingContext2D;
function brush(ctx: Ctx) {
  return (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
}
export function gameCarpet(ctx: Ctx, tone: string) {
  const w = ctx.canvas.width,
    r = brush(ctx);
  r(0, 74, w, 566, "#191831");
  r(7, 78, w - 14, 558, tone);
  r(7, 78, w - 14, 558, "#13132ba6");
  for (let y = 140; y < 640; y += 24)
    for (let x = y % 48 ? 12 : 24; x < w; x += 48) {
      r(x, y, 3, 2, "#9e7ab744");
      r(x + 3, y - 3, 2, 3, "#927ab631");
    }
  for (const y of [81, 621]) {
    r(10, y, w - 20, 3, "#9476b3");
    r(10, y + 6, w - 20, 1, "#edac6d");
  }
  for (const x of [12, w - 16]) {
    r(x, 82, 3, 540, "#9476b3");
    r(x + 3, 82, 1, 540, "#ffddbf");
  }
  for (let x = 16; x < w - 18; x += 28) {
    r(x, 88, 26, 42, "#17172f");
    r(x + 1, 90, 23, 36, "#383056");
    r(x + 1, 90, 3, 36, "#584477");
    r(x, 129, 25, 2, colors[Math.floor(x / 168) % 6]);
  }
  for (const x of [w * 0.23, w * 0.77]) {
    r(x - w * 0.172, 146, w * 0.344, 139, "#493662");
    r(x - w * 0.172 + 3, 149, w * 0.344 - 6, 133, "#131d35");
    for (let i = 0; i < 3; i++) r(x - w * 0.16, 269 + i * 4, w * 0.32, 1, "#488995");
  }
  // Sunset racing mural. The glow and tile grid are baked into the carpet.
  for (const side of [-1, 1]) {
    const middle = Math.round(w * (side < 0 ? 0.15 : 0.85));
    const accent = side < 0 ? "#5cded7" : "#fa9f83";
    r(middle - 65, 87, 130, 41, "#1a1737");
    for (let y = -16; y <= 16; y++) {
      const half = Math.round(Math.sqrt(256 - y * y));
      if (y < 1 || y % 4) r(middle - half, 108 + y, half * 2, 1, y < 0 ? "#ffdf82" : "#eb708c");
    }
    for (let x = -63; x <= 63; x++) {
      const top = Math.round(112 - 6 * Math.sin(x * 0.14) - 4 * Math.sin(x * 0.25));
      r(middle + x, top, 1, 126 - top, "#342650");
      r(middle + x, top, 1, 1, accent);
    }
    for (let i = 0; i < 4; i++)
      r(middle - 55 + (i * 67) % 105, 92 + (i * 17) % 10, 2, 2, "#fff5d6");
    const halo = ctx.createRadialGradient(middle, 135, 2, middle, 135, 150);
    halo.addColorStop(0, accent + "4a");
    halo.addColorStop(1, accent + "00");
    ctx.fillStyle = halo;
    ctx.fillRect(middle - 150, 131, 300, 154);
  }
  for (let y = 0; y < 140; y++) {
    const n = Math.round(y * y * 0.00145);
    for (const side of [-1, 1]) {
      const path = w * 0.5 + side * (22 + n);
      r(path, 142 + y, 2, 1, "#de81da6a");
      if (y % 20 < 3) r(path + side * 5, 142 + y, 2, 1, "#85e1da66");
    }
  }
  const neon = (x: number, y: number, text: string, size: number, color: string) => {
    ctx.font = "900 " + size + "px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 11;
    ctx.fillText(text, x, y);
    ctx.shadowBlur = 0;
  };
  r(w * 0.5 - 137, 82, 274, 48, "#1b142d");
  r(w * 0.5 - 131, 85, 262, 2, "#ff94cb");
  neon(w * 0.5, 118, "★  A R C A D E  ★", 22, "#ffc584");
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = w * 0.5 + side * (164 + 22 * i);
      for (let j = -9; j <= 9; j++) r(x + side * Math.abs(j), 105 + j, 6, 1, colors[side < 0 ? 0 : 1]);
    }
  // Woven lounge rug. All boundaries here are floor markings.
  const x = w * 0.615,
    y = 318,
    b = w * 0.31;
  r(x, y, b, 211, "#171227");
  r(x + 3, y + 3, b - 6, 205, "#7b3b65");
  r(x + 8, y + 8, b - 16, 195, "#e9af77");
  r(x + 10, y + 10, b - 20, 191, "#522b52");
  for (let i = 20; i < b - 24; i += 16) for (const dy of [17, 191]) r(x + i, y + dy, 6, 3, "#e5a279");
  for (let i = 0; i < 130; i++) {
    const a = (i * Math.PI) / 65;
    r(w * 0.48 + Math.cos(a) * 60, 360 + Math.sin(a) * 44, 3, 2, "#9881b967");
  }
  for (let j = -16; j <= 16; j++) {
    const d = Math.round(Math.sqrt(256 - j * j));
    r(w * 0.48 - d, 360 + j, 2 * d, 1, "#c1b2ea5e");
  }
  for (const off of [-6, 6]) r(w * 0.48 + off - 2, 354, 4, 6, "#242445");
  r(w * 0.48 - 6, 366, 12, 2, "#242445");
}
export function cabinet(index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!,
    r = brush(ctx),
    accent = colors[index % 6];
  r(3, 6, 58, 88, "#100f20");
  r(5, 2, 54, 88, "#302944");
  r(7, 0, 50, 18, "#141325");
  r(9, 2, 46, 12, accent);
  r(10, 3, 44, 10, "#1a1431");
  ctx.font = "bold 8px monospace";
  ctx.fillStyle = accent;
  ctx.textAlign = "center";
  ctx.fillText(["ORBIT", "RUSH", "NOVA", "RALLY", "PULSE", "TURBO"][index % 6], 32, 11);
  for (const x of [5, 56]) {
    r(x, 6, 3, 79, accent);
    r(x + 1, 8, 1, 76, "#fffded70");
  }
  r(10, 17, 44, 38, "#13142a");
  r(12, 19, 40, 32, "#47536a");
  r(14, 21, 36, 28, "#0a1829");
  r(0, 58, 64, 13, "#181327");
  r(2, 56, 60, 11, accent);
  r(3, 57, 58, 8, "#524061");
  r(13, 58, 12, 4, "#231b38");
  r(18, 52, 3, 9, "#c1daed");
  r(16, 51, 7, 5, "#ff5370");
  for (let i = 0; i < 3; i++) r(35 + i * 7, 59 - i, 5, 3, i === 1 ? "#ffd876" : accent);
  r(10, 71, 44, 18, "#201f34");
  r(26, 73, 12, 14, "#090e21");
  r(29, 76, 6, 3, "#ff775e");
  for (let i = 0; i < 4; i++) r(12, 75 + i * 3, 9, 1, "#4e4254");
  r(9, 89, 46, 3, accent);
  return canvas;
}
export function machineDisplay(
  g: Phaser.GameObjects.Graphics,
  image: Phaser.GameObjects.Image,
  index: number,
  tick: number,
) {
  g.clear()
    .setDepth(image.depth + 1)
    .save()
    .translateCanvas(image.x, image.y)
    .rotateCanvas(image.rotation);
  g.scaleCanvas(image.displayWidth / 64, image.displayHeight / 96).translateCanvas(-32, -48);
  const color = Number("0x" + colors[index % 6].slice(1));
  g.fillStyle(color, 0.13).fillRect(11, 17, 42, 36);
  const phase = tick + index * 23;
  if (index % 3 === 2) {
    const x = 16 + Math.round(30*Math.abs((phase%40)/20-1));
    const y = 24 + Math.round(20*Math.abs((phase%18)/9-1));
    for (const side of [-1,1]) {
      const aim = Math.min(39,Math.max(22,y-4+Math.round(4*Math.sin(phase/6+side))));
      g.fillStyle(side>0?0xffc870:color).fillRect(31+side*18,aim,3,9);
    }
    g.fillStyle(0xfffbe5).fillRect(x,y,3,3);
  } else if (index % 2) {
    for (let i = 0; i < 5; i++) {
      const y = 22 + ((i * 5 + phase) % 24);
      g.fillStyle(0xffedd7).fillRect(19, y, 2, 3).fillRect(43, y, 2, 3);
    }
    const x = 29 + Math.round(6 * Math.sin(phase * 0.18));
    g.fillStyle(color)
      .fillRect(x, 37, 6, 9)
      .fillStyle(0x151437)
      .fillRect(x + 1, 39, 4, 3);
    g.fillStyle(0xffde73).fillRect(24, 22 + (phase % 17), 5, 6);
  } else {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        const x = 19 + i * 10 + Math.round(3 * Math.sin(phase * 0.16)),
          y = 24 + j * 7;
        g.fillStyle(j ? color : 0xffde82)
          .fillRect(x, y, 6, 3)
          .fillRect(x + 2, y - 1, 2, 5);
      }
    g.fillStyle(0xb8fff0)
      .fillRect(29, 44, 7, 2)
      .fillRect(32, 42 - (phase % 15), 1, 3);
  }
  g.restore();
}
export function drawTable(g: Phaser.GameObjects.Graphics, hockey: boolean) {
  const r = (x: number, y: number, w: number, h: number, c: number) => g.fillStyle(c).fillRect(x, y, w, h);
  r(1, 4, 80, 42, 0x1c1329);
  r(2, 2, 78, 41, hockey ? 0x51dbfa : 0xd98b4d);
  r(4, 4, 74, 36, 0x402334);
  r(6, 6, 70, 32, hockey ? 0xcdeafa : 0x337560);
  r(40, 6, 1, 32, hockey ? 0xb4698d : 0xc9e9bd);
  g.lineStyle(1, hockey ? 0x5286ad : 0xc9e9bd).strokeCircle(41, 22, 7);
  for (const x of [3, 74]) r(x, 16, 5, 12, 0x21203a);
  if (hockey) {
    for (const x of [19, 60]) g.fillStyle(x === 19 ? 0xd84669 : 0x386ad1).fillCircle(x, 20, 5);
    g.fillStyle(0x1e1738).fillCircle(35, 28, 3);
  } else {
    for (let i = 0; i < 6; i++) {
      const x = 14 + i * 10;
      r(x, 1, 1, 43, 0xbccdde);
      r(x - 1, i % 2 ? 0 : 39, 3, 7, 0x21172a);
      for (let j = 0; j < 3; j++) r(x - 2, 10 + j * 10, 5, 5, i % 2 ? 0xff8077 : 0xffda6e);
    }
    r(38, 25, 3, 3, 0xffffff);
  }
}
