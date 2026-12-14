import type Phaser from "phaser";
import type { OfficePropKind } from "../officeModel";

export function drawOfficeFurniture(
  art: Phaser.GameObjects.Graphics,
  kind: OfficePropKind,
) {
  const { rect, panel } = painter(art);
  art.fillStyle(0x352b26, 0.3).fillRoundedRect(3, 6, 76, 41, 5);
  if (kind === "pouf") {
    art.fillStyle(0x775961).fillEllipse(40, 29, 65, 35);
    art.fillStyle(0xbb8990).fillEllipse(40, 21, 65, 32);
    art.lineStyle(2, 0xd6a6aa).strokeEllipse(40, 21, 56, 26);
    for (const x of [28, 49])
      for (const y of [16, 26]) {
        rect(x - 1, y + 1, 5, 2, 0xdaa797);
        rect(x, y, 3, 2, 0x764a57);
      }
    return;
  }
  if (kind === "fridge" || kind === "elevator") {
    art.fillStyle(0x657e84).fillRect(10, 2, 60, 45);
    art.fillStyle(0xc2d0ce).fillRect(12, 0, 56, 42);
    art.lineStyle(2, 0x8ea5a8).lineBetween(40, 1, 40, 42);
    art.fillStyle(0x586c71).fillRect(34, 12, 3, 10).fillRect(44, 12, 3, 10);
    rect(12, 0, 56, 2, 0xeaf0de);
    rect(12, 39, 56, 3, 0x889ea4);
    rect(14, 3, 3, 36, 0xe6eee8);
    rect(44, 3, 3, 36, 0xe6eee8);
    if (kind === "elevator") {
      panel(30, 0, 20, 8, ink);
      rect(34, 3, 5, 2, 0x70e4bb);
      rect(43, 3, 3, 2, gold);
      rect(11, 42, 58, 2, 0x4a5660);
      rect(10, 44, 60, 2, 0xa6a9a8);
      art.fillStyle(0x324d58).fillRect(60, 15, 4, 9);
      art.fillStyle(0xf0ca7b).fillCircle(62, 18, 1);
    } else {
      rect(20, 10, 9, 11, cream);
      rect(23, 9, 3, 3, 0xcb6440);
      rect(22, 14, 5, 1, 0x899793);
      rect(22, 17, 4, 1, 0x899793);
      rect(54, 7, 6, 5, 0x648a89);
      rect(59, 16, 5, 5, gold);
      for (let i = 0; i < 5; i++) rect(18 + i * 4, 35, 2, 3, 0x68777d);
    }
    return;
  }
  if (kind === "kitchen-counter") {
    art.fillStyle(0x8a7863).fillRect(2, 11, 76, 34);
    art.fillStyle(0xe6dcc3).fillRect(0, 0, 80, 23);
    art
      .lineStyle(1, 0x5c5146)
      .lineBetween(26, 24, 26, 44)
      .lineBetween(53, 24, 53, 44);
    art.fillStyle(0x718990).fillRoundedRect(6, 3, 25, 15, 3);
    art
      .lineStyle(2, 0xbdd2cf)
      .lineBetween(20, 6, 20, 1)
      .lineBetween(20, 1, 26, 1);
    art.fillStyle(0x37454d).fillRect(49, 1, 18, 18);
    art.fillStyle(0xc6e1d3).fillRect(52, 4, 12, 4);
    art.fillStyle(0xf4e8ce).fillRect(54, 13, 7, 5);
    rect(1, 22, 78, 2, 0xc0aa89);
    rect(1, 24, 78, 2, 0x644c3b);
    rect(1, 41, 78, 3, 0x544a44);
    for (const x of [2, 28, 55]) {
      rect(x, 26, 23, 15, 0xa46b4b);
      rect(x + 2, 27, 19, 12, 0xc18d64);
      rect(x + 7, 28, 9, 2, 0x5b4140);
    }
    rect(35, 9, 10, 10, 0xb79a70);
    rect(36, 8, 8, 9, 0xd3b080);
    panel(37, 10, 4, 5, 0xb74c35);
    panel(40, 8, 4, 5, 0x789548);
    mug(art, 68, 10);
    return;
  }
  art
    .fillStyle(kind === "pool-table" ? 0x735139 : 0xa6aaa0)
    .fillRoundedRect(0, 0, 80, 40, 5);
  art.lineStyle(3, 0xbe9d72).strokeRoundedRect(2, 2, 76, 34, 4);
  if (kind === "stairs") {
    for (let i = 0; i < 6; i++) {
      const y = 2 + 6 * i;
      rect(6, y, 68, 2, 0xd6c09a);
      rect(6, y + 2, 68, 3, 0x897362);
      rect(6, y + 5, 68, 1, 0x544442);
    }
    for (const x of [1, 73]) {
      rect(x, 0, 6, 41, 0x5d433a);
      rect(x + 1, 1, 4, 37, 0xb8814d);
      rect(x + 1, 1, 1, 37, 0xe3b574);
      panel(x - 1, 35, 8, 8, 0x5d433a);
      rect(x, 36, 6, 4, gold);
    }
  }
  if (kind === "pool-table") {
    art.fillStyle(0x306c55).fillRoundedRect(6, 5, 68, 27, 3);
    for (const x of [7, 40, 73])
      for (const y of [6, 31]) art.fillStyle(0x283730).fillCircle(x, y, 3);
    art.fillStyle(0xf8ebcf).fillCircle(34, 15, 2);
    art.fillStyle(0xe7bb55).fillCircle(48, 22, 2);
    art.fillStyle(0xbc6355).fillCircle(51, 18, 2);
    art.lineStyle(1, 0xd4b991).lineBetween(10, 12, 32, 17);
  }
}

