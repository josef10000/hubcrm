// Extend the floor and windows while keeping pixel ornaments at native size.
// Bake once per room theme. The artwork never changes the navigation grid.
const palettes: Record<string, string[]> = {
  bay: ["#916043", "#bc8256", "#af8056", "#3e515c", "#bf995d"],
  "private-office": ["#744537", "#995d42", "#754438", "#354553", "#cb9d62"],
  "team-office": ["#98684c", "#c58760", "#668482", "#405b68", "#8bc5bc"],
  finance: ["#71513f", "#956b50", "#46665d", "#264a46", "#d9b069"],
  content: ["#ae7556", "#d39b70", "#b56d5d", "#813f50", "#f4b47d"],
  development: ["#465264", "#566479", "#45566e", "#293b50", "#5eafc1"],
  meeting: ["#88614e", "#b67e50", "#597b7a", "#364957", "#bba67f"],
  game: ["#555462", "#645e76", "#64547a", "#413257", "#aa87cf"],
  kitchen: ["#a7a39a", "#c5bfb0", "#8faaa3", "#426962", "#efb369"],
  lounge: ["#9e6143", "#bd8654", "#c08159", "#40635b", "#e5ba75"],
  presentation: ["#69767b", "#859091", "#51637a", "#374661", "#7c9bc6"],
};
export function drawRoom(ctx: CanvasRenderingContext2D, kind: string, night: boolean): void {
  const extra = ctx.canvas.width - 270;
  const [dark, light, wall, rug, trim] = palettes[kind] ?? palettes.bay;
  let seed = kind.split("").reduce((a, v) => a + v.charCodeAt(0), 117);
  function roll(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  const ink = "#2c2530",
    wood = "#664133",
    cream = "#f5d8a6",
    shadow = "#1a122939";
  function r(x: number, y: number, w: number, h: number, c: string) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  function frame(x: number, y: number, w: number, h: number, edge: string, fill: string) {
    r(x, y, w, h, edge);
    r(x + 1, y + 1, w - 2, h - 2, fill);
  }
  function halo(x: number, y: number, radius: number) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, night ? "#ffba5aad" : "#ffcb6463");
    g.addColorStop(1, "#ffc86800");
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function plant(x: number, y: number) {
    r(x - 10, y - 3, 23, 5, shadow);
    r(x - 7, y + 2, 16, 2, shadow);
    frame(x - 7, y - 12, 14, 13, ink, "#af5a3d");
    r(x - 5, y - 9, 4, 8, "#d48557");
    r(x + 3, y - 10, 3, 9, "#873d36");
    frame(x - 9, y - 15, 18, 5, ink, "#e7a767");
    r(x - 6, y - 14, 12, 2, wood);
    for (const d of [-1, 1, 0]) {
      r(x + d * 3, y - 35, 2, 22, "#2e5442");
      for (let i = 0; i < 4; i++) {
        const lx = x + d * (7 + roll(5)),
          ly = y - 21 - i * 5 - (!d ? 6 : 0) + roll(4);
        const tone = ["#366543", "#528840", "#87a74f", "#adc05e"][i];
        r(lx - 3, ly - 4, 7, 9, "#224b40");
        r(lx - 5, ly - 2, 11, 5, "#224b40");
        r(lx - 3, ly - 3, 6, 6, tone);
        r(lx - 4, ly - 1, 9, 3, tone);
        r(lx - 3, ly - 2, 3, 2, "#ffe58965");
        r(lx - 3, ly + 2, 6, 1, shadow);
      }
    }
  }
  function shelf(x: number, w: number) {
    r(x + 3, 14, w, 48, shadow);
    frame(x, 10, w, 47, ink, wood);
    r(x + 1, 11, w - 2, 2, "#d9965b");
    r(x + 1, 13, 2, 42, "#aa6841");
    for (const y of [15, 29]) {
      r(x + 4, y, w - 8, 12, "#392634");
      let pos = x + 5;
      while (pos < x + w - 9) {
        const h = 6 + roll(5),
          c = ["#d19d57", "#718c74", "#ae5150", "#638796", "#ddbd85", "#8d6476"][roll(6)];
        r(pos, y + 11 - h, 3, h, c);
        r(pos, y + 12 - h, 2, 1, cream);
        r(pos + 2, y + 11 - h, 1, h, shadow);
        pos += 4 + roll(2);
      }
      r(x + 3, y + 12, w - 6, 1, "#cf8a51");
    }
    for (let i = 0; i < 2; i++) {
      const pos = x + 3 + i * (w / 2 - 3);
      frame(pos, 43, w / 2 - 3, 12, "#4a2a2a", "#905339");
      r(pos + 1, 44, w / 2 - 5, 1, "#ba7443");
      r(pos + w / 4 - 3, 48, 4, 2, cream);
    }
  }
  function skyline(x: number, w: number) {
    r(x + 2, 14, w, 35, shadow);
    frame(x, 10, w, 37, ink, "#907265");
    r(x + 3, 12, w - 6, 31, night ? "#263155" : "#7ebdcd");
    r(x + 3, 23, w - 6, 19, night ? "#414572" : "#a4d6d6");
    r(x + 3, 29, w - 6, 13, night ? "#785478" : "#f1dcae");
    for (let layer = 0; layer < 2; layer++) {
      for (let offset = 3; offset < w - 5;) {
        const width = Math.min(w - offset - 3, 6 + roll(13)),
          height = 5 + roll(layer ? 11 : 20);
        const tone = night ? (layer ? "#222c49" : "#484a6b") : layer ? "#527c86" : "#769ca5";
        r(x + offset, 43 - height, width, height, tone);
        r(x + offset, 43 - height, 2, height, "#fffac22e");
        if (height > 15) r(x + offset + 2, 39 - height, 1, 5, tone);
        for (let i = 2; i < width - 1; i += 4)
          for (let j = 3; j < height - 1; j += 4)
            if (roll(4))
              r(
                x + offset + i,
                43 - height + j,
                2,
                2,
                night ? (roll(2) ? "#ffd897" : "#91c6cc") : "#daf3dc91",
              );
        offset += width + roll(3);
      }
    }
    for (let k = 1; k < 4; k++) {
      const bar = x + Math.floor((w * k) / 4);
      for (let i = 0; i < 22; i++) r(bar - i - 3, 13 + i, 3, 1, "#fffbe52b");
      r(bar, 12, 3, 31, ink);
      r(bar + 2, 12, 1, 31, "#aa8c71");
    }
    r(x + 2, 18, w - 4, 2, ink);
    r(x - 2, 44, w + 4, 4, wood);
    r(x - 2, 44, w + 4, 2, "#deb580");
  }
  function lamp(x: number) {
    halo(x, 29, 28);
    r(x - 1, 22, 3, 16, ink);
    r(x - 3, 36, 7, 2, wood);
    frame(x - 4, 20, 9, 12, wood, "#ffe29a");
    r(x - 2, 21, 4, 10, "#fff5c4");
    r(x - 5, 19, 11, 3, trim);
    r(x - 5, 30, 11, 2, trim);
  }
  function board(x: number, w: number, mood: boolean) {
    r(x + 2, 15, w, 33, shadow);
    frame(x, 12, w, 33, ink, cream);
    r(x + 2, 14, w - 4, 29, mood ? "#a2644c" : "#d4ddd0");
    const colors = ["#e9ba64", "#6485a7", "#4c9288", "#c95f6a"];
    for (let i = 0; i < 5; i++) {
      const p = x + 5 + i * 10;
      if (mood) {
        const q = 16 + roll(6);
        r(p + 1, q + 1, 9, 12, shadow);
        r(p, q, 9, 12, "#fff1c8");
        r(p + 1, q + 1, 7, 7, colors[i % 4]);
        r(p + 3, q, 2, 2, ink);
        r(p, 35, 7, 6, colors[(i + 1) % 4]);
      } else {
        r(p, 18, 6, 3, colors[i % 4]);
        r(p, 23, 7, 1, "#708582");
        r(p, 27, 6, 4, colors[(i + 2) % 4]);
        r(p, 34, 6, 1, "#708582");
      }
    }
  }
  function rack(x: number) {
    frame(x, 9, 35, 50, ink, "#3a4b5c");
    r(x + 1, 10, 33, 2, "#8896a2");
    for (let i = 0; i < 6; i++) {
      const y = 14 + 7 * i;
      frame(x + 3, y, 29, 6, "#182437", "#263041");
      r(x + 6, y + 2, 11, 1, "#657787");
      for (let j = 0; j < 3; j++) r(x + 20 + 3 * j, y + 2, 2, 2, roll(3) ? "#5ce2cf" : "#f7a75e");
    }
  }
  function cabinet(x: number) {
    r(x + 3, 16, 40, 46, shadow);
    frame(x, 12, 40, 46, ink, "#60716c");
    r(x + 1, 13, 38, 2, "#adbaa7");
    for (let y = 16; y <= 43; y += 13) {
      frame(x + 3, y, 34, 13, "#2a3e3d", "#435a52");
      r(x + 13, y + 3, 14, 3, cream);
      r(x + 15, y + 8, 10, 2, ink);
    }
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Recessed floor, staggered planks or ceramic tiles, and soft contact shade.
  r(2, 5, 268 + extra, 201, shadow);
  r(6, 48, 258 + extra, 155, dark);
  const tiles = ["meeting", "development", "game", "presentation", "kitchen"].includes(kind);
  ctx.save();
  ctx.beginPath();
  ctx.rect(6, 54, 258 + extra, 150);
  ctx.clip();
  for (let row = 0; row < 16; row++) {
    const h = tiles ? 19 : 10,
      w = tiles ? 32 : 60,
      y = 54 + row * h;
    for (let x = 6 - (tiles ? 0 : (row * 19) % w); x < 264 + extra; x += w) {
      r(x + 1, y + 1, w - 1, h - 1, light);
      r(x + 1, y + 1, w - 1, h - 1, ["#ffe79c15", "#37233712", "#37233722", "#ffe79c07"][roll(4)]);
      r(x + 1, y + 1, w - 1, 1, "#ffe7ad31");
      if (!tiles)
        for (let i = 0; i < 4; i++)
          r(x + 2 + roll(37), y + 3 + roll(6), 4 + roll(17), 1, roll(2) ? "#4f251a19" : "#ffeaa31d");
    }
  }
  ctx.restore();
  if (kind !== "kitchen") {
    const w = Math.round(extra * 0.48) + (kind === "meeting" ? 194 : kind === "content" ? 134 : kind === "development" ? 180 : 154),
      x = (270 + extra - w) / 2;
    r(x + 3, 81, w, 95, shadow);
    frame(x, 78, w, 95, ink, rug);
    frame(x + 3, 81, w - 6, 89, trim, rug);
    frame(x + 7, 85, w - 14, 81, trim, rug);
    for (let i = 0; i < 380; i++)
      r(x + 9 + roll(w - 19), 87 + roll(77), 2, 1, roll(2) ? "#fff2bf10" : "#0b143018");
    for (let i = 0; i < 4; i++) {
      const a = i % 2 ? x + w - 14 : x + 13,
        b = i < 2 ? 91 : 159;
      r(a - 3, b - 1, 7, 3, trim);
      r(a - 1, b - 3, 3, 7, trim);
      r(a, b, 1, 1, rug);
    }
    if (kind === "content" || kind === "lounge" || kind === "private-office") {
      for (const a of [x + 22, 248 + extra - x]) {
        for (const b of [103, 125, 147]) {
          for (let i = -7; i <= 7; i++) {
            const half = 7 - Math.abs(i);
            r(a - half, b + i, 2 * half + 1, 1, "#ffe3a632");
            r(a + half, b + i, 1, 1, trim);
            r(a - half, b + i, 1, 1, trim);
          }
          r(a - 1, b - 1, 3, 3, trim);
        }
      }
    }
    if (!tiles)
      for (let i = 2; i < 94; i += 3) {
        r(x - 3, 78 + i, 3, 1, cream);
        r(x + w, 78 + i, 3, 1, cream);
      }
  }
  for (let i = 0; i < 6; i++) {
    r(7, 54, 256 + extra, 3 + i * 2, "#21162514");
    r(7, 54, 3 + i, 142, "#21162510");
    r(260 + extra - i, 54, 3 + i, 142, "#21162510");
  }
  // The wall is a stack of moulding, inset panelling and baseboards.
  frame(2, 1, 266 + extra, 54, ink, wall);
  for (let x = 7; x < 260 + extra; x += 13) {
    r(x, 8, 1, 42, shadow);
    r(x + 1, 8, 1, 42, "#fffba918");
  }
  r(3, 46, 264 + extra, 8, wood);
  r(3, 46, 264 + extra, 2, trim);
  r(3, 52, 264 + extra, 3, ink);
  r(3, 7, 264 + extra, 4, shadow);
  r(3, 1, 264 + extra, 7, ink);
  r(3, 2, 264 + extra, 4, wood);
  r(3, 2, 264 + extra, 2, "#dcaa76");
  for (const x of [2, 260 + extra]) {
    r(x, 4, 8, 196, ink);
    r(x + 2, 5, 4, 194, wood);
    r(x + 2, 5, 2, 192, "#c58c59");
  }
  for (const [x, w] of [
    [2, 46 + Math.round(extra * 0.17)],
    [210 + Math.round(extra * 0.79), 58 + Math.round(extra * 0.21)],
  ]) {
    r(x, 190, w, 14, ink);
    r(x + 1, 191, w - 2, 6, wood);
    r(x + 1, 191, w - 2, 3, trim);
    r(x + 1, 198, w - 2, 3, "#483235");
  }
  if (kind === "development") {
    rack(15);
    rack(52);
    skyline(101, 73 + extra);
    board(192 + extra, 58, false);
  } else if (kind === "content") {
    board(25, 59, true);
    skyline(97, 79 + extra);
    shelf(196 + extra, 56);
  } else if (kind === "finance") {
    cabinet(21);
    skyline(88, 96 + extra);
    cabinet(208 + extra);
  } else if (kind === "meeting" || kind === "team-office") {
    skyline(25, 220 + extra);
  } else if (kind === "kitchen") {
    skyline(81, 108 + extra);
    for (const x of [13, 193 + extra]) {
      frame(x, 12, 64, 30, wood, cream);
      for (let i = 0; i < 2; i++) {
        frame(x + 2 + i * 30, 14, 30, 26, "#ac7655", "#dfae75");
        r(x + 25 - i * 18 + i * 25, 32, 3, 3, wood);
      }
    }
  } else if (kind === "presentation") {
    board(25, 58, false);
    skyline(100, 134 + extra);
  } else if (kind === "game") {
    board(30, 58, true);
    skyline(107, 74 + extra);
    rack(210 + extra);
  } else {
    shelf(16, 66);
    shelf(188 + extra, 66);
    if (kind === "lounge") skyline(97, 77 + extra);
    else {
      ctx.save();
      ctx.translate(Math.floor(extra / 2), 0);
      frame(104, 11, 62, 34, ink, trim);
      r(106, 13, 58, 30, "#28353e");
      // Pixel sunburst in a framed print.
      const colors = [
        "#ff8e32",
        "#72b977",
        "#0a9cc7",
        "#067bb5",
        "#1abca1",
        "#e0ae43",
        "#ff6029",
        "#ea462e",
      ];
      for (let i = 0; i < 8; i++) {
        const theta = (Math.PI * i) / 4;
        for (let d = 5; d <= 11; d++) {
          const x = 135 + Math.round(d * Math.sin(theta)),
            y = 28 - Math.round(d * Math.cos(theta));
          const a = d === 11 ? 2 : 1;
          r(x - a, y - a, 2 * a + 1, 2 * a + 1, colors[i]);
        }
      }
      ctx.restore();
    }
  }
  const sconces: Record<string, number[]> = {
    meeting: [17, 252],
    "team-office": [17, 252],
    development: [94, 183],
    kitchen: [79, 191],
    finance: [74, 196],
    presentation: [92, 247],
    game: [97, 195],
    content: [90, 186],
  };
  for (const x of sconces[kind] ?? [90, 181]) lamp(x > 135 ? x + extra : x);
  plant(24, 80);
  plant(245 + extra, 80);
  ctx.restore();
}
