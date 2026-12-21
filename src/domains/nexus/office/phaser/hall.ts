import type Phaser from "phaser";
import type { OfficeSceneState } from "./sceneTypes";

export function drawHall(ctx: CanvasRenderingContext2D, state: OfficeSceneState) {
  const width = ctx.canvas.width,
    stretch = width / 1000;
  function block(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  const wood = state.floorStyle === 'oak' || state.floorStyle === 'walnut';
  const pile = state.floorStyle === 'carpet';
  const tileWidth = wood ? 92 : pile ? 40 : 48;
  const tileHeight = wood ? 14 : pile ? 32 : 36;
  block(wood ? "#755540" : "#595465", 0, 0, width, 640);
  for (let y = 74, row = 0; y < 640; y += tileHeight, row++) {
    const stagger = wood ? (row * 31) % tileWidth : 0;
    for (let x = -stagger; x < width; x += tileWidth) {
      const w = tileWidth - 1, h = tileHeight - 1;
      const grain = Math.abs(((x + 11) * 37 + y * 59) % 47);
      block(state.floorColor, x, y, w, h);
      block("rgba(34,26,36," + (0.1 + grain * 0.0018) + ")", x, y, w, h);
      block("#ffefcd35", x, y, w, 1);
      block("#ffefcd21", x, y, 1, h);
      if (wood) {
        for (let k = 0; k < 4; k++)
          block(k % 2 ? "#ffda9219" : "#4a2a3424", x + (grain * (k + 5)) % 63, y + 2 + k * 3, 8 + (grain + k * 3) % 20, 1);
      } else if (pile) {
        for (let k = 0; k < 8; k++)
          block("#ffefcf1f", x + 3 + (grain + k * 7) % 32, y + 2 + (grain * 3 + k * 11) % 27, 2, 1);
      } else {
        block("#29183029", x, y + h - 1, w, 1);
        block("#f2ead347", x, y, 3, 3);
        block("#f2ead342", x + w - 3, y + h - 3, 3, 3);
        for (let k = 0; k < 6; k++)
          block("#ffffff19", x + grain % 32 + k * 2, y + 14 - k, 4, 1);
      }
    }
  }
  // Brass dividers and fluted stone thresholds frame the circulation lanes.
  const border = state.floorStyle === 'sage' ? '#49665b' : '#4f4350';
  for (const edge of [0, width - 14]) {
    block(border, edge, 74, 14, 566);
    for (let y = 74; y < 640; y += 36) {
      block("#f9dfb257", edge + 1, y, 10, 33);
      block("#f9dfb267", edge + 1, y, 3, 33);
    }
    block("#d9b677", edge + 11, 74, 1, 566);
  }
  // Continuous runner with a stitched brass border.
  for (const y of [327, 605]) {
    block("#18142239", 0, y - 17, width, 48);
    block("#222330", 0, y - 24, width, 50);
    block(state.floorStyle === 'walnut' ? "#75404b" : "#355557", 0, y - 21, width, 43);
    block("#ffdfaa36", 0, y - 21, width, 2);
    block("#12162339", 0, y + 20, width, 2);
    for (const side of [-1, 1]) {
      block("#aa9267", 0, y + side * 18, width, 1);
      for (let x = 0; x < width; x += 8) block("#718079", x, y + side * 15, 4, 1);
    }
    for (let x = 0; x < width; x += 24)
      for (let i = -5; i <= 5; i++) {
        block("#42595b", x + Math.abs(i), y + i, 2, 1);
        block("#42595b", x - Math.abs(i), y + i, 2, 1);
      }
  }
  block("#151e29", 0, 0, width, 76);
  ctx.clearRect(8, 5, width - 16, 59);
  for (let x = 0; x < width; x += 100) {
    for (let i = 0; i < 57; i++) {
      block("#f5feff29", x + 48 - (i >> 1), 6 + i, 12, 1);
      block("#f5feff1d", x + 64 - (i >> 1), 6 + i, 4, 1);
    }
    block("#324554", x, 16, 100, 2);
    block("#c8dadd99", x, 18, 100, 1);
    block("#10263467", x, 59, 100, 5);
    block("#23323e", x, 0, 7, 66);
    block("#577078", x + 6, 5, 2, 59);
  }
  block("#ac815a", 0, 64, width, 4);
  block("#5d4537", 0, 68, width, 6);
  block("#ffd8a0", 0, 64, width, 1);
  block("#2d1b2d4a", 0, 76, width, 6);
  for (const x of [330 * stretch, 670 * stretch]) {
    block("#342731", x - 25, 0, 50, 74);
    for (let i = -23; i < 24; i += 6) block("#745140", x + i, 0, 3, 68);
    block("#ffdcaa9e", x - 24, 0, 2, 72);
    block("#5c3d35", x - 27, 56, 54, 18);
    block("#d69f6d", x - 27, 56, 54, 3);
    for (let i = 0; i < 6; i++) block("#9c7257", x - 21 + i * 8, 61, 3, 10);
    block("#28232a", x - 5, 24, 10, 22);
    block("#ffd68b", x - 8, 28, 16, 12);
    const light = ctx.createRadialGradient(x, 34, 2, x, 34, 44);
    light.addColorStop(0, "#ffd38199");
    light.addColorStop(1, "#ffd38100");
    ctx.fillStyle = light;
    ctx.fillRect(x - 44, 0, 88, 78);
  }
  // Window gardens are attached to the sill, clear of the walking surface.
  for (const column of [0.15, 0.77]) {
    const x = Math.round(width * column);
    block("#222534", x - 46, 55, 92, 17);
    block("#9b5944", x - 44, 58, 88, 11);
    block("#df9165", x - 46, 56, 92, 4);
    for (let i = 0; i < 9; i++) {
      const a = x - 36 + i * 9, b = 43 + (i * 13) % 9;
      block("#4e3834", a - 2, 61, 3, 7);
      block("#1f453e", a - 2, b, 5, 56 - b);
      block("#207056", a - 5, b, 10, 6);
      block("#76ae62", a - 4, b - 2, 6, 4);
      block("#b9cf79", a - 4, b - 2, 3, 2);
    }
  }
  // Clock and fan in the window transoms.
  for (const x of [500 * stretch, 900 * stretch]) {
    ctx.fillStyle = "#25323c";
    ctx.beginPath();
    ctx.arc(x, 33, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = x === 500 * stretch ? "#f1deba" : "#54616a";
    ctx.beginPath();
    ctx.arc(x, 33, 17, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 12; i++)
    block(
      "#624839",
      width / 2 - 1 + Math.round(Math.cos((i * Math.PI) / 6) * 14),
      32 + Math.round(Math.sin((i * Math.PI) / 6) * 14),
      2,
      2,
    );
}
export function animateHall(
  g: Phaser.GameObjects.Graphics,
  state: OfficeSceneState,
  time: number,
  stretch: number,
) {
  g.clear();
  const clock = state.watchOnly ? new Date(Date.now()-10800000) : new Date(),
    t = state.reducedMotion || !state.animated ? 0 : time;
  const month = (state.watchOnly?clock.getUTCMonth():clock.getMonth())+1;
  const date = state.watchOnly ? clock.getUTCDate() : clock.getDate();
  const hour = state.watchOnly ? clock.getUTCHours() : clock.getHours();
  const minute = state.watchOnly ? clock.getUTCMinutes() : clock.getMinutes();
  const day = state.weather ? Date.now()>state.weather.sunrise&&Date.now()<state.weather.sunset : hour>=7&&hour<18;
  if (day && !state.weather?.rain && !state.editing) {
    const lean = Math.max(-1,Math.min(1,(12-hour-minute/60)/5));
    const sun = 1-(state.weather?.clouds??.2)*.85;
    for(const axis of [.22,.39,.62,.83]){
      const x=Math.round(axis*1000*stretch);
      for(let j=0;j<8;j++)g.fillStyle(0xffedb8,.08*(1-j/8)*sun)
        .fillRect(x+Math.round(lean*j*3),68+3*j,33,3);
      for(let i=0;i<5;i++){
        const u=(t/6400+axis+i*.24)%1;
        const y=22*u;
        g.fillStyle(0xffface,sun*.8*Math.sin(Math.PI*u))
          .fillRect(x+Math.round(4+i*6+lean*y+2*Math.sin(u*8)),68+Math.round(y),2,2);
      }
    }
  }
  const festivities = state.season || (month===10 && date>=25 ? "Halloween" :
    month===12 && date>=29 || month===1 && date<=3 ? "Ano Novo" : "");
  if (festivities) {
    const pumpkin = /halloween/i.test(festivities);
    const newYear = /ano.novo|réveillon/i.test(festivities);
    for(const x of [330*stretch,670*stretch]){
      for(let n=-3;n<=3;n++){
        const px=Math.round(x+n*9);
        const py=12-Math.abs(n)*2;
        g.fillStyle(pumpkin?0x422446:newYear?0x263254:0x214f45).fillRect(px-5,py,10,3);
        g.fillStyle(n%2===0?0xffd485:pumpkin?0xf08536:newYear?0xb1edff:0xe4564b,.9+.1*Math.sin(t/750+n))
          .fillRect(px-2,py+2,4,5);
      }
      if(pumpkin){
        g.fillStyle(0x67442a).fillRect(x-2,45,4,6);
        g.fillStyle(0xbe5c22).fillEllipse(x,56,22,16);
        g.fillStyle(0xfe9d34).fillEllipse(x,56,15,16);
        g.fillStyle(0x3b2730).fillRect(x-6,53,4,3).fillRect(x+2,53,4,3).fillRect(x-4,59,8,2);
      }
    }
  }
  // A compact cleaning robot follows only the clear mid-hall segment at headquarters.
  if(state.floorId==="floor-main" && !state.editing && t &&
      !state.areas.some(a=>Math.abs(a.y*6.4-324)<120) &&
      !state.props.some(p=>!p.hidden && Math.abs(p.y*6.4-324)<p.size*.6+14 && Math.abs(p.x*10-326)<p.size*.6+122)) {
    const phase=t/6700;
    const x=Math.round((326 + 98*Math.sin(phase))*stretch);
    const dir=Math.cos(phase)>0?1:-1;
    const y=324;
    g.fillStyle(0x171727,.38).fillEllipse(x+2,y+3,28,12);
    for (const side of [-1,1]) {
      const b=t/115 + side;
      g.lineStyle(2,0x9fb8be).lineBetween(x+dir*10,y+side*4,x+dir*10+6*Math.sin(b),y+side*4+5*Math.cos(b));
    }
    g.fillStyle(0x192436).fillEllipse(x,y,24,16);
    g.fillStyle(0xc3d4d5).fillEllipse(x,y-3,22,13);
    g.fillStyle(0xf6f4e6).fillEllipse(x,y-4,18,10);
    g.fillStyle(0x345062).fillEllipse(x-dir*3,y-5,8,6);
    g.fillStyle(0x11b098).fillRect(x+dir*6-1,y-4,3,3);
  }
  for (const column of [0.15, 0.77]) {
    const x = Math.round(1000 * stretch * column);
    for (let i = 0; i < 5; i++) {
      const offset = Math.round(2 * Math.sin(i + t / 1300));
      const a = x - 36 + i * 18, b = 43 + (i * 26) % 9;
      g.fillStyle(0x518455).fillRect(a + offset, b - 6, 4, 7);
      g.fillStyle(0xa4c66b).fillRect(a + offset * 2, b - 7, 5, 3);
    }
  }
  for (const [i, h] of [
    hour / 12 + minute / 720,
    minute / 60,
  ].entries()) {
    const a = h * Math.PI * 2,
      l = i ? 12 : 8;
    g.lineStyle(2, 0x453342).lineBetween(
      500 * stretch,
      33,
      500 * stretch + Math.round(l * Math.sin(a)),
      33 - Math.round(l * Math.cos(a)),
    );
  }
  for (let i = 0; i < 4; i++) {
    const angle = t * 0.0018 + (i * Math.PI) / 2;
    g.lineStyle(5, 0xb0bdba, 0.8).lineBetween(
      900 * stretch,
      33,
      900 * stretch + Math.round(14 * Math.cos(angle)),
      33 + Math.round(14 * Math.sin(angle)),
    );
  }
  if (!state.editing)
    for (const area of state.areas) {
      if (area.kind === "lounge" || area.kind === "kitchen") {
        for (let i = 0; i < 3; i++) {
          const f = (t * 0.0006 + i / 3) % 1;
          g.fillStyle(0xffffff, (1 - f) * 0.7).fillCircle(
            area.x * 10 * stretch + Math.sin(f * 7) * 3,
            area.y * 6.4 + 46 - 17 * f,
            1 + f,
          );
        }
      }
    }
}