type Graphics = Phaser.GameObjects.Graphics;

// Stepped corners keep the silhouettes crisp when Phaser scales the scene.
function painter(art: Graphics) {
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: number,
    alpha = 1,
  ) {
    art.fillStyle(color, alpha).fillRect(x, y, w, h);
  }
  function panel(
    x: number,
    y: number,
    w: number,
    h: number,
    color: number,
    corner = 1,
  ) {
    rect(x + corner, y, w - 2 * corner, h, color);
    rect(x, y + corner, w, h - 2 * corner, color);
  }
  return { rect, panel };
}

const ink = 0x222632;
const gold = 0xe0b16b;
const cream = 0xf9e9c4;

function seat(art: Graphics, cx: number, y: number, front: boolean) {
  const { rect, panel } = painter(art);
  const x = cx - 13;
  rect(x + 3, y + 25, 24, 4, 0x1d1725, 0.32);
  rect(x + 11, y + 17, 4, 10, ink);
  rect(x + 4, y + 24, 18, 3, ink);
  rect(x + 6, y + 24, 14, 1, 0x849198);
  for (const dx of [3, 20]) panel(x + dx, y + 25, 4, 4, ink);
  function back(offset: number) {
    panel(x + 2, y + offset, 22, 15, ink, 2);
    panel(x + 4, y + offset + 1, 18, 11, 0x456070, 2);
    rect(x + 6, y + offset + 1, 14, 2, 0x76939b);
    rect(x + 6, y + offset + 4, 14, 8, 0x344859);
    rect(x + 7, y + offset + 8, 12, 2, 0x4d6978);
    if (front) rect(x + 11, y + offset + 11, 4, 3, 0x849198);
  }
  if (!front) back(0);
  panel(x + 2, y + 12, 22, 10, ink, 2);
  rect(x + 4, y + 13, 18, 6, 0x526c75);
  rect(x + 4, y + 18, 18, 2, 0x79949b);
  for (const dx of [0, 22]) {
    rect(x + dx + 1, y + 12, 2, 8, ink);
    panel(x + dx, y + 10, 4, 6, ink);
    rect(x + dx + 1, y + 10, 2, 2, 0xa3afb0);
  }
  if (front) back(7);
}

