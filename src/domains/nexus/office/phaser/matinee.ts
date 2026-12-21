import type Phaser from 'phaser';

type Ink = Phaser.GameObjects.Graphics;

// A travelling programme. The film keeps running when a viewer changes seats.
// Each reel is the same length as a cinema reservation.
export const reelSeconds = 32;
export function projection(g: Ink, time: number, seats: ReadonlySet<number>) {
  const reel = Math.floor(time / (reelSeconds * 1000)) % 3;
  const phase = (time / (reelSeconds * 1000)) % 1;
  const cool = reel === 1;
  // The sunrise and ocean reels cover only the screen. The mountain reel
  // reuses the painted landscape on the auditorium's static texture.
  if (reel !== 0) {
    for (let j = 0; j < 12; j++) {
      const tint = cool ? 0x215578 + j * 0x030504 : 0xbc5969 + j * 0x040904;
      g.fillStyle(tint).fillRect(196, 26 + 10 * j, 608, 10);
    }
    const sunY = cool ? 67 : 148 - 86 * Math.sin(phase * Math.PI);
    const sunX = cool ? 661 : 286 + phase * 340;
    g.fillStyle(0xffdfb6, 0.12).fillCircle(sunX, sunY, 38);
    g.fillStyle(0xffefcc).fillCircle(sunX, sunY, 30);
    g.fillStyle(cool ? 0x1e4968 : 0x572e55).fillRect(196, 146, 608, 74);
    for (let i = 0; i < 32; i++) {
      const x = 196 + i * 19;
      const h = 14 + Math.sin(i * 0.88) * 9 + Math.cos(i * 0.36) * 7;
      const y = Math.round(146 - h * (cool ? 1 : 2.4));
      if (cool) g.fillStyle(0x315470).fillTriangle(x, y + 2, x + 19, 146, x, 146);
      else {
        g.fillStyle(0x593559).fillRect(x, y, 19, 146 - y);
        g.fillStyle(0x372442).fillRect(x + 2, y - 3, 12, 3);
        if (h > 9)
          g.fillStyle(0xffc078)
            .fillRect(x + 4, y + 5, 3, 4)
            .fillRect(x + 11, y + 5, 3, 4);
      }
    }
    for (let i = 0; i < 18; i++) {
      const x = 206 + ((i * 79 + phase * 378) % 560);
      const y = 148 + ((i * 13) % 66);
      const glow = Math.abs(x - sunX) < 60;
      g.fillStyle(glow ? 0xffe488 : 0x8fcdff, glow ? 0.8 : 0.32).fillRect(x, y, 17, 2);
    }
    const x = 232 + 535 * phase;
    if (cool) {
      const y = 177 + Math.round(3 * Math.sin(phase * 50));
      g.fillStyle(0x1b2034)
        .fillRect(x - 20, y, 40, 5)
        .fillRect(x - 16, y + 5, 26, 4)
        .fillRect(x - 1, y - 42, 2, 42);
      g.fillStyle(0xffda90).fillTriangle(x + 2, y - 40, x + 2, y - 2, x + 21, y - 2);
      g.fillStyle(0xff9276).fillTriangle(x - 3, y - 33, x - 3, y - 3, x - 17, y - 3);
      g.fillStyle(0xe5ffff, 0.7)
        .fillRect(x - 29, y + 6, 14, 2)
        .fillRect(x + 10, y + 5, 11, 2);
      for (let i = 0; i < 3; i++) {
        const u = x - 4 - i * 9,
          v = y - 70 - (i % 2) * 8,
          wing = Math.round(Math.sin(time / 280 + i) * 4);
        g.lineStyle(2, 0x15243c)
          .lineBetween(u - 5, v - wing, u, v)
          .lineBetween(u, v, u + 5, v - wing);
      }
    } else {
      const y = 74 + 16 * Math.sin(phase * 12);
      g.fillStyle(0x251b43)
        .fillRect(x - 6, y + 26, 12, 8)
        .fillRect(x - 4, y + 15, 2, 13)
        .fillRect(x + 3, y + 15, 2, 13);
      g.fillStyle(0xb93545).fillCircle(x, y, 17);
      g.fillStyle(0xffbf51).fillEllipse(x, y, 14, 34);
      g.fillStyle(0xffeebc).fillRect(x - 2, y - 16, 4, 31);
    }
  }
  for (const i of seats) {
    // A soft pool of screen light on occupied seat backs.
    const x = 160 + (i % 12) * 52 + (i % 12 >= 6 ? 108 : 0);
    const y = 306 + Math.floor(i / 12) * 74;
    g.fillStyle(cool ? 0x83d8ff : 0xffcb86, 0.16).fillEllipse(x, y - 8, 38, 16);
  }
  // Projector fades to black between reels.
  const fade = Math.max(0, 1 - Math.min(phase, 1 - phase) * 32);
  if (time && fade) g.fillStyle(0x171329, fade).fillRect(196, 26, 608, 194);
  return cool ? 0x9aceff : 0xff926a;
}
