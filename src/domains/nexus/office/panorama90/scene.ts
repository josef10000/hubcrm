import {galleryVersion} from '../mediaGallery';
import {streetMedia} from './marquee';
import { landmarkArt,lunchQueue } from './landmarks';
import type {Landmark} from '../cityChronicle';
import {currentCue,cityCue} from '../world12/media16';
import { neighborhood, schedule, fireworks } from './neighborhood15';
import { siteStage, bird, pennant, windowActivity, shopTrip, shopVisitor, type Pane } from './dayLife';
import { commerceLot, stations } from './commerce';
import { commerceSignals } from './signals';
import { transit } from './transit';
import { shore, river } from './geography';
import { lots, parks, expansion, localLight } from './layout';
import { building } from './buildings';
import { tower, towerLive } from './tower';
import { park, parkLive } from './parks';
import { movement } from './movement';
import { lane, cycle } from './streetClock';
import { flyby, grove, railway } from './ambience';
import { paintSky, sunlight, weatherDynamics, type Conditions } from '../phaser/sky';
import type { CityVisual60, CityData60 } from '../cityTypes60';

type Pen = CanvasRenderingContext2D;
const facadeScale = [0.79, 0.88, 0.94, 0.84];
export type Scene = {
  watchOnly?: boolean;
  replay?: boolean;
  landmarks?: Landmark[];
  season?: string;
  celebration?: string;
  weather?: Conditions;
  visual: CityVisual60;
  working: number;
  sales: number;
  agents: number;
  commerce?: CityData60;
  niches: number;
  products: number;
};
function layer() {
  const el = document.createElement('canvas');
  el.width = 1920;
  el.height = 1080;
  const c = el.getContext('2d')!;
  c.translate(960, 558);
  return c;
}
function diamond(c: Pen, x: number, y: number, w: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x - w, y);
  c.lineTo(x, y - 0.51 * w);
  c.lineTo(x + w, y);
  c.lineTo(x, y + 0.51 * w);
  c.fill();
}
function ocean(c: Pen, night: number, hour: number) {
  const dark = night > 0.52;
  const water = c.createLinearGradient(0, -540, 0, 540);
  water.addColorStop(0, dark ? '#071a39' : '#31668a');
  water.addColorStop(0.5, dark ? '#103555' : '#339cae');
  water.addColorStop(1, dark ? '#0b213d' : '#1b7797');
  c.fillStyle = water;
  c.clearRect(-960, -558, 1920, 78);
  c.fillRect(-960, -480, 1920, 1002);
  for (let k = 0; k < 4100; k++) {
    c.fillStyle = k % 3 ? '#d3fbff16' : '#00375420';
    c.fillRect(((k * 347) % 1920) - 960, ((k * k * 13) % 1001) - 480, 2 + (k % 21), 1 + (k % 2));
  }
  for (const side of [-1, 1]) {
    // Rocky islands, a lighthouse and a small timber pier.
    c.save();
    c.translate(side * 785, side === 1 ? -399 : -347);
    if (side === -1) {
      for (let i = 0; i < 5; i++) {
        c.fillStyle = dark ? '#162c44' : '#497781';
        c.beginPath();
        c.moveTo(-180 + i * 58, 32);
        c.lineTo(-95 + i * 58, -65 - (i % 3) * 27);
        c.lineTo(15 + i * 58, 42);
        c.fill();
        const x = -95 + i * 58,
          y = -65 - (i % 3) * 27;
        c.fillStyle = dark ? '#213b54' : '#6a9594';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - 85, 32);
        c.lineTo(x - 18, 23);
        c.fill();
        c.fillStyle = dark ? '#6d8fa7' : '#bdd6cd';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - 19, y + 25);
        c.lineTo(x - 4, y + 17);
        c.lineTo(x + 3, y + 23);
        c.lineTo(x + 11, y + 14);
        c.lineTo(x + 21, y + 22);
        c.fill();
        for (let k = 0; k < 7; k++)
          diamond(c, x - 48 + k * 17, 30 + 6 * Math.sin(k + i), 18, dark ? '#223c4c' : '#395f54');
      }
    }
    for (let k = 0; k < 9; k++) {
      const x = 45 * Math.sin(k * 4),
        y = 16 * Math.cos(k * 4);
      diamond(c, x, y + 5, 57, '#193952');
      diamond(c, x, y, 56, dark ? '#3c5661' : '#c69c66');
    }
    diamond(c, 0, -2, 82, dark ? '#244358' : '#7fb768');
    for (let i = 0; i < 24; i++) {
      const u = Math.round(Math.sin(i * 31) * 48),
        v = Math.round(Math.cos(i * 5) * 13);
      if (Math.abs(u) < 17) continue;
      c.fillStyle = dark ? '#11293a' : '#25514d';
      c.fillRect(u, v - 11, 6, 14);
      diamond(c, u + 3, v - 10, 10, dark ? '#194951' : '#278356');
      diamond(c, u + 3, v - 15, 7, dark ? '#406251' : '#8dc964');
    }
    if (side === 1) {
      for (let k = 0; k < 64; k++) {
        const w = 13 - Math.floor(k / 12);
        c.fillStyle = k % 26 < 12 ? '#ce4637' : '#f6eadd';
        c.fillRect(-w, -k, w * 2, 1);
        c.fillStyle = '#10234161';
        c.fillRect(2, -k, w - 2, 1);
      }
      c.fillStyle = '#163446';
      c.fillRect(-12, -66, 24, 4);
      c.fillRect(-7, -78, 14, 13);
      c.fillStyle = '#ffe086';
      c.fillRect(-5, -76, 10, 9);
      diamond(c, 0, -79, 12, '#ee7247');
      if (dark) {
        const glow = c.createRadialGradient(0, -71, 1, 0, -71, 40);
        glow.addColorStop(0, '#ffe18adc');
        glow.addColorStop(1, '#febe3000');
        c.fillStyle = glow;
        c.fillRect(-40, -111, 80, 80);
      }
    }
    c.restore();
    // Railway viaduct across the bay, spanning the waterfront.
    c.save();
    c.translate(side * 450, 306);
    c.transform(side, -0.51, 0, 1, 0, 0);
    for (let x = 12; x < 560; x += 46) {
      c.fillStyle = '#1730438c';
      c.fillRect(x, 2, 11, 22);
      c.fillStyle = '#96a0ae';
      c.fillRect(x, 0, 7, 20);
    }
    c.fillStyle = '#233549';
    c.fillRect(0, -9, 550, 19);
    c.fillStyle = '#b8b8ab';
    for (const y of [-7, 3]) c.fillRect(0, y, 550, 2);
    c.restore();
  }
  shore(c, dark, hour);
  river(c, night);
  for (const side of [-1, 1]) {
    c.fillStyle = '#bdb9a1';
    c.fillRect(side * 450 - 10, 203, 20, 105);
    c.fillStyle = '#283849';
    c.fillRect(side * 450 - 7, 203, 14, 103);
  }
}
function works(c: Pen, t: number, stage: number) {
  diamond(c, 0, 0, 66, '#a98866');
  for (const d of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      c.fillStyle = k % 2 ? '#ee7848' : '#fae8b8';
      c.fillRect(d * (14 + k * 7) - 4, 21 - k * 3.5, 8, 4);
    }
  }
  if (!stage) return;
  diamond(c, 0, 0, 36, stage === 1 ? '#78563e' : '#b7b9c1');
  if (stage >= 3) {
    for (let k = 0; k < (stage === 4 ? 3 : 2); k++) {
      const y = -k * 12;
      for (const x of [-33, 0, 30]) {
        c.fillStyle = '#46526a';
        c.fillRect(x, y + 3 - Math.abs(x) * 0.51, 4, 14);
      }
      diamond(c, 0, y - 12, 36, '#687581');
      diamond(c, 0, y - 15, 36, '#d8d8ca');
    }
  }
  c.fillStyle = '#ffb73a';
  c.fillRect(-41, -83, 5, 85);
  c.fillRect(-54, -83, 92, 4);
  const x = 7 + Math.sin(t * 0.5) * 18;
  c.fillStyle = '#303143';
  c.fillRect(x, -79, 1, 18 + Math.sin(t) * 8);
  c.fillRect(x - 4, -61 + Math.sin(t) * 8, 9, 5);
  for (let i = 0; i < 3; i++) {
    const u = Math.sin(t + i) * 17;
    c.fillStyle = '#20334b';
    c.fillRect(u, 12 + i * 3, 4, 6);
    c.fillStyle = '#ffd359';
    c.fillRect(u, 10 + i * 3, 4, 3);
  }
}
export function createScene() {
  const base = layer(),
    logo = new Image();
  const skyline = document.createElement('canvas');
  skyline.width = 960;
  skyline.height = 60;
  const sky = skyline.getContext('2d')!;
  // Soft cloud penumbra painted once, then drifted with the wind over roofs.
  const shade=document.createElement('canvas');
  shade.width=256;shade.height=112;
  const brush=shade.getContext('2d')!;
  for(const [x,y,r] of [[57,62,48],[107,55,55],[155,54,54],[202,61,46]]){
    const gradient=brush.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,'#142848ae');gradient.addColorStop(1,'#14284800');
    brush.fillStyle=gradient;brush.fillRect(x-r,y-r,r*2,r*2);
  }
  let moisture=0,lastFrame=0;
  const panes = new Map<number, Pane>();
  const sprites = new Map<number, HTMLCanvasElement>();
  logo.src = '/hub-central.svg';
  let signature = '',
    previous = -1,
    arrival = 0;
  const signals = commerceSignals();
  return (c: Pen, s: Scene, now: number, t: number, still: boolean) => {
    const { visual: v, working, weather: w } = s;
    const cue=s.replay?'off':currentCue();
    const transform = c.getTransform();
    const detail = transform.a / Math.min(c.canvas.width / 1920, c.canvas.height / 1080) > 2;
    const left = -transform.e / transform.a,
      right = left + c.canvas.width / transform.a;
    const top = -transform.f / transform.d,
      bottom = top + c.canvas.height / transform.d;
    const { hour, night, gold } = localLight(now, w);
    const recent = (at?: number) => at !== undefined && Math.abs(now - at) < 18000;
    const celebrate =
      !!s.celebration ||
      recent(v.events.goal) ||
      recent(v.events.sale) ||
      recent(v.events.record) ||
      recent(v.events.launch);
    const stages = expansion.map((_, i) =>
      i >= v.level ? -1 :
        s.watchOnly && !v.plots && !s.commerce ? siteStage(now,i) :
        Math.min(...(v.plots?.[i]?.map((p) => p.stage) ?? []), 6),
    );
    const key = [galleryVersion(),Math.floor(Date.now()/60000),Math.floor(hour), night, v.level, working, celebrate, logo.naturalWidth, ...stages].join('/');
    if (key !== signature) {
      signature = key;
      panes.clear();
      ocean(base, night, hour);
      for (const { kind, seed } of lots) {
        if (kind === 'water' || kind === 'river') continue;
        const k = expansion.indexOf(seed),
          stage = stages[k];
        const tile = sprites.get(seed) ?? document.createElement('canvas');
        tile.width = 200;
        tile.height = kind === 'hq' ? 330 : 240;
        sprites.set(seed, tile);
        const art = tile.getContext('2d')!;
        art.translate(100, tile.height - 55);
        if (stage >= 0 && stage < 5) diamond(art, 0, 0, 72, '#c2ac83');
        else if (stage >= 5)
          building(
            art,
            ['mall', 'office', 'studio', 'tech', 'warehouse', 'bank'][k],
            seed,
            night,
            hour,
            v.level,
          );
        else if (kind === 'hq') tower(art, night, v.level, working, celebrate, logo);
        else if (parks.has(kind)) park(art, kind, seed, night);
        else {
          const scale = facadeScale[seed % 4];
          art.scale(scale, scale);
          const windows: Pane[] = [];
          building(art, kind, seed, night, hour, v.level, windows);
          if (windows[0]) panes.set(seed, windows[0]);
        }
      }
    }
    const pulse = signals(s.commerce, now);
    if (previous >= 0 && s.agents > previous) arrival = now + 10000;
    previous = s.agents;
    if (top < -480) {
      // Keep the islands in front of the same horizon seen through office windows.
      const solar = w && now - w.updated < 1800000 ? w : undefined;
      paintSky(sky, sunlight(now, 'auto', solar), now, !!w?.rain, w?.clouds ?? 0, still, false, false);
      c.drawImage(skyline, -960, -558, 1920, 78);
    }
    c.drawImage(base.canvas, -960, -558);
    const {wetness:surface,drift,showers}=weatherDynamics(w,now);
    // A storm onset spreads puddles over 45 seconds. On a fresh page the rain
    // may already have lasted hours, so show the observed state immediately.
    moisture=lastFrame&&!still?Math.min(surface,moisture+Math.max(0,now-lastFrame)/45000):surface;
    lastFrame=now;
    const wetness=moisture;
    if (wetness) {
      c.save();
      c.globalAlpha = wetness;
      for (const { kind, x, y, seed } of lots) {
        if (kind === 'water' || kind === 'river') continue;
        const px = x + (seed % 2 ? -1 : 1) * (20 + seed % 16);
        const py = y + 49 - Math.abs(px-x)*0.51;
        c.fillStyle = night > 0.4 ? '#142241ab' : '#9dd4ef73';
        c.beginPath();
        c.ellipse(px,py,(10+seed%6)*(.45+.55*wetness),1+2*wetness,0,0,Math.PI*2);
        c.fill();
        c.fillStyle = night > 0.4 ? '#ffd08880' : '#e2f6ff99';
        for (let i = 0; i < 3; i++)
          c.fillRect(px+i*2-7,py-2+i*2,Math.round(7+3*Math.cos(t*2+i+seed)),1);
        if (showers) {
          const f=(t*(1+showers)+seed*0.31)%1;
          c.strokeStyle='#d6f4ff85';
          c.beginPath();
          c.ellipse(px+3,py,6*f,2*f,0,0,Math.PI*2);
          c.stroke();
        }
      }
      c.restore();
    }
    for (let i = 0; i < 100; i++) {
      c.fillStyle = '#fcfff952';
      c.fillRect(Math.sin(t * 0.3 + i) * 30 + ((i * 257) % 1900) - 950, ((i * 271) % 995) - 476, 6, 1);
    }
    for (const d of [-1, 1]) {
      const bx = d * (630 + ((t * 6 + 90 * d + 190) % 280)),
        by = -254 + Math.cos(t / 5) * 2;
      c.fillStyle = '#a4f5f888';
      c.fillRect(bx - 23, by, 39, 2);
      c.fillStyle = '#173a50';
      c.fillRect(bx - 13, by - 4, 25, 6);
      c.fillStyle = '#fff1d4';
      c.fillRect(bx - 10, by - 8, 19, 6);
      c.fillRect(bx, by - 22, 1, 16);
      for (let i = 1; i < 13; i++) c.fillRect(bx + 2, by - 24 + i, Math.ceil(i * 0.65), 1);
      c.save();
      c.translate(d * 450, 306);
      c.transform(d, -0.51, 0, 1, 0, 0);
      railway(c, t, d, night, hour);
      c.restore();
      c.save();
      c.translate(d * 450, 306);
      diamond(c, 0, 3, 45, '#1b2b38');
      diamond(c, 0, 0, 45, '#c2baa1');
      for (const x of [-19, 18]) {
        c.fillStyle = '#4e5361';
        c.fillRect(x, -27, 3, 27);
      }
      diamond(c, 0, -25, 35, '#255770');
      diamond(c, 0, -28, 35, '#6fa7af');
      c.restore();
    }
    const route = ((t * 13) % 836) - 441;
    if (Math.abs(route - 100 * Math.round(route / 100)) < 28) {
      const x = 200 - route + Math.sin(route / 64) * 12,
        y = 102 + (route + Math.sin(route / 64) * 12) * 0.51;
      c.save();
      c.translate(x, y);
      c.transform(-1, 0.51, 0, 1, 0, 0);
      c.fillStyle = '#cae6eb';
      c.fillRect(-12, -3, 22, 6);
      c.fillStyle = '#ed7445';
      c.fillRect(-7, -7, 12, 5);
      c.fillStyle = '#133d61';
      c.fillRect(-4, -6, 8, 2);
      c.fillStyle = '#aff6ff9a';
      c.fillRect(-29, 1, 16, 2);
      c.restore();
    }
    const program=schedule(now,hour,!!(w?.rain||w?.storm),s.season);
    const traffic = movement(
      c,
      t,
      night,
      hour,
      !!w?.rain,
      Math.min(1, (v.crowd + Math.log10(1 + s.sales)) / 4),
      recent(v.events.shipped) || recent(v.events.received),
      working,
      wetness,
      {left,right,top,bottom},
      program.weekend,
    );
    if (pulse.dispatch > 0) {
      // Depart the warehouse on its south avenue, holding at the same red as local traffic.
      const elapsed = still ? 0 : 16 - pulse.dispatch / 1000;
      const start = Math.floor((t - elapsed + cycle / 2) / cycle);
      const x = -28 + 100 * (lane(t, true).blocks - start);
      const y = 357 - x * 0.51;
      traffic.push({
        y,
        draw: () => {
          c.save();
          c.translate(x, y);
          c.transform(1, -0.51, 0, 1, 0, 0);
          c.fillStyle = '#ff9028';
          c.fillRect(0, -10, 17, 9);
          c.fillStyle = '#172c47';
          c.fillRect(11, -9, 5, 4);
          for (const u of [2, 12]) c.fillRect(u, -2, 3, 3);
          c.fillStyle = '#ffe8b8';
          c.fillRect(12,-8,2,2);
          c.fillRect(3,-8,5,5);
          c.restore();
        },
      });
    }
    const light=sunlight(now,'auto',w&&Math.abs(w.updated-now)<1800000?w:undefined);
    const shadowLength=-light.shadow*34;
    const shadow = 'rgba(12,30,52,' + (0.16 * (1 - night) * (1-.75*(w?.clouds??0))) + ')';
    const buses = transit(c, t, night, hour, wetness > 0,program.weekend,!!w?.rain,{left,right,top,bottom})
      .concat(traffic)
      .sort((a, b) => b.y - a.y);
    for (const { x, y, kind, seed } of lots) {
      if (kind === 'water' || kind === 'river') continue;
      while (buses.length && buses[buses.length - 1].y < y) buses.pop()!.draw();
      const tile = sprites.get(seed)!;
      if (x + 100 < left || x - 100 > right || y + 55 < top || y - tile.height + 55 > bottom) continue;
      if (night < 0.85 && !parks.has(kind)) {
        c.fillStyle = shadow;
        c.beginPath();
        c.moveTo(x - 42, y);
        c.lineTo(x, y + 21);
        c.lineTo(x + 42, y);
        c.lineTo(x + shadowLength + 28, y - 19);
        c.lineTo(x + shadowLength - 28, y - 19);
        c.fill();
      }
      c.drawImage(tile, x - 100, y - tile.height + 55);
      const stage = stages[expansion.indexOf(seed)] ?? -1;
      c.save();
      c.translate(x, y);
      if (stage >= 0 && stage < 5) works(c, t + seed, stage);
      else if (kind === 'hq') {
        towerLive(c, t, night, working, celebrate, v.level);
        stations(c, s.agents, now < arrival, recent(v.events.goal), t);
      }
      else if (parks.has(kind) && stage < 0) parkLive(c, kind, t + seed, night);
      if(stage<0){c.save();if(kind==="studio"){const z=facadeScale[seed%4];c.scale(z,z)}streetMedia(c,kind,seed,night,still?0:t);c.restore()}
      if (stage === 5) {
        // Inauguration ribbon and balloons. Stage six removes the decorations.
        c.fillStyle = '#ee4138';
        c.fillRect(-18, 20, 36, 3);
        for (const d of [-1, 1]) {
          const y = Math.sin(t * 2 + d) * 2;
          c.fillStyle = '#fff1c1';
          c.fillRect(d * 18, y + 3, 1, 20 - y);
          c.fillStyle = d > 0 ? '#ffad3e' : '#31daba';
          c.fillRect(d * 18 - 3, y - 4, 7, 8);
        }
      }
      if (detail && !(stage >= 0 && stage < 5)) {
        c.save();
        c.translate(-27, 26);
        c.transform(1, 0.51, 0, 1, 0, 0);
        if (['plaza', 'garden', 'park', 'school', 'station'].includes(kind)) {
          c.fillStyle = '#233442';
          for (const d of [-5, 5]) c.fillRect(d, -4, 2, 5);
          c.fillStyle = '#dc9554';
          c.fillRect(-7, -5, 15, 2);
          c.fillRect(-7, -9, 15, 3);
        } else if (['restaurant', 'cafe', 'market'].includes(kind)) {
          c.fillStyle = '#efae59';
          c.fillRect(-5, -13, 10, 14);
          c.fillStyle = '#153c41';
          c.fillRect(-4, -12, 8, 10);
          c.fillStyle = '#f1edd2';
          for (const line of [-10, -7, -5]) c.fillRect(-3, line, line === -10 ? 6 : 4, 1);
        }
        c.restore();
      }
      if (stage < 0 && (kind === 'garden' || kind === 'park'))
        grove(c, t + seed, night, drift, kind === 'garden', !!w?.rain, program.foliage);
      const pane = panes.get(seed);
      const trip = stage < 0 ? shopTrip(kind, hour, t, seed) : undefined;
      const scale = facadeScale[seed % 4];
      if (pane || trip) {
        c.save();
        c.scale(scale, scale);
        if (pane) windowActivity(c, pane, t, night);
        if (trip) shopVisitor(c, trip, kind, t);
        c.restore();
      }
      if (stage < 0) {
        if(cue!=='off')cityCue(c,kind,cue,t);
        if (kind === 'plaza'||kind==='school') neighborhood(c,program,kind,t,seed);
        if (kind === 'plaza') pennant(c, t, -17, 20, drift, seed);
        if (!w?.rain && night < 0.5) {
          if (kind === 'park' || kind === 'garden') bird(c, t, seed, 37, -34);
          if (kind === 'cafe' || kind === 'restaurant') bird(c, t, seed, 0, -48 * scale);
        }
      }
      if (kind === 'plaza' && s.season) {
        for (let i = -6; i <= 6; i++) {
          c.fillStyle = ['#ff5566', '#ffe382', '#66fbbe'][Math.floor(t + i + 7) % 3];
          const y=-28-Math.round(i*i*.21);
          c.fillRect(i*5,y,3,4);
          if(s.season==='Festa Junina'){
            c.fillRect(i*5,y+4,1,2);
            c.fillRect(i*5+2,y+4,1,2);
          } else if(s.season==='Carnaval'&&!w?.rain){
            c.fillRect(i*5+Math.sin(t*2+i)*4,y+((t*14+(i+7)*13)%43),2,2);
          }
        }
        if(s.season==='Natal'){
          c.fillStyle='#623e34';
          c.fillRect(21,10,5,12);
          for(let j=0;j<4;j++){
            const y=12-j*6;
            c.fillStyle=j%2?'#217c64':'#246d59';
            c.fillRect(12+j*2,y,23-j*4,6);
            c.fillStyle=(Math.floor(t)+j)%2?'#ffce53':'#ff6958';
            c.fillRect(14+j*2,y+1,3,3);
            c.fillRect(30-j*2,y+2,3,3);
          }
          c.fillStyle='#ffec97';
          c.fillRect(22,-13,3,8);
          c.fillRect(20,-11,7,3);
        }
      }
      if (kind === 'server' && pulse.connected) {
        for (let k = 0; k < 3; k++) {
          c.strokeStyle = '#72eaff';
          c.beginPath();
          c.arc(0, -62, 4 + k * 4 + ((t * 6) % 4), 3.7, 5.72);
          c.stroke();
        }
      }
      if (kind === 'warehouse' && recent(v.events.received)) {
        for (let n = 0; n < 3; n++) {
          const px = -32 + n * 10,
            py = 12 + n * 5 - Math.max(0, 12 - ((t * 8 + n * 2) % 24));
          diamond(c, px, py, 7, '#98542a');
          diamond(c, px, py - 4, 7, '#f7bc75');
        }
      }
      if (kind === 'tech' && pulse.digital) {
        for (let k = 0; k < 4; k++) {
          c.fillStyle = '#62f5ff';
          c.fillRect(-21 + k * 5, 3 + k * 2 - Math.floor((t * 15 + k * 9) % 48), 3, 3);
        }
      }
      if(s.landmarks?.length)landmarkArt(c,seed,s.landmarks,night,t);
      if(kind==="restaurant"&&hour>=11.5&&hour<14&&!w?.rain)lunchQueue(c,t,seed);
      if (s.commerce) commerceLot(c, seed, pulse, t, !!v.integrationFailed);
      if (s.commerce && kind === 'mall' && v.campaign) {
        c.fillStyle = '#111c33';
        c.fillRect(-28, -30, 56, 14);
        c.fillStyle = '#ffcf64';
        c.font = 'bold 9px monospace';
        c.fillText(Math.floor(t / 4) % 2 ? v.campaign.slice(0, 12) : 'CAMPANHA', -23, -19, 47);
        c.fillStyle = '#ff6381';
        c.fillRect(-28, -17, 56, 2);
      }
      if(wetness>0 && night>0.22){
        c.save();
        c.globalAlpha=wetness*night;
        for(let j=0;j<6;j++){
          const width=3+Math.round(2*Math.cos(t*3+j*4+seed));
          c.fillStyle=j<3?'#ffcd8077':'#ffa85155';
          c.fillRect(-width,42+j*2,width*2,1);
        }
        c.restore()
      }
      if (night > 0.22) {
        const g = c.createRadialGradient(0, 39, 1, 0, 39, 18);
        g.addColorStop(0, '#ffd37eac');
        g.addColorStop(1, '#ffa32900');
        c.fillStyle = g;
        c.fillRect(-18, 21, 36, 36);
        c.fillStyle = '#ffeaaf';
        c.fillRect(-1, 36, 3, 3);
      }
      c.restore();
    }
    while (buses.length) buses.pop()!.draw();
    if(w&&w.clouds>.08&&light.daylight>.1&&!w.fog){
      c.save();c.globalAlpha=w.clouds*light.daylight*.23;
      for(let i=0;i<8;i++){
        const x=((i*647+(still?0:t)*(drift*16+Math.sign(drift||1)*2))%2700+2700)%2700-1660;
        const y=(i*183)%950-500;
        if(x<right&&x+650>left&&y<bottom&&y+210>top)c.drawImage(shade,x,y,650,210);
      }
      c.restore()
    }
    for (let i = 0; i < Math.min(6, s.niches); i++) {
      const { x, y } = lots.find((lot) => lot.seed === [41, 49, 37, 31, 29, 39][i])!;
      c.fillStyle = '#141d36';
      c.fillRect(x, y - 46, 2, 19);
      c.fillStyle = ['#ff9f43', '#f04d50', '#55d982', '#389dda', '#ffcb54', '#cb8cfc'][i];
      const direction = drift < 0 ? -1 : 1;
      const width = 2 + Math.abs(drift);
      for (let part = 0; part < 5; part++) {
        const wave = Math.sin(t * (2 + Math.abs(drift) * 4) + i - part) * part * 0.45;
        c.fillRect(x + 1 + direction * part * width, y - 46 + wave, direction * (width + 0.5), 7);
      }
    }
    if(program.fireworks && !still) fireworks(c,t);
    if (now < arrival) {
      c.fillStyle = '#ffb238';
      c.fillRect(1, 21 + (arrival - now) / 500, 4, 7);
    }
    if (celebrate)
      for (let i = 0; i < 44; i++) {
        c.fillStyle = ['#fbc459', '#3dfbdf', '#ff7584'][i % 3];
        c.fillRect(Math.sin(i * 7 + t) * 75, -175 + ((t * 39 + i * 27) % 144), 3, 4);
      }
    if (!w?.rain && !w?.fog && !w?.storm && !still) flyby(c, t, night, drift);
    if (!w?.rain && night < 0.5)
      for (let i = 0; i < 11; i++) {
        const x = ((t * 23 + 520) % 2150) - 1060 + i * 11,
          y = -296 + Math.sin(i * 5) * 36 + Math.sin(t * 0.4) * 26;
        c.fillStyle = '#182d4e';
        c.fillRect(x, y, 3, 2);
        for (const d of [-1, 1]) {
          const flap = Math.round(Math.sin(t * 6 + i) * 2);
          c.fillRect(x + d * 3, y + flap, 3, 2);
          c.fillRect(x + d * 5, y + flap * 2, 3, 1);
        }
      }
    c.fillStyle = 'rgba(255,134,64,' + gold * 0.18 + ')';
    c.fillRect(-960, -558, 1920, 1080);
    if (w) {
      c.fillStyle = 'rgba(133,155,180,' + (w.fog ? 0.33 : w.clouds * 0.105) + ')';
      c.fillRect(-960, -558, 1920, 1080);
      if (w.rain) {
        c.strokeStyle = '#d4edff68';
        c.beginPath();
        const wind = drift * 9;
        for (let i = 0; i < 320 + Math.min(800, (w.rainRate ?? 1) * 90); i++) {
          const x = (((i * 283 + t * wind * 35) % 1920 + 1920) % 1920) - 960,
            y = ((i * 277 + t * 350) % 1080) - 558;
          c.moveTo(x, y);
          c.lineTo(x + wind, y + 10);
        }
        c.stroke();
      }
      if (w.storm && !still && t % 19 < 0.18) {
        c.fillStyle = '#eef5ff38';
        c.fillRect(-960, -558, 1920, 1080);
      }
    }
  };
}
