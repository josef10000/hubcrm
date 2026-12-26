import type Phaser from "phaser";
import { seat } from "./furnitureArt";

type Graphics = Phaser.GameObjects.Graphics;

export type Screen='chart'|'art'|'text'|'inbox'|'code';
export function workstationScreen(role:string):Screen{
  if(/financ|an[áa]lis|analytics|dados|vendas|gestão|econom|custos/.test(role))return 'chart';
  if(/design|arte|criativ|ilustra|gráfic|visual|vídeo/.test(role))return 'art';
  if(/marketing|conteúdo|redação|pesquisa|editor|copy/.test(role))return 'text';
  if(/social|atendimento|assist|coordena|cliente|secretaria/.test(role))return 'inbox';
  return 'code';
}
function activity(g: Graphics, x: number, y: number, w: number, h: number, tick: number, mode: Screen) {
  g.fillStyle(0x74d8e4, 0.07).fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle(0x183c50).fillRect(x + 2, y + 2, w - 4, h - 5);
  g.fillStyle(0x426179).fillRect(x + 2, y + 2, w - 4, 2);
  g.fillStyle(0xff9780).fillRect(x + 4, y + 2, 2, 1);
  g.fillStyle(0xe0b16b).fillRect(x + 7, y + 2, 2, 1);
  g.fillStyle(0x7fe2d4).fillRect(x + 10, y + 2, 2, 1);
  g.fillStyle(0x284758).fillRect(x + 2, y + 4, 4, h - 7);
  g.fillStyle(0x7fffe9).fillRect(x + w - 6, y + h - 2, 2, 1);
  if(mode==='art'){
    g.fillStyle(0xffdd9a).fillRect(x+8,y+5,w-17,h-9);
    g.fillStyle(0xea6963).fillCircle(x+w-15,y+8,2);
    g.fillStyle(0x369bb1).fillTriangle(x+8,y+h-4,x+14,y+6,x+w-10,y+h-4);
    g.fillStyle(0x295a71).fillTriangle(x+13,y+h-4,x+w-13,y+9,x+w-9,y+h-4);
    [0xf06678,0xffc162,0x57c5ac].forEach((col,i)=>g.fillStyle(col).fillRect(x+w-7,y+5+4*i,4,3));
    const cursor=x+10+Math.round((w-24)*(.5+.5*Math.sin(tick/6)));
    g.fillStyle(0xfffbed).fillTriangle(cursor,y+8,cursor+4,y+10,cursor,y+13);
  } else if(mode==='text'){
    g.fillStyle(0xe8ebe0).fillRect(x+10,y+5,w-17,h-8);
    g.fillStyle(0x45929b).fillRect(x+12,y+6,w-24,2);
    for(let row=0;row<3;row++){
      g.fillStyle(0x64757d).fillRect(x+12,y+9+row*2,row===2?1+tick%(w-22):w-21,1);
    }
  } else if(mode==='inbox'){
    for(let row=0;row<3;row++){
      const right=row%2;
      g.fillStyle(right?0x6bd5b7:0xd4dfdf).fillRect(x+8+right*8,y+5+4*row,w-20,3);
    }
    if(tick%12<8)g.fillStyle(0xff8f69).fillCircle(x+w-5,y+5,2);
  } else if (mode==='chart') {
    const heights = [4, 6, 4, 7, 9, 7];
    for (let i = 0; i < heights.length; i++) {
      const bar = heights[(i + Math.floor(tick / 5)) % heights.length];
      g.fillStyle(bar === 9 ? 0xe0b16b : 0x53c6c7).fillRect(x + 8 + i * 4, y + h - 4 - bar, 3, bar);
    }
  } else {
    const colors = [0x70dfdf, 0x99aedf, 0x83c6af, 0xe0b16b];
    const rows = Math.floor((h - 8) / 3);
    for (let i = 0; i < rows; i++) {
      const left = x + 8 + (i % 3) * 2;
      const top = y + 6 + i * 3;
      const length = w - 22 - (i % 3) * 3;
      const typing = i === rows - 1;
      const pixels = typing ? Math.min(length, 1 + 2 * (tick % 14)) : length;
      g.fillStyle(colors[(i + Math.floor(tick / 14)) % colors.length]).fillRect(left, top, 4, 2);
      g.fillStyle(0x72adbd).fillRect(left + 6, top, pixels, 2);
      if (typing && tick % 6 < 4) g.fillStyle(0xffebbc).fillRect(left + 7 + pixels, top, 1, 2);
    }
  }
}

