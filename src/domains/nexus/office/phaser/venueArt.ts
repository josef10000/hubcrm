import type Phaser from "phaser";
import type { OfficeProp } from "../officeModel";

type Pen = Phaser.GameObjects.Graphics;
export function venueArt(prop: OfficeProp) {
  if(prop.kind==="sofa"){
    if(prop.id.startsWith("campus-reception-"))return "lobby";
    if(prop.id.startsWith("campus-atrium-"))return "conservatory";
    if(prop.id.startsWith("campus-garage-"))return "transit";
  }
  if(prop.kind==="chair" && prop.id.startsWith("life-library-"))return "reading";
  if(prop.kind==="sofa" && prop.id.startsWith("campus-pool-"))return "deck";
  if(prop.kind==="coffee-table" && prop.id.startsWith("life-garden-"))return "sketch";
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
  if(kind==="lobby"||kind==="conservatory"||kind==="transit"){
    const steel=kind==="transit", wood=kind==="conservatory";
    const frame=steel?0x344256:wood?0x5c3831:0x25343d;
    const cover=steel?0x638294:wood?0xad6738:0x307475;
    const edge=steel?0xbcd4d5:wood?0xf1b76d:0x66b3a4;
    for(const x of [8,67])rect(x,33,6,10,frame);
    rect(3,26,76,11,frame);
    for(const x of [5,30,55]){
      rect(x,3,23,26,frame);
      rect(x+2,5,19,20,cover);
      rect(x+2,5,19,2,edge);
      rect(x,25,23,9,frame);
      rect(x+1,25,21,7,cover);
      rect(x+2,25,19,2,edge);
      if(steel){
        for(let j=0;j<4;j++)for(let i=0;i<5;i++)rect(x+4+i*3,10+j*3,1,1,frame);
        rect(x+2,29,19,2,0xf5bd70);
      }else if(!wood){
        rect(x+11,14,2,2,frame);
        if(x!==30){rect(x+4,16,13,10,0xe29959);rect(x+5,17,11,2,0xffd694);}
      }
    }
    if(wood)for(let y=6;y<25;y+=5){rect(3,y,76,4,cover);rect(4,y,74,1,edge);}
    for(const x of [1,76]){rect(x,19,5,16,frame);rect(x,19,5,3,edge);}
    return 44;
  }
  if(kind==="reading"){
    rect(9,53,50,11,0x382632);
    rect(5,6,57,48,0x542e33);rect(8,9,51,40,0xb56543);
    rect(12,12,43,22,0xda9059);
    for(const x of [20,32,44])rect(x,21,3,3,0x965139);
    rect(10,39,47,17,0x8a4533);rect(12,38,43,10,0xedaa71);
    for(const x of [2,52]){rect(x,30,13,26,0x663735);rect(x+2,32,9,16,0xb96749);}
    rect(68,11,3,45,0xbb8551);rect(61,56,18,4,0x573b39);
    g.fillStyle(0xffdd88,.2).fillCircle(69,14,13);
    rect(62,2,14,11,0xe8a85c);rect(59,10,22,5,0xffdf94);
    return 65;
  }
  if(kind==="deck"){
    rect(1,7,80,32,0x633f3b);
    rect(3,8,76,27,0xe8ad6e);
    for(let i=0;i<12;i++)rect(5+i*6,10,5,23,0x995439);
    rect(6,5,69,24,0x316873);rect(7,3,67,22,0x6ec4c0);
    for(let x=14;x<74;x+=9)rect(x,3,3,22,0xffe8bc);
    rect(6,2,17,20,0xfff5d9);rect(7,20,15,3,0xe2c99c);
    for(const x of [6,67])rect(x,38,8,5,0x674236);
    return 44;
  }
  if(kind==="sketch"){
    rect(2,9,78,34,0x583435);rect(3,4,76,32,0xd79457);
    for(const x of [17,38])rect(x,8,20,23,0xffedcf);
    for(let i=0;i<4;i++)rect(19,11+i*4,14,1,0x997d61);
    for(let i=0;i<3;i++)rect(62+i*4,10,3,17,[0xc25040,0x165d57,0x3653a1][i]);
    return 44;
  }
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
    g.fillStyle(0x905734).fillEllipse(41,19,22,8);
    rect(35,10,12,10,0x477981);
    for(const x of [34,40,46])g.fillStyle(0xffeaaa).fillCircle(x,8+(x%5),4);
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
