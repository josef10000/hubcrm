import type Phaser from "phaser";
import type { OfficeProp } from "../officeModel";
import type { Activity } from "./activityEffects";

type Ink = Phaser.GameObjects.Graphics;
function tray(g: Ink, x: number, y: number, bites=0) {
  g.fillStyle(0x402b37).fillRect(x - 11, y - 4, 22, 10);
  g.fillStyle(0xf5bc69).fillRect(x - 10, y - 3, 20, 7);
  g.fillStyle(0xfff4cd).fillEllipse(x - 3, y, 12, 6);
  if(bites<5)g.fillStyle(0x718c40).fillRect(x - 7, y - 1, 5-bites, 2);
  if(bites<4)g.fillStyle(0xc96532).fillRect(x - 3, y - 2, 4-bites, 3);
  g.fillStyle(0xe15d48).fillRect(x + 5, y - 5, 4, 7);
  g.fillStyle(0xfff3ca)
    .fillRect(x + 4, y - 6, 6, 2)
    .fillRect(x + 7, y - 8, 1, 2);
}

export function paintCommons(g: Ink, a: Activity, p: OfficeProp, skin: number) {
  const x = Math.round(a.x),
    y = Math.round(a.y);
  const t = a.time ? a.elapsed : 0;
  const scale = Math.min(1.18, Math.sqrt(a.stretch));
  const strength = p.kind === "weights" || p.kind === "press" || p.kind === "pulley";
  const phase = strength ? -Math.cos(Math.max(0,t-2500)*Math.PI/1000) : Math.sin(t / 380);
  // A little perspiration appears only after sustained exercise.
  if (t>6500 && (strength || ['bike','rower','elliptical','treadmill','punching-bag'].includes(p.kind))) {
    const u=(t%3400)/900;
    if (u<1)g.fillStyle(0xa7e9ff,1-u).fillRect(x-9-Math.round(u*3),y-28+Math.round(u*9),2,3);
  }
  if (strength && t < 2500) {
    const dx=x+11,dy=y-20;
    g.fillStyle(0x29293b).fillRect(dx-1,dy-7,12,15);
    for(let i=0;i<3;i++)g.fillStyle(0x94a7af).fillRect(dx,dy-6+i*5,10,3);
    const pin=dy-5+Math.min(2,Math.floor(t/800))*5;
    const reach=Math.min(1,(t%800)/390);
    const handle=dx-4+Math.round(reach*5);
    g.lineStyle(3,skin).lineBetween(x+5,y-14,handle,pin);
    g.fillStyle(0xffb64a).fillRect(handle-1,pin-1,7,3);
    return true;
  }
  if (a.plan?.label === "Devolvendo a bandeja") {
    const slide=Math.min(1,t/1600);
    tray(g,x+(p.x*10*a.stretch-x)*slide*.4,y-14-20*slide,5);
    return true;
  }
  const turn = a.dir.endsWith("left") ? -1 : 1;
  switch (p.kind) {
    case "treadmill": {
      const angle = ((p.rotation ?? 0) * Math.PI) / 180;
      g.save()
        .translateCanvas(p.x * 10 * a.stretch, p.y * 6.4)
        .rotateCanvas(angle)
        .scaleCanvas(scale, 1);
      for(let i=0;i<5;i++)g.fillStyle(0xffbe70).fillRect(-7+i*3,-39,2,1+Math.floor(2+2*Math.sin(t/290+i)));
      g.fillStyle(0x82f7c6).fillRect(-7, -34, 2 + (Math.floor(t / 310) % 11), 2);
      for (let i = 0; i < 2; i++)
        g.fillStyle(0xa8bdc9, 0.7).fillRect(-13 + i * 24, 6 + (Math.floor(t / 33) % 28), 2, 5);
      g.restore();
      return true;
    }
    case "weights": {
      for (const sign of [-1, 1]) {
        const dy = y - 17 + Math.round(sign * phase * 6);
        const dx = x + sign * 10;
        g.lineStyle(3, skin).lineBetween(x + sign * 7, y - 16, dx, dy);
        g.fillStyle(0xadc0c9).fillRect(dx - 4, dy - 1, 9, 3);
        for (const edge of [-1, 1]) {
          const xx = dx + edge * 4;
          g.fillStyle(0x252637).fillRect(xx - 1, dy - 3, 3, 7);
          g.fillStyle(0x81bcca).fillRect(xx, dy - 2, 1, 4);
        }
      }
      return true;
    }
    case "punching-bag": {
      const reach = Math.max(0, Math.sin(t / 165)) ** 4;
      const dx = x + turn * Math.round(9 + 10 * reach);
      g.lineStyle(4, skin).lineBetween(x + turn * 4, y - 15, dx, y - 19);
      g.fillStyle(0x9b364a)
        .fillCircle(dx, y - 19, 4)
        .fillCircle(x - turn * 4, y - 16, 4);
      g.fillStyle(0xff9654).fillRect(dx - 1, y - 21, 3, 2);
      if (reach > 0.85)
        g.fillStyle(0xffeb9a)
          .fillRect(dx + turn * 5, y - 24, 2, 3)
          .fillRect(dx + turn * 6, y - 16, 3, 2);
      return true;
    }
    case "bike":
    case "elliptical": {
      for (const side of [-1, 1]) {
        const lift = side * Math.round(Math.sin(t / 215) * 5);
        const pedal = x + side * 8;
        if (p.kind === "elliptical") {
          const arm = x + side * Math.round(20 * scale);
          g.fillStyle(0x242938).fillRect(arm - 3, y - 34 - lift, 6, 34);
          g.fillStyle(0x72e6ce).fillRect(arm - 2, y - 34 - lift, 4, 11);
        }
        g.fillStyle(0x252738).fillRect(pedal - 5, y + lift, 10, 3);
        g.lineStyle(4, 0x373447).lineBetween(x + side * 4, y - 10, pedal, y - 2 + lift);
        g.fillStyle(0xbedbe9).fillRect(pedal - 3, y - 3 + lift, 7, 3);
        if (p.kind === "elliptical")
          g.lineStyle(3, skin).lineBetween(x + side * 5, y - 18, x + side * 15, y - 22 - lift);
      }
      return true;
    }
    case "rower":
    case "pulley":
    case "press": {
      const dy = y - (p.kind === "rower" ? 15 : 27) + Math.round(phase * 7);
      const width = p.kind === "press" ? 32 : 19;
      if (p.kind === "pulley") {
        // Anchor both stacks to the machine, even when another visitor
        // forces the athlete to stand slightly off the seat centre.
        const height = Math.round(5 + 5 * phase);
        g.save().translateCanvas(p.x*10*a.stretch,p.y*6.4)
          .rotateCanvas(((p.rotation??0)*Math.PI)/180).scaleCanvas(scale,1);
        for (const sign of [-1, 1]) {
          const tower = sign * 30;
          g.fillStyle(0x202333).fillRect(tower - 10, -12, 20, 13 + height);
          for (let plate = 0; plate < 3; plate++) {
            const top = -12 - height + plate * 5;
            g.fillStyle(0x838da6).fillRect(tower - 10, top, 20, 4);
            g.fillStyle(0xffbf48).fillRect(tower - 2, top + 1, 4, 2);
          }
        }
        g.restore();
      }
      for (const side of [-1, 1]) {
        g.lineStyle(3, skin).lineBetween(x + side * 6, y - 15, x + side * 12, dy);
        if (p.kind === "press") g.fillStyle(0xbf3d4c).fillRect(x + side * 26 - 3, dy - 8, 6, 16);
      }
      if (p.kind !== "press") g.lineStyle(2, 0x393547).lineBetween(x, y - 48, x, dy);
      g.fillStyle(0x353549).fillRect(x - width, dy - 2, width * 2, 5);
      g.fillStyle(0xbfcedc).fillRect(x - width, dy - 1, width * 2, 2);
      return true;
    }
    case "juice":
    case "bakery":
    case "kitchen":
    case "shop": {
      if (t < 2600) {
        const dx = x + Math.round(10 * phase);
        g.fillStyle(0xffda63).fillRect(dx - 4, y - 29, 8, 5);
        g.fillStyle(0xdc614a).fillRect(dx - 2, y - 28, 4, 2);
      } else if (t < 4200) {
        const dx = x + 9;
        g.fillStyle(0x21758d).fillRect(dx, y - 24, 10, 7);
        g.fillStyle(0xc9f7ff).fillRect(dx + 1, y - 22, 8, 1);
        if (t > 3350)
          g.lineStyle(2, 0x9bffbc)
            .lineBetween(dx + 1, y - 30, dx + 4, y - 27)
            .lineBetween(dx + 4, y - 27, dx + 10, y - 34);
      } else tray(g, x, y - 15);
      return true;
    }
    case "dining-table": {
      if (a.moving) {
        tray(g, x + turn * 5, y - 13 + Math.round(Math.sin(a.time / 140)));
      } else {
        const angle = ((p.rotation ?? 0) * Math.PI) / 180;
        const center = p.x * 10 * a.stretch;
        const side = (a.plan?.x ?? 0) * 10 - p.x * 10;
        const bottom = (a.plan?.y ?? 0) * 6.4 - p.y * 6.4;
        const sign = side * Math.cos(angle) + bottom * Math.sin(angle) < 0 ? -1 : 1;
        const px = center + sign * 27 * scale * Math.cos(angle) + 10 * Math.sin(angle);
        const py = p.y * 6.4 + sign * 27 * scale * Math.sin(angle) - 10 * Math.cos(angle);
        const bites=Math.floor(t/3200);
        tray(g, Math.round(px), Math.round(py), bites);
        if (t<9300)for(let j=0;j<3;j++){
          const u=((t+j*430)%1290)/1290;
          g.fillStyle(0xfffaf0,.6*(1-u)*(1-t/9300))
            .fillRect(Math.round(px-7+j*3+Math.sin(u*7)),Math.round(py-4-u*12),2,3);
        }
        const bite = bites>=5?0:Math.max(0, Math.sin(t / 510));
        const top = y - 15 - Math.round(bite * 8);
        g.lineStyle(3, skin).lineBetween(x + 7, y - 12, x + 9, top);
        g.lineStyle(1.5, 0xe0eeee).lineBetween(x + 9, top, x + 5, top - 3);
        if (bite > 0.25) g.fillStyle(0xe48036).fillRect(x + 3, top - 4, 3, 2);
      }
      return true;
    }
    default:
      return false;
  }
}