const accents=[0x77d9b9,0xf1977f,0xf4cd6c,0x8ba2d6,0xb2dd69,0xdba2d9,0xedcdab,0x45abcc];
export function deskSignature(owner:string){
  let seed=2166136261;
  for(let i=0;i<owner.length;i++)seed=Math.imul(seed^owner.charCodeAt(i),16777619)>>>0;
  return {variant:seed%6,accent:accents[(seed>>>8)%accents.length]};
}

/** Render in the same 100 × 74 coordinate system as drawStation, with the chair free to roll out. */
export function paintStation(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  model: string,
  working: boolean,
  seated: number,
  time: number,
  rotationDegrees = 0,
  role = "",
  published = false,
  owner = "",
  notice?: "review" | "blocked",
) {
  const scale = width / 100;
  g.save().translateCanvas(x, y);
  if (rotationDegrees) g.rotateCanvas((rotationDegrees * Math.PI) / 180);
  g.scaleCanvas(scale, scale).translateCanvas(-50, -37);
  const mode=workstationScreen(role);
  const analyst=mode==='chart';
  if (working) {
    const tick = Math.floor((time + Math.abs(x + y) * 3) / 185);
    if (model === "laptop") activity(g, 33, 10, 34, 19, tick, mode);
    else if (model === "dual-monitor") {
      activity(g, 15, 2, 34, 22, tick, mode);
      activity(g, 51, 2, 34, 22, tick, analyst?'text':'chart');
    } else activity(g, 28, 2, 44, 22, tick, mode);
    g.fillStyle(0x7cd9dd, 0.12).fillRect(33, 28, 34, 10);
  }
  else if (seated === 0) {
    // Hide the amber standby light and leave a dark reflection on the bare glass.
    const sleep = (left:number,top:number,w:number,h:number) => {
      g.fillStyle(0x0a1520).fillRect(left+2,top+2,w-4,h-5);
      g.fillStyle(0x203241).fillTriangle(left+2,top+2,left+15,top+2,left+2,top+12);
      g.fillStyle(0x182638).fillRect(left+w-6,top+h-2,2,1);
    };
    if(model==='laptop')sleep(33,10,34,19);
    else if(model==='dual-monitor'){sleep(15,2,34,22);sleep(51,2,34,22);}
    else sleep(28,2,44,22);
  }
  if (role === "studio") {
    g.lineStyle(3, 0x292536).lineBetween(91, 31, 82, 7).lineBetween(82, 7, 67, 13);
    g.fillStyle(0x1e263a).fillRoundedRect(62, 11, 9, 16, 4);
    g.fillStyle(0x95b1c5).fillRect(63, 14, 7, 5);
    g.fillStyle(0xf7625f).fillCircle(66, 23, 1.5);
    g.fillStyle(0x192837).fillRect(34, 5, 24, 15);
    if(working)for (let i = 0; i < 10; i++)
      g.fillStyle(i % 2 ? 0x65fadc : 0x86bfea).fillRect(36 + i * 2, 10 - ((i+Math.floor(time/240)) % 3), 1, 3 + (i % 5));
  } else if (/design|arte|criativ|conteúdo|ilustra|gráfic|visual/.test(role)) {
    g.fillStyle(0x233748).fillRoundedRect(29, 26, 35, 13, 2);
    if(working){
    g.fillStyle(0x99def7).fillRect(33, 28, 28, 9);
    g.fillStyle(0x6560a1).fillTriangle(35, 36, 43, 29, 54, 36);
    g.fillStyle(0xff957d).fillCircle(53, 31, 2);
    }
    const tip = working ? Math.round(5 * Math.sin(time / 600)) : 0;
    g.lineStyle(2, 0xfff7da).lineBetween(55 + tip, 35, 66 + tip, 26);
    [0xf98975, 0xf8da88, 0x5173ac].forEach((color, i) => g.fillStyle(color).fillCircle(78 + 5 * i, 35, 2));
  } else if (analyst) {
    // Compact thermal report printer beside the workstation.
    g.fillStyle(0x384052).fillRoundedRect(4, 17, 22, 18, 2);
    g.fillStyle(0xbcd0d4).fillRect(6, 19, 18, 12);
    g.fillStyle(0x172934).fillRect(8, 23, 14, 3);
    const feed = working ? Math.floor(time / 430) % 12 : 4;
    g.fillStyle(0xfff1d6).fillRect(9, 25, 12, feed);
    for (let i = 1; i < feed; i += 3) g.fillStyle(0x526a80).fillRect(11, 25 + i, 8, 1);
  }
  if(owner){
    const {variant,accent}=deskSignature(owner);
    // The analyst's printer needs the left side. Put their keepsake beside
    // the paper stack instead, below the monitor and clear of the keyboard.
    g.save().translateCanvas(analyst?72:0,analyst?4:0);
    g.fillStyle(0x192435,0.42).fillEllipse(12,36,15,5);
    if (variant === 0) {
      g.fillStyle(accent).fillRect(8,29,8,7);
      g.fillStyle(0x468771).fillCircle(9,27,4).fillCircle(15,26,4);
      g.fillStyle(0x91cc78).fillCircle(12,23,4);
    } else if (variant === 1) {
      g.fillStyle(accent).fillRect(6,24,12,12);
      g.fillStyle(0x427280).fillRect(7,25,10,9);
      g.fillStyle(0xffdb92).fillCircle(14,28,2);
      g.fillStyle(0x83c99d).fillTriangle(7,34,11,28,16,34);
    } else if(variant===2) {
      // Pocket camera. Cups belong in a drinking animation, not on an empty desk.
      g.fillStyle(0x182e38).fillRect(8,26,5,2);
      g.fillStyle(accent).fillRoundedRect(5,28,15,9,2);
      g.fillStyle(0x26304e).fillCircle(13,32,4);
      g.fillStyle(0xacdbe2).fillCircle(14,31,1).fillRect(7,29,3,2);
    } else if(variant===3){
      // Terrarium with a tiny agate on a brass base.
      g.fillStyle(0x304256).fillRect(6,34,13,3);
      g.fillStyle(accent).fillTriangle(6,33,11,22,18,33);
      g.fillStyle(0xf5fbff,.55).fillTriangle(7,32,11,23,11,31);
      g.fillStyle(0xeaa34d).fillRect(8,34,9,1);
    } else if(variant===4){
      for(const [i,col] of [0x476581,accent,0xaf6256].entries()){
        g.fillStyle(col).fillRect(6+i%2*2,33-i*4,12,4);
        g.fillStyle(0xffedd3).fillRect(8+i%2*2,34-i*4,10,2);
      }
    } else {
      // Desk radio with a tuning dial and antenna.
      g.lineStyle(1,0xe4f6ee).lineBetween(15,28,18,22);
      g.fillStyle(accent).fillRoundedRect(5,27,15,9,2);
      g.fillStyle(0x273e50).fillCircle(10,31,3).fillRect(14,29,4,2);
      g.fillStyle(0xffedc4).fillRect(15,32,2,2);
    }
    g.restore();
    g.fillStyle(accent).fillRect(12,44,5,4).fillRect(85,37,4,3);
    g.fillStyle(0x594454).fillRect(18,44,6,4);
    g.fillStyle(0xfff6de).fillRect(19,45,4,1);
  }
  if (working && published && /design|arte|criativ|conteúdo|marketing|social/.test(role)) {
    g.fillStyle(0x16454b).fillRect(38,9,23,10);
    g.lineStyle(2,0x73ffbd).lineBetween(45,13,48,16).lineBetween(48,16,54,10);
  }
  if (notice) {
    // A sealed envelope for review, a stop bar for blocked work.
    const top = model === "laptop" ? 14 : 7;
    const ink = notice === "review" ? 0xffdd8a : 0xff877e;
    g.fillStyle(ink, 0.14).fillCircle(50, top + 5, 12);
    g.fillStyle(0x21263b).fillRoundedRect(40, top - 2, 20, 14, 3);
    if (notice === "review") {
      g.fillStyle(ink).fillRect(43, top + 1, 14, 9);
      g.lineStyle(1.5, 0x67452a).lineBetween(43, top + 1, 50, top + 6).lineBetween(50, top + 6, 57, top + 1);
    } else {
      g.fillStyle(ink).fillCircle(50, top + 5, 6);
      g.fillStyle(0x3a2333).fillRect(46, top + 4, 8, 2);
    }
  }
  const amount = Math.max(0, Math.min(seated, 1));
  const pull = amount * amount * (3 - 2 * amount);
  const cy = 42 + Math.round(pull * 14);
  g.translateCanvas(50, cy + 14).rotateCanvas(-0.52 * (1 - pull));
  seat(g, 0, -14, true);
  g.restore();
}