function display(
  art: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  chart: boolean,
) {
  const { rect, panel } = painter(art);
  panel(x, y, w, h, ink);
  rect(x + 2, y + 2, w - 4, h - 5, 0x163243);
  rect(x + 2, y + 2, w - 4, 2, 0x426179);
  rect(x + 4, y + 2, 2, 1, 0xff9780);
  rect(x + 7, y + 2, 2, 1, gold);
  rect(x + 10, y + 2, 2, 1, 0x7fe2d4);
  rect(x + 2, y + 4, 4, h - 7, 0x284758);
  if (chart) {
    const heights = [4, 6, 4, 7, 9, 7];
    heights.forEach((bar, i) =>
      rect(x + 8 + i * 4, y + h - 4 - bar, 3, bar, i === 4 ? gold : 0x53c6c7),
    );
  } else {
    const colors = [0x70dfdf, 0x99aedf, 0x83c6af, gold, 0xa1b3dc];
    for (let row = 0; row < Math.floor((h - 8) / 3); row++) {
      const left = x + 8 + (row % 3) * 2;
      rect(left, y + 6 + row * 3, 4, 2, colors[row % colors.length]);
      rect(left + 6, y + 6 + row * 3, w - 22 - (row % 3) * 3, 2, 0x6299a8);
    }
  }
  rect(x + w - 6, y + h - 2, 2, 1, 0x7fffe9);
  rect(x + 1, y + 1, w - 2, 1, 0x54626f);
}

function keyboard(art: Graphics, x: number, y: number) {
  const { rect, panel } = painter(art);
  panel(x, y, 28, 9, ink);
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 8; i++)
      rect(x + 2 + i * 3, y + 1 + row * 3, 2, 2, i === 7 ? gold : 0x8c9da5);
  }
  rect(x + 8, y + 7, 11, 1, 0xbfced4);
}

function mug(art: Graphics, x: number, y: number) {
  const { rect, panel } = painter(art);
  rect(x, y + 6, 10, 3, ink, 0.3);
  rect(x + 7, y + 2, 3, 4, cream);
  rect(x + 7, y + 3, 2, 2, 0x8e604a);
  panel(x, y, 8, 8, 0xc9b9a5);
  rect(x, y + 1, 6, 5, cream);
  rect(x + 1, y + 1, 6, 2, 0x79432e);
}

