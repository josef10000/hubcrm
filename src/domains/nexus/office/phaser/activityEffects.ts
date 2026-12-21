import { paintCommons } from "./commonsEffects";
import type Phaser from "phaser";
import type { OfficeProp } from "../officeModel";
import type { Point } from "../officeNavigation";
import type { OfficeLifePose } from "../useOfficeLife";

type Ink = Phaser.GameObjects.Graphics;
export interface Activity extends Point {
  moving?: boolean;
  stretch: number;
  time: number;
  elapsed: number;
  prop?: OfficeProp;
  plan?: OfficeLifePose;
  meeting: boolean;
  lift?: Point | null;
  dir: string;
  skin?: string;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => 1 - (1 - clamp(n)) ** 2;

// Work in the same 82 × 50 grid as drawOfficeFurniture. Only the current
// player paints the moving pieces so two visitors cannot duplicate the balls.
function playTable(g: Ink, a: Activity, p: OfficeProp, width: number, angle: number) {
  if (a.plan?.turn === false) return;
  const cx = p.x * 10 * a.stretch,
    cy = p.y * 6.4;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const left = (a.x - cx) * cos + (a.y - cy) * sin < 0;
  const sign = left ? 1 : -1;
  const scale = width / 82;
  const ms = a.time ? (a.plan?.turnTime ?? a.time % 8000) : 0;
  g.setDepth(Math.max(cy + 2, a.y + 12));
  g.save().translateCanvas(cx, cy).rotateCanvas(angle).scaleCanvas(scale, scale).translateCanvas(-41, -25);
  if (p.kind === "pool-table") {
    g.fillStyle(0x306c55).fillRect(9, 10, 48, 16);
    const shot = ease((ms - 2300) / 1700);
    const rebound = ease((ms - 2820) / 1900);
    const ball = (x: number, y: number, color: number) => {
      g.fillStyle(0x1d453d).fillCircle(x, y + 0.6, 2.2);
      g.fillStyle(color)
        .fillCircle(x, y, 2)
        .fillStyle(0xffffff, 0.7)
        .fillRect(x - 1, y - 1, 1, 1);
    };
    if(a.plan?.label==='Organizando as bolas'){
      for(let row=0;row<3;row++)for(let j=0;j<=row;j++){
        const align=ease(ms/1250);
        ball(40+sign*row*4+(1-align)*(j-1)*10,18+(j-row/2)*4, [0xf4736c,0xffb746,0x86acff][row]);
      }
      ball(40-sign*19,17,0xfff9df);
      g.restore();
      return;
    }
    const start = 40 - sign * 19;
    ball(start + sign * (33 * shot - 12 * rebound), 17 + 4 * shot + 2 * rebound, 0xfff9df);
    ball(40 + sign * (2 + 21 * rebound), 18 - 9 * rebound, 0xffb746);
    ball(40 + sign * (3 + 12 * rebound), 22 + 5 * rebound, 0xf4736c);
    ball(31, 25, 0x86acff);
    if (ms < 3250) {
      const aim = clamp((ms - 1850) / 370);
      const distance = 3 + 6 * (1 - aim) + 8 * clamp((ms - 2300) / 640);
      const tip = start - sign * distance;
      const grip = 41 + ((a.x - cx) * cos + (a.y - 17 - cy) * sin) / scale;
      const height = 25 + ((a.y - 17 - cy) * cos - (a.x - cx) * sin) / scale;
      g.lineStyle(2, 0x51303a).lineBetween(grip - sign * 6, height, tip, 17);
      g.lineStyle(1, 0xffdf9a).lineBetween(grip, height, tip, 17);
      g.fillStyle(0x9bdefa).fillRect(tip, 16, 1, 2);
    }
  } else {
    const hockey = p.kind === "air-hockey";
    const arc = Math.sin((ms * Math.PI) / 1200);
    if (hockey) g.fillStyle(0xcdeafa).fillRect(31, 25, 8, 7);
    else g.fillStyle(0x337560).fillRect(38, 25, 3, 3);
    g.fillStyle(hockey ? 0x1e1738 : 0xfff7dd).fillCircle(
      41 + arc * 18,
      22 + Math.sin(ms / 180) * 7,
      hockey ? 2.8 : 1.8,
    );
  }
  g.restore();
}

function steam(g: Ink, x: number, y: number, time: number) {
  for (let i = 0; i < 3; i++) {
    const rise = ((time + i * 510) % 1530) / 1530;
    const left = Math.round(x + Math.sin(rise * 7) * 2);
    g.fillStyle(0xfff4dc, 0.85 * (1 - rise)).fillRect(left, Math.round(y - 12 * rise), 2, 3);
  }
}

/** Paint only after arrival, reusing each actor's cleared graphics layer. */
export function paintActivity(g: Ink, a: Activity) {
  const { x, y, time, elapsed, prop: p, plan, dir } = a;
  const skin = a.skin ? Number.parseInt(a.skin.slice(1), 16) : 0xffd0aa;
  const hand = dir === "left" ? -1 : 1;
  const bob = Math.round(Math.sin(time / 240));
  if (a.lift) {
    const dx = a.lift.x * a.stretch + 28,
      dy = a.lift.y - 32;
    if (Math.hypot(dx - x, dy - (y - 18)) < 36) {
      g.setDepth(1701)
        .lineStyle(3, skin)
        .lineBetween(x + 7, y - 18, dx, dy);
      g.fillStyle(0xffc354, 0.42).fillCircle(dx, dy, 5);
    }
    return;
  }
  if (a.meeting) {
    // A pen travels along each line of a notepad, with occasional gestures.
    const phase = (elapsed + Math.round(x) * 31) % 9500;
    const dx = x + hand * 9,
      dy = y - 12;
    if (phase < 7200) {
      g.fillStyle(0x533e4c).fillRect(dx - 5, dy - 3, 11, 9);
      g.fillStyle(0xffecc9).fillRect(dx - 4, dy - 3, 9, 8);
      for (let i = 0; i < 3; i++) g.fillStyle(0x82665a).fillRect(dx - 3, dy - 1 + i * 2, 5, 1);
      const tip = dx - 3 + Math.floor((phase % 900) / 170);
      g.lineStyle(1.5, 0x284667).lineBetween(
        tip,
        dy - 1 + 2 * (Math.floor(phase / 900) % 3),
        tip + 4,
        dy - 6,
      );
    } else {
      g.lineStyle(3, skin).lineBetween(dx, y - 16, dx + hand * 6, y - 21 + bob);
    }
    return;
  }
  if (plan?.social) {
    const speaker = plan.label.startsWith("Conversando");
    const lift = speaker ? 4 + bob * 2 : 1;
    g.lineStyle(3, skin).lineBetween(x + hand * 7, y - 16, x + hand * (speaker ? 14 : 9), y - 15 - lift);
    if (!speaker && elapsed % 3100 < 780) g.fillStyle(0xffdc94).fillRect(x + hand * 12, y - 30 + bob, 2, 3);
    return;
  }
  if (plan?.label === 'Na recepção') {
    // Receipt emerges behind the counter and slides into the visitor's hand.
    const printed = ease((elapsed-1100)/1600);
    const take = ease((elapsed-3200)/1150);
    const left = x - 7 + Math.round(take*10);
    const top = y - 42 + Math.round(take*22);
    g.fillStyle(0x273349).fillRect(x-10,y-45,20,5);
    g.fillStyle(printed===1?0x76fbb7:0xffc24a).fillRect(x+6,y-44,2,2);
    if (printed > 0) {
      g.fillStyle(0xffedbd).fillRect(left,top,14,Math.ceil(printed*10));
      if(printed>.5)g.fillStyle(0x247879).fillRect(left+1,top+1,12,2);
      if(printed===1) {
        g.fillStyle(0x304557).fillRect(left+2,top+4,4,4).fillRect(left+7,top+6,5,1);
        if(elapsed>2980)g.lineStyle(3,skin).lineBetween(x+7,y-16,left+13,top+8);
      }
    }
    return;
  }
  if(plan?.label==='Validando crachá'){
    const lift=ease(elapsed/800)*5;
    g.fillStyle(0xffe6b6).fillRect(x+hand*11-4,y-19-lift,9,7);
    g.fillStyle(0x097d7d).fillRect(x+hand*11-4,y-18-lift,9,2);
    if(elapsed>800)g.fillStyle(0x66ffb3).fillCircle(x+hand*16,y-25,2);
    return;
  }
  if (plan?.label === "Assistindo") {
    const bite=Math.max(0,Math.sin(elapsed*Math.PI/2200));
    const dx=x+hand*(10-6*bite),dy=y-16-9*bite;
    g.fillStyle(0xffd491,0.08).fillEllipse(x,y-18,33,34);
    g.lineStyle(3,skin).lineBetween(x+hand*8,y-14,dx,dy);
    if(bite<.9)g.fillStyle(0xffeead).fillCircle(dx,dy-1,2);
    return;
  }
  if (plan?.label === "Lendo" || plan?.label === "Folheando revistas") {
    const turn=clamp((elapsed%3800-2900)/900)*Math.PI;
    const edge=x+Math.round(8*Math.cos(turn));
    const top=y-20-Math.round(6*Math.sin(turn));
    const magazine = plan.label === 'Folheando revistas';
    g.fillStyle(magazine ? 0x9b4160 : 0x375588).fillRect(x-9,y-20,18,10);
    g.fillStyle(0xffefd3).fillRect(x-8,y-20,16,8);
    for(const side of [-1,1])for(let i=0;i<3;i++)
      g.fillStyle(0x997d72).fillRect(x+side*4-2,y-19+i*2,5,1);
    if(magazine){
      g.fillStyle(Math.floor(elapsed/3800)%2 ? 0x448689 : 0xc76f58).fillRect(x-7,y-19,6,5);
      g.fillStyle(0xffdc8f).fillRect(x-6,y-18,2,2);
    } else g.fillStyle(0xb63a37).fillRect(x+5,y-13,2,5);
    g.fillStyle(0xfffbed).fillTriangle(x,y-20,edge,top,x,y-12)
      .fillTriangle(edge,top,edge,top+8,x,y-12);
    g.lineStyle(1,0xb39575).lineBetween(x,y-20,x,y-12);
    return;
  }
  if (!p || p.hidden || p.size <= 0) return;
  if (paintCommons(g, a, p, skin)) return;
  const cx = p.x * 10 * a.stretch,
    cy = p.y * 6.4;
  const width = p.size * 0.75 * Math.min(1.18, Math.sqrt(a.stretch));
  const angle = ((p.rotation ?? 0) * Math.PI) / 180;
  const label=plan?.label;
  if(label==="No lavatório"){
    g.lineStyle(2,0x98e4ff).lineBetween(cx,cy-8,cx,cy+5);
    for(const side of [-1,1]){
      g.lineStyle(3,skin).lineBetween(x+side*6,y-18,cx+side*3+bob,cy+6);
      for(let i=0;i<3;i++)g.fillStyle(0xe3fbff,.85).fillCircle(cx+side*(i+1)*2,cy+5-(elapsed/160+i*3)%7,1.5);
    }
    return;
  }
  if(label==="Regando"||label==="Cuidando das flores"){
    if(label==="Regando"){
      const soil=cy+9;
      if(elapsed<4000){
        const cut=Math.abs(Math.sin(elapsed/270));
        for(const s of [-1,1]){
          g.lineStyle(2,0xe3edf2).lineBetween(cx+9,cy+s*5,cx-4,cy-s*6*cut);
          g.fillStyle(0xeb7559).fillCircle(cx+9,cy+s*5,3);
        }
        g.fillStyle(0x83c963).fillEllipse(cx-5+3*bob,cy+(elapsed%850)/42,6,3);
        return;
      }
      g.fillStyle(0x815133).fillEllipse(cx,soil,19,6);
      if(elapsed<8000){
        const drop=(elapsed%1000)/1000;
        g.lineStyle(3,skin).lineBetween(x+7,y-14,cx+7,soil-11+bob);
        g.fillStyle(0xffd382).fillEllipse(cx+7*(1-drop),soil-11+11*drop,4,3);
        return;
      }
      const growth=clamp((elapsed-9000)/5700);
      const top=soil-growth*21;
      g.lineStyle(2,0x57a149).lineBetween(cx,soil,cx,top);
      for(const s of [-1,1])g.fillStyle(0x98e57a).fillEllipse(cx+s*5*growth,top+5*growth,10*growth,5*growth);
      if(growth>.78){
        g.fillStyle(0xff939c).fillCircle(cx,top,5);
        g.fillStyle(0xffdd68).fillCircle(cx,top,2);
      }
      if(elapsed>13500)return;
    }
    const dx=x+hand*10,dy=y-17+bob;
    g.fillStyle(0x429992).fillRect(dx-5,dy-4,10,9);
    g.lineStyle(3,0x8cd6c6).lineBetween(dx,dy,dx-hand*9,dy-6);
    for(let i=0;i<4;i++){
      const t=(elapsed/720+i/4)%1;
      g.fillStyle(0xb3ecff).fillRect(dx+(cx-dx)*t-hand*9*(1-t),dy-6+(cy+12-dy)*t-4*Math.sin(t*Math.PI),2,2);
    }
    return;
  }
  if(label==="Desenhando"||label==="Consultando rotas"){
    const pen=cx+Math.sin(time/300)*5;
    g.fillStyle(0xffedc4).fillRect(cx-9,cy-5,18,12);
    g.lineStyle(1.5,0x358b86).lineBetween(cx-7,cy+4,pen,cy+bob);
    g.lineStyle(2,0x563541).lineBetween(pen,cy+bob,pen+4,cy-6+bob);
    g.fillStyle(skin).fillCircle(pen+3,cy-3+bob,2);
    return;
  }
  if(label==="Mixando áudio"||label==="Editando áudio"){
    for(let i=0;i<7;i++){
      const h=2+Math.round(4+4*Math.sin(time/160+i));
      g.fillStyle(i===5?0xff916d:0x67ebcf).fillRect(cx-10+i*3,cy-4-h,2,h);
    }
    const dx=cx+Math.round(Math.sin(time/670)*8);
    g.lineStyle(3,skin).lineBetween(x+hand*6,y-18,dx,cy+8+bob);
    g.fillStyle(0xffebb6).fillRect(dx-2,cy+5+bob,4,2);
    return;
  }
  if(label==="Escolhendo livro"||label==="Devolvendo livro"){
    const t=label==="Devolvendo livro"?1-ease((elapsed-1500)/900):ease((elapsed-800)/900);
    if(t<1)g.fillStyle(0xc25944).fillRect(cx+(x+8-cx)*t,cy+(y-17-cy)*t-5,5,10);
    return;
  }
  if (plan?.label === "Gravando") {
    g.lineStyle(2,0x27384b).lineBetween(cx,cy,x+hand*10,y-21);
    g.fillStyle(0x202633).fillRoundedRect(x+hand*10-3,y-25,6,9,3);
    g.fillStyle(0xa5bbc4).fillRect(x+hand*10-2,y-24,4,2);
    g.fillStyle(0x452632).fillRoundedRect(cx - 14, cy - 41, 28, 10, 3);
    g.fillStyle(0xfe665b, 0.76 + 0.21 * Math.cos(time / 330)).fillCircle(cx - 9, cy - 36, 2.5);
    for (let i = 0; i < 5; i++) {
      const amp = 1 + Math.round(2 * Math.abs(Math.cos(i + time / 182)));
      g.fillStyle(0xffd2af).fillRect(cx - 4 + i * 3, cy - 36 - amp, 2, amp * 2);
    }
    return;
  }
  if (plan?.label === "No jardim" || plan?.label === "No terraço") {
    const phase = (time % 7600) / 7600;
    const wing = 2 + Math.round(Math.sin(time / 87) * 1.8);
    const bx = x + 23 * Math.cos(phase * 6.28),
      by = y - 47 + 5 * Math.sin(phase * 12.56);
    for (const s of [-1, 1]) g.fillStyle(0xffbd65).fillEllipse(bx + (s * wing) / 2, by, wing, 6);
    g.fillStyle(0x402738).fillRect(bx, by - 2, 1, 5);
    return;
  }
  switch (p.kind) {
    case "fridge": {
      g.save()
        .translateCanvas(cx, cy)
        .rotateCanvas(angle)
        .scaleCanvas(width / 82, width / 82);
      if (p.id.startsWith("life-spa-")) {
        for (let i = 0; i < 9; i++) {
          const drop = (time / 30 + i * 15) % 10;
          g.fillStyle(0xd5ffff, 0.88).fillRect(-10 + i * 2, -28 + Math.floor(drop), 1, 2);
        }
        g.fillStyle(0xff9571).fillRect(21, -20, 7, 4);
        steam(g, 12, -37, time);
        // Frosted sliding panel and a towel on the outside rail.
        const slide=Math.round(ease(elapsed/760)*23);
        g.fillStyle(0xb3e0ea,.58).fillRect(12-slide,-31,23,40);
        g.fillStyle(0xf0fcff,.7).fillRect(12-slide,-30,2,38);
        g.fillStyle(0x78b2ce).fillRect(-25,-7,9,18);
        g.fillStyle(0xc9eaf6).fillRect(-25,7,9,2);
      } else if (elapsed < 3300) {
        const opening = Math.min(1, elapsed / 550, (3300 - elapsed) / 550);
        g.fillStyle(0x39556d).fillRect(0, -22, Math.round(25 * opening), 35);
        if (opening > 0.85) {
          for (let i = 0; i < 3; i++) {
            g.fillStyle(0x8dcbd9).fillRect(1, -15 + i * 11, 23, 2);
            g.fillStyle(i === 1 ? 0xe68d5d : 0xe1faff).fillRect(4, -20 + i * 11, 7, 5);
            g.fillStyle(0x79b3af).fillRect(15, -21 + i * 11, 5, 6);
          }
        }
        g.fillStyle(0xb4cece).fillRect(Math.round(25 * opening), -22, Math.round(27 - 23 * opening), 36);
      }
      g.restore();
      break;
    }
    case "pool-table":
    case "air-hockey":
    case "foosball":
      playTable(g, a, p, width, angle);
      break;
    case "arcade": {
      const lever = Math.round(Math.sin(time / 175) * 3);
      g.setDepth(Math.max(cy + 2, y + 12))
        .save()
        .translateCanvas(cx, cy)
        .rotateCanvas(angle)
        .scaleCanvas(width / 64, width / 64);
      for(let i=0;i<4;i++)g.fillStyle(i===Math.floor(time/410)%4?0xffdf75:0x64c2ba).fillRect(-15+i*8,-4,5,2);
      g.fillStyle(0x524061).fillRect(-17, 4, 8, 8);
      g.lineStyle(2, 0xc1daed).lineBetween(-13, 12, -13 + lever, 5);
      g.fillStyle(0xff5876).fillCircle(-13 + lever, 5, 3);
      g.fillStyle(0xffefb0).fillRect(3 + (Math.floor(time / 170) % 3) * 7, 10, 5, 3);
      g.restore();
      break;
    }
    case "sofa":
    case "pouf":
      if(label==="Lendo")return;
      if (elapsed % 18000 < 10800) {
        const top = y - 21 + bob;
        g.fillStyle(0x191f35).fillRoundedRect(x + 3, top, 8, 12, 2);
        g.fillStyle(0x93e8f8).fillRect(x + 4, top + 1, 6, 9);
        g.fillStyle(0x31547b).fillRect(x + 5, top + 2 + (Math.floor(time / 420) % 5), 4, 2);
      }
      break;
    case "kitchen-counter":
    case "coffee-table":
      if (elapsed < 4500) {
        const side = (x-cx)*Math.cos(angle)+(y-cy)*Math.sin(angle)<0?-1:1;
        const u = p.kind === "kitchen-counter" ? width * 0.12 : side*width*.36;
        const v = p.kind === "kitchen-counter" ? -width * 0.13 : -5;
        const handoff=ease((elapsed-3500)/1000);
        const dx = (cx + u * Math.cos(angle) - v * Math.sin(angle))*(1-handoff)+(x+hand*8)*handoff;
        const dy = (cy + u * Math.sin(angle) + v * Math.cos(angle))*(1-handoff)+(y-18)*handoff;
        g.setDepth(Math.max(cy + 2, y + 12))
          .fillStyle(0xffefdb)
          .fillRect(dx - 3, dy - 2, 7, 6);
        if (elapsed < 2700) g.fillStyle(0x804c33).fillRect(dx - 1, dy - 6, 2, 5);
        else steam(g, dx, dy - 2, time);
      } else if ((elapsed - 4500) % 12500 < 3000) steam(g, x + hand*6, y - 22, time);
      else {
        g.fillStyle(0xfff1d6).fillRect(x+hand*8-3,y-17,6,6);
        g.fillStyle(0x854731).fillRect(x+hand*8-2,y-17,4,2);
      }
      break;
    case "workstation": {
      const drag = (elapsed % 7200) - 5100;
      if (drag > 0) {
        const mx = x + 12 + Math.round(Math.sin(drag / 350) * 2);
        g.fillStyle(0x374153).fillRoundedRect(mx, y - 20, 5, 7, 2);
        g.fillStyle(0xd7e4dc).fillRect(mx + 1, y - 19, 3, 3);
      }
      break;
    }
  }
}
