import type { CityProduct60 } from '../cityTypes60';
import type { commerceSignals } from './signals';

type Pen = CanvasRenderingContext2D;
type Pulse = ReturnType<ReturnType<typeof commerceSignals>>;
const shopLots = [38, 43, 66]; // Two markets and the mall in layout.ts
const colors = ['#f27952', '#40d6b2', '#f6bb47', '#b1adff'];

function person(c: Pen, x: number, y: number, i: number, t: number) {
  c.fillStyle = '#15273e';
  c.fillRect(x, y - 2, 2, 3);
  c.fillRect(x + 2, y - 2, 2, 2 + Math.round(Math.sin(t * 7 + i)));
  c.fillStyle = colors[i % colors.length];
  c.fillRect(x, y - 6, 4, 5);
  c.fillStyle = i % 2 ? '#a96646' : '#ffca97';
  c.fillRect(x, y - 9, 4, 3);
  c.fillStyle = '#4d3430';
  c.fillRect(x, y - 10, 4, 2);
}

function storefront(c: Pen, p: CityProduct60, t: number, opening: boolean) {
  c.save();
  c.translate(-43, 12);
  c.transform(1, .51, 0, 1, 0, 0);
  const accent = opening ? '#ffdf64' : p.campaign ? '#ff798d' : p.brandColor || '#4de6cc';
  const stage=p.stage38??0
  if(stage>=3){
    c.fillStyle='#203d50';c.fillRect(1,-38,37,14)
    c.fillStyle='#426477';c.fillRect(0,-39,39,2)
    for(let i=0;i<4;i++){
      c.fillStyle=Math.floor(t/6+i)%4===0?'#517592':'#ffe7af'
      c.fillRect(4+i*8,-35,6,8)
      c.fillStyle='#344657';c.fillRect(4+i*8,-32,6,1)
    }
    if(stage>=4){
      c.fillStyle='#b57c4a';c.fillRect(2,-42,33,3)
      for(let i=0;i<7;i++){
        c.fillStyle=i%2?'#42996d':'#86c168';c.fillRect(3+i*4,-45-i%3,5,4+i%3)
      }
      c.fillStyle='#f4d9ae';c.fillRect(31,-55,1,14)
      c.fillStyle=accent;c.fillRect(32,-55,6+Math.round(Math.sin(t*3)) ,4)
    }
  }
  c.fillStyle = '#112e43';
  c.fillRect(0, -24, 39, 26);
  c.fillStyle = accent;
  c.fillRect(1, -23, 37, 1);
  c.fillStyle = '#fff8d9';
  c.font = 'bold 7px sans-serif';
  c.textAlign = 'center';
  const sign=p.brand&&Math.floor(t/8)%2===0?p.brand:p.name;
  c.fillText(sign.length > 12 ? sign.slice(0, 11) + '…' : sign, 19, -15, 35);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? accent : '#ffedd5';
    c.fillRect(i * 5, -13, 5, 4);
  }
  c.fillStyle = '#ffda8d';
  c.fillRect(3, -8, 12, 7);
  c.fillRect(24, -8, 12, 7);
  c.fillStyle = '#52a0b0';
  c.fillRect(17, -8, 5, 10);
  if(stage>=1)for(const x of [2,29]){
   c.fillStyle='#b56842';c.fillRect(x,0,8,3)
   c.fillStyle='#61b377';c.fillRect(x-1,-2,9,3)
   c.fillStyle='#ffe5a1';c.fillRect(x+2,-3,2,2)
  }
  if(stage>=2){
   for(let i=0;i<8;i++){
    c.fillStyle=Math.floor(t*2+i)%5===0?'#fff':'#ffc358'
    c.fillRect(1+i*5,-10,2,2)
   }
  }
  c.restore();
  const visitors = Math.min(6, Math.ceil(Math.log10(1 + (p.visits ?? 0)) * 2));
  for (let i = 0; i < visitors; i++) {
    const x = -46 + i * 6 + Math.round(Math.sin(t + i) * 2);
    person(c, x, Math.round(22 + (x + 46) * .51) + i % 2 * 3, i, t);
  }
}

export function commerceLot(c: Pen, seed: number, pulse: Pulse, t: number, failed: boolean) {
  const slot = shopLots.indexOf(seed);
  if (slot >= 0 && pulse.shops.length) {
    const focus=pulse.shops.findIndex(p=>p.id===pulse.featured);
    const page = focus>=0 ? Math.floor(focus/shopLots.length) : pulse.launch ? 0 : Math.floor(t / 15) % Math.ceil(pulse.shops.length / shopLots.length);
    const product = pulse.shops[page * shopLots.length + slot];
    if (product) storefront(c, product, t, product.id===pulse.featured || (focus<0&&pulse.launch && slot === 0));
  }
  if (seed === 70) {
    if (pulse.lowStock) {
      c.save();
      c.translate(6, 29);
      c.transform(1, -.51, 0, 1, 0, 0);
      c.fillStyle = '#26374c';
      c.fillRect(0, -21, 28, 22);
      c.fillStyle = '#efbb71';
      for (const y of [-20, -13, -6, 0]) c.fillRect(0, y, 28, 1);
      c.fillRect(2, -11, 6, 5);
      c.fillStyle = '#ff7652';
      c.fillRect(19, -17, 3, 9);
      c.fillRect(19, -6, 3, 3);
      c.restore();
    }
    if (pulse.dispatch > 0) {
      const x = -14 - Math.round((t * 8) % 27);
      const y = Math.round(37 + x * .51);
      c.fillStyle = '#89502d';
      c.fillRect(x, y - 9, 12, 10);
      c.fillStyle = '#edaa62';
      c.fillRect(x, y - 9, 10, 8);
      c.fillStyle = '#fff0bd';
      c.fillRect(x + 4, y - 9, 3, 5);
    }
  }
  if (seed === 22 && failed) {
    person(c, 18, 24, 2, t);
    c.fillStyle = '#ffc641';
    c.fillRect(17, 13, 7, 3);
    c.fillStyle = '#c9ecff';
    c.fillRect(23, 15 + Math.round(Math.sin(t * 4)), 2, 6);
    c.fillStyle = '#f85f49';
    c.fillRect(9, 19, 8, 5);
    c.fillRect(19, 2, 2, 6);
    c.fillRect(19, 9, 2, 2);
  }
}

export function stations(c: Pen, count: number, arriving: boolean, goal: boolean, t: number) {
  c.save();
  c.translate(-40, 6);
  c.transform(1, .51, 0, 1, 0, 0);
  for (let i = 0; i < Math.min(count, 6); i++) {
    const x = i * 6;
    c.fillStyle = '#1c3045';
    c.fillRect(x, -9, 6, 9);
    c.fillStyle = arriving && i === Math.min(count, 6) - 1 ? '#ffbc41' : '#65e4da';
    c.fillRect(x + 1, -8, 4, 4);
    c.fillRect(x, -2, 6, 1);
  }
  c.restore();
  if (goal) {
    c.save();
    c.shadowColor = '#ffd84d';
    c.shadowBlur = 6;
    for (let i = 0; i < 17; i++) {
      c.fillStyle = (i + Math.floor(t * 3)) % 3 ? '#fff9be' : '#ffb538';
      c.fillRect(i * 5 - 41, 31 - Math.abs(i - 8) * 2.55, 3, 3);
    }
    c.restore();
  }
}