export function drawStation(art: Graphics, system: string): void {
  const { rect, panel } = painter(art);
  rect(8, 52, 89, 8, 0x211a2a, 0.3);
  // Pedestal and drawer fronts under a maple worktop.
  panel(6, 34, 88, 23, ink, 2);
  rect(9, 43, 82, 10, 0x624039);
  rect(29, 51, 59, 6, 0x342b32);
  rect(88, 45, 4, 10, 0xaf7550);
  for (const y of [42, 49]) {
    rect(9, y, 19, 6, 0x93593a);
    rect(10, y, 17, 1, 0xbf8050);
    rect(15, y + 2, 7, 2, ink);
    rect(16, y + 2, 5, 1, gold);
  }
  panel(2, 17, 96, 28, 0x422f30, 2);
  panel(3, 18, 94, 25, 0x96583d, 2);
  panel(3, 18, 94, 21, 0xd6995e, 2);
  rect(5, 19, 90, 1, 0xffcf88);
  rect(5, 38, 90, 2, 0xf2b971);
  for (let i = 0; i < 16; i++)
    rect(6 + ((i * 17) % 80), 21 + ((i * 7) % 16), 7, 1, 0x975c43, 0.47);
  panel(29, 25, 46, 13, 0x524645);
  if (system === "laptop") {
    display(art, 33, 10, 34, 19, false);
    panel(32, 28, 36, 11, 0xc5cecd);
    keyboard(art, 36, 28);
    rect(45, 37, 10, 2, 0x7c8d97);
    // Bound sketchbook and bookmark.
    rect(15, 22, 13, 13, 0x804235);
    rect(16, 24, 12, 10, cream);
    rect(15, 21, 13, 11, 0x477076);
    rect(17, 21, 1, 11, 0x75a79e);
    rect(24, 28, 2, 8, gold);
  } else {
    const dual = system === "dual-monitor";
    const width = dual ? 34 : 44;
    for (const cx of dual ? [32, 68] : [50]) {
      rect(cx - 3, 21, 6, 7, ink);
      rect(cx - 1, 23, 2, 4, 0x6b7a80);
      panel(cx - 8, 26, 16, 3, ink);
      display(art, cx - width / 2, 2, width, 22, cx === 68);
    }
    keyboard(art, 36, 29);
    if (!dual) {
      panel(78, 7, 14, 24, ink);
      rect(80, 9, 9, 20, 0x3c4e5a);
      for (const y of [11, 14, 17]) rect(82, y, 5, 1, ink);
      rect(83, 25, 3, 2, 0x65e5d8);
    }
  }
  panel(67, 30, 5, 6, 0xc3c8c6);
  rect(69, 30, 1, 3, 0x435562);
  mug(art, 16, system === "laptop" ? 32 : 27);
  // Desktop succulent.
  panel(6, 23, 9, 9, 0x754232);
  rect(7, 24, 7, 6, 0xc46c45);
  rect(6, 23, 9, 2, 0xe7a564);
  panel(4, 16, 5, 6, 0x49734b);
  panel(10, 17, 5, 5, 0x6c9b4c);
  rect(8, 13, 3, 10, 0x83ab55);
  rect(9, 13, 2, 4, 0xbad474);
  seat(art, 50, 43, true);
}

export function drawConference(art: Graphics): void {
  const { rect, panel } = painter(art);
  const places = [36, 72, 108];
  for (const x of places) seat(art, x, 1, false);
  rect(12, 61, 124, 8, 0x271a24, 0.32);
  for (const x of [15, 119]) {
    rect(x, 52, 10, 13, 0x482d2a);
    rect(x + 1, 53, 5, 10, 0x956140);
  }
  panel(4, 20, 136, 43, 0x412930, 6);
  panel(6, 21, 132, 39, 0x825037, 5);
  panel(6, 19, 132, 37, 0xae6942, 5);
  rect(11, 19, 122, 2, 0xe6a462);
  rect(11, 54, 122, 2, 0xe9ae6c);
  for (let i = 0; i < 36; i++)
    rect(12 + ((i * 31) % 112), 22 + ((i * 11) % 31), 9, 1, 0xf6c286, 0.32);
  panel(18, 25, 108, 25, 0x6e4036, 4);
  panel(20, 26, 104, 22, 0x915039, 4);
  // Inset cable channel, speakerphone, files and water glasses.
  panel(46, 34, 52, 6, 0x583832);
  rect(49, 35, 46, 2, gold);
  panel(65, 31, 14, 12, ink, 3);
  panel(67, 32, 10, 8, 0x526274, 2);
  rect(70, 35, 4, 2, 0x78e3d3);
  for (const x of places) {
    for (const y of [23, 43]) {
      rect(x - 7, y + 1, 14, 10, 0x5e3831);
      rect(x - 7, y, 14, 9, cream);
      rect(x - 5, y + 2, 9, 1, 0x668593);
      rect(x - 5, y + 4, 6, 1, 0x91a0a5);
      rect(x + 4, y + 1, 1, 7, ink);
      panel(x + 10, y, 5, 6, 0x80bcc6);
      rect(x + 11, y, 3, 2, 0xd7eee4);
    }
    seat(art, x, 56, true);
  }
}
