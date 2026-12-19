import type Phaser from "phaser";
import type { OfficeProp } from "../officeModel";

type Pen = Phaser.GameObjects.Graphics;
export function venueArt(prop: OfficeProp) {
  if (prop.id.startsWith("life-spa-")) {
    if (prop.kind === "fridge") return "shower";
    if (prop.kind === "kitchen-counter") return "sink";
  }
  if (prop.id.startsWith("life-cinema-")) {
    if (prop.kind === "desk") return "tickets";
    if (prop.kind === "whiteboard") return "screen";
    if (prop.kind === "chair") return "armchair";
  }
  if (prop.kind === "coffee-table" && prop.id.startsWith("life-terrace-")) return "bistro";
  if (prop.kind === "bookshelf" && prop.id.startsWith("life-studio-")) return "mixer";
  if (prop.kind === "plant" && prop.id.startsWith("life-garden-")) return "flowers";
  if (prop.kind === "sofa" && /^life-(garden|terrace)-/.test(prop.id)) return "bench";
  if (prop.kind === "bookshelf" && prop.id.startsWith("life-library-")) return "books";
}

export function venueTexture(g: Pen, kind: NonNullable<ReturnType<typeof venueArt>>) {
  const rect = (x: number, y: number, w: number, h: number, color: number) =>
    g.fillStyle(color).fillRect(x, y, w, h);
  if(kind==="tickets"){
    rect(3,1,76,57,0x251d32);
    rect(6,4,70,48,0x873648);
    rect(9,16,64,24,0x324457);
    for(let x=6;x<76;x+=10){
      rect(x,5,5,9,0xffe3ad);
      rect(x+1,14,3,2,0xf3b45e);
    }
    rect(36,16,4,24,0xddab69);
    rect(1,38,80,5,0xffc880);
    rect(8,46,66,8,0x63233a);
    for(const x of [17,50]){
      rect(x,26,14,12,0x231f30);
      rect(x+2,28,10,5,0x5dc7c7);
      rect(x+5,36,12,4,0xffebc9);
    }
    return 58;
  }
  if (kind === "bistro") {
    rect(29, 29, 24, 17, 0x453337);
    rect(19, 44, 44, 5, 0x603f39);
    g.fillStyle(0x563332).fillEllipse(41, 23, 80, 36);
    g.fillStyle(0xbe7646).fillEllipse(41, 19, 80, 36);
    g.fillStyle(0xedac63).fillEllipse(41, 16, 75, 31);
    for (const x of [24, 54]) {
      g.fillStyle(0x9b6247).fillEllipse(x, 21, 25, 10);
      g.fillStyle(0xffedcd).fillEllipse(x, 19, 24, 10);
      rect(x-7, 10, 14, 11, 0xfff7e7);
      rect(x+6, 12, 5, 6, 0xfff7e7);
      rect(x-5, 11, 10, 4, 0x774638);
    }
    return 50;
  }
  if (kind === "mixer") {
    rect(1, 0, 80, 80, 0x201f37);
    rect(4, 3, 74, 74, 0x444462);
    rect(6, 4, 70, 3, 0xa398bd);
    for (const x of [9, 42]) {
      rect(x, 10, 30, 23, 0x102a39);
      for (let i=0;i<8;i++) {
        const h=5+(i*7+x)%15;
        rect(x+3+i*3, 31-h, 2, h, h>12 ? 0xff9d85 : 0x5ae5cb);
      }
    }
    for (let i=0;i<8;i++) {
      const x=10+8*i;
      rect(x, 39, 5, 5, i%2 ? 0xb884d6 : 0x74cbdb);
      rect(x+1, 47, 3, 25, 0x262141);
      rect(x-1, 48+(i*7)%19, 7, 5, 0xe1dddc);
    }
    return 82;
  }
  if (kind === "shower") {
    rect(8, 1, 66, 93, 0x304356);
    rect(11, 4, 60, 87, 0x729caa);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 8; j++) rect(12 + i * 10, 5 + j * 10, 9, 9, (i + j) % 2 ? 0xa0cbd2 : 0xacd4d9);
    rect(22, 11, 4, 47, 0x586b7a);
    rect(24, 11, 19, 4, 0x607889);
    rect(34, 14, 17, 5, 0xeaf7ff);
    rect(13, 27, 56, 60, 0x598794);
    for (let i = 0; i < 6; i++) rect(14 + i * 9, 29, 7, 56, i % 2 ? 0xb3dddd : 0x8bbcc6);
    rect(8, 24, 66, 3, 0xeaf8ed);
    rect(11, 87, 60, 5, 0xdfe8dc);
    return 96;
  }
  if (kind === "screen") {
    rect(0, 1, 82, 48, 0x161825);
    rect(3, 4, 76, 41, 0x46496e);
    for (let i = 0; i < 5; i++)
      rect(4, 5 + i * 6, 74, 6, [0x2d315d, 0x51477b, 0xba6780, 0xf89870, 0xffce81][i]);
    g.fillStyle(0xffedb0).fillCircle(55, 24, 7);
    for (let x = 4; x < 78; x++) {
      const y = Math.round(29 + Math.sin(x / 6) * 4 + Math.sin(x / 3) * 2);
      rect(x, y, 1, 44 - y, 0x463756);
      const near = Math.round(35 + Math.cos(x / 8) * 3);
      rect(x, near, 1, 44 - near, 0x1c243f);
    }
    rect(2, 48, 78, 2, 0x857b8f);
  } else if (kind === "armchair") {
    g.fillStyle(0x381e37).fillRoundedRect(7, 0, 68, 47, 9);
    g.fillStyle(0xa3374a).fillRoundedRect(12, 2, 58, 30, 8);
    rect(17, 6, 48, 2, 0xe36567);
    rect(16, 31, 50, 12, 0xc54a52);
    for (const x of [5, 67]) rect(x, 18, 10, 24, 0x652136);
  } else if (kind === "sink") {
    rect(2, 12, 78, 36, 0x537984);
    rect(0, 3, 82, 23, 0xfaf8df);
    for (const x of [8, 49]) {
      rect(x, 7, 25, 14, 0x9ccbd5);
      rect(x + 10, 2, 5, 11, 0x627785);
      rect(x + 9, 32, 9, 2, 0xf6f2db);
    }
  } else if (kind === "bench") {
    for (const x of [8, 67]) rect(x, 6, 6, 41, 0x36444b);
    for (const y of [4, 13, 25, 34]) {
      rect(2, y, 78, 8, 0x844334);
      rect(3, y, 76, 5, 0xcb8454);
      rect(3, y, 76, 1, 0xf7bc72);
    }
  } else if (kind === "books") {
    rect(1, 0, 80, 76, 0x512d31);
    for (const y of [2, 26, 50]) {
      rect(3, y, 76, 2, 0xf2b17d);
      for (let i = 0; i < 14; i++) {
        const height = 12 + ((i * 5 + y) % 9);
        rect(
          6 + i * 5,
          y + 22 - height,
          4,
          height,
          [0x65839a, 0xb94f42, 0xe6ae42, 0x7c9865, 0x8870aa][(i + y) % 5],
        );
        rect(6 + i * 5, y + 17, 4, 1, 0xffeab1);
      }
    }
    return 78;
  } else {
    rect(3, 30, 76, 19, 0x8f4736);
    rect(0, 28, 82, 6, 0xcf8157);
    for (let i = 0; i < 12; i++) {
      const x = 7 + i * 6,
        y = 6 + ((i * 7) % 16);
      rect(x, y, 3, 31 - y, 0x366548);
      g.fillStyle(0x62974c).fillEllipse(x + 2, y + 7, 13, 6);
      g.fillStyle(i % 2 ? 0xffb4ce : 0xffe99b).fillCircle(x, y, 5);
      rect(x - 1, y - 1, 3, 3, 0xe97c45);
    }
  }
  return 50;
}
