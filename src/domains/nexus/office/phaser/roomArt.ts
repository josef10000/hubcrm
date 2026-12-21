// Extend the floor and interior walls while keeping pixel ornaments at native size.
// Bake once per room theme. The artwork never changes the navigation grid.
// Grout or seams, base tone and surface pattern.
const floors: Record<string, [string, string, string]> = {
  finance: ["#674735", "#af7955", "planks"],
  lounge: ["#ae9377", "#ecd5ab", "ceramic"],
  kitchen: ["#80918d", "#d2ded2", "ceramic"],
  content: ["#9a6348", "#d39968", "parquet"],
  game: ["#493e54", "#615772", "carpet"],
  development: ["#4e5a63", "#738792", "slate"],
  meeting: ["#805438", "#bd895c", "parquet"],
  presentation: ["#565a71", "#797f92", "carpet"],
  "private-office": ["#553937", "#996450", "planks"],
};
const palettes: Record<string, string[]> = {
  bay: ["#69717a", "#577572", "#d4b987"],
  "private-office": ["#615356", "#455d62", "#c89f6e"],
  "team-office": ["#657c7c", "#46656e", "#a1bdb3"],
  finance: ["#5b7368", "#687866", "#ddb77c"],
  content: ["#bb8768", "#974f54", "#efbf85"],
  development: ["#4d6072", "#475a6b", "#88b8ba"],
  meeting: ["#647c74", "#59736c", "#c8ba8e"],
  game: ["#665c7a", "#513c63", "#ac8cc7"],
  kitchen: ["#8faaa3", "#426962", "#efb369"],
  lounge: ["#a97b5d", "#456d66", "#dcb680"],
  presentation: ["#69778a", "#374661", "#92aed1"],
};
export function drawRoom(
  ctx: CanvasRenderingContext2D,
  kind: string,
  night: boolean,
  bottomEntry = false,
  gap = 40,
  facade: { left: number; right: number; depth: number; inset?: number } = { left: 0, right: 0, depth: 0 },
  washroom = false,
  theme?:string,
): void {
  const extra = ctx.canvas.width - 270;
  const center = Math.floor(ctx.canvas.width / 2);
  const [wall,rug,trim]=theme==='studio'?['#49455f','#523857','#ee9d68']:
    theme==='library'?['#78543e','#285451','#eac27f']:palettes[kind]??palettes.bay;
  const [dark, light, pattern] = theme==='studio'?['#453754','#716480','carpet']:
    theme==='library'?['#6b4132','#b7815f','parquet']:floors[kind] ?? ["#b5865c", "#e3be8b", "planks"];
  let seed = kind.split("").reduce((a, v) => a + v.charCodeAt(0), 117);
  function roll(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  const ink = "#2c2530",
    wood = "#664133",
    cream = "#f5d8a6",
    shadow = "#1a122939";
  function r(x: number, y: number, w: number, h: number, c: string) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  function frame(x: number, y: number, w: number, h: number, edge: string, fill: string) {
    r(x, y, w, h, edge);
    r(x + 1, y + 1, w - 2, h - 2, fill);
  }
  function halo(x: number, y: number, radius: number) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, night ? "#ffba5aad" : "#ffcb6463");
    g.addColorStop(1, "#ffc86800");
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function plant(x: number, y: number) {
    r(x - 10, y - 3, 23, 5, shadow);
    r(x - 7, y + 2, 16, 2, shadow);
    frame(x - 7, y - 12, 14, 13, ink, "#af5a3d");
    r(x - 5, y - 9, 4, 8, "#d48557");
    r(x + 3, y - 10, 3, 9, "#873d36");
    frame(x - 9, y - 15, 18, 5, ink, "#e7a767");
    r(x - 6, y - 14, 12, 2, wood);
    for (const d of [-1, 1, 0]) {
      r(x + d * 3, y - 35, 2, 22, "#2e5442");
      for (let i = 0; i < 4; i++) {
        const lx = x + d * (7 + roll(5)),
          ly = y - 21 - i * 5 - (!d ? 6 : 0) + roll(4);
        const tone = ["#366543", "#528840", "#87a74f", "#adc05e"][i];
        r(lx - 3, ly - 4, 7, 9, "#224b40");
        r(lx - 5, ly - 2, 11, 5, "#224b40");
        r(lx - 3, ly - 3, 6, 6, tone);
        r(lx - 4, ly - 1, 9, 3, tone);
        r(lx - 3, ly - 2, 3, 2, "#ffe58965");
        r(lx - 3, ly + 2, 6, 1, shadow);
      }
    }
  }
  function shelf(x: number, w: number) {
    r(x + 3, 14, w, 48, shadow);
    frame(x, 10, w, 47, ink, wood);
    r(x + 1, 11, w - 2, 2, "#d9965b");
    r(x + 1, 13, 2, 42, "#aa6841");
    for (const y of [15, 29]) {
      r(x + 4, y, w - 8, 12, "#392634");
      let pos = x + 5;
      while (pos < x + w - 9) {
        const h = 6 + roll(5),
          c = ["#d19d57", "#718c74", "#ae5150", "#638796", "#ddbd85", "#8d6476"][roll(6)];
        r(pos, y + 11 - h, 3, h, c);
        r(pos, y + 12 - h, 2, 1, cream);
        r(pos + 2, y + 11 - h, 1, h, shadow);
        pos += 4 + roll(2);
      }
      r(x + 3, y + 12, w - 6, 1, "#cf8a51");
    }
    for (let i = 0; i < 2; i++) {
      const pos = x + 3 + i * (w / 2 - 3);
      frame(pos, 43, w / 2 - 3, 12, "#4a2a2a", "#905339");
      r(pos + 1, 44, w / 2 - 5, 1, "#ba7443");
      r(pos + w / 4 - 3, 48, 4, 2, cream);
    }
  }
  // Enclosed suites have opaque partitions, even along the top corridor.
  function featureWall(x:number,w:number){
    const mid=x+Math.floor(w/2);
    if(kind==='kitchen'||kind==='lounge'){
      shelf(x,w);
      return;
    }
    r(x+2,14,w,33,shadow);
    frame(x,10,w,35,ink,wood);
    for(let u=x+2;u<x+w-4;u+=6){
      r(u,12,4,31,'#92634b');
      r(u,12,1,31,trim);
    }
    if(kind==='meeting'||kind==='team-office'){
      board(mid-32,64,false);
      for(const edge of [x+16,x+w-16])lamp(edge);
      return;
    }
    const width=Math.min(82,w-10);
    const left=mid-Math.floor(width/2);
    frame(left,13,width,29,ink,trim);
    r(left+3,16,width-6,23,'#213644');
    if(kind==='development'||kind==='presentation'){
      for(let j=0;j<5;j++){
        const u=left+6+(j%3)*4;
        r(u,19+j*4,7,2,j%2?'#f5bf71':'#71ccb7');
        r(u+10,19+j*4,10+(j*7)%16,2,'#90adca');
      }
    }else if(kind==='finance'){
      for(let j=0;j<9;j++){
        const h=4+(j*7)%8+j;
        r(left+7+j*7,37-h,4,h,j%3?'#5ec5ac':'#efc375');
      }
    }else if(kind==='game'){
      for(let j=0;j<7;j++)for(let i=0;i<9;i++)
        if(['001000100','000101000','001111100','011010110','111111111','101111101','101000101'][j][i]==='1')
          r(mid-13+i*3,18+j*3,3,3,'#cf9bff');
    }else{
      // Geometric botanical print with a gilt surround.
      for(const dx of [-13,0,13]){
        r(mid+dx,23,1,13,'#e8b55f');
        for(let j=0;j<3;j++){
          r(mid+dx-6,21+j*5,6,3,j%2?'#51a693':'#c57462');
          r(mid+dx+1,23+j*5,6,3,j%2?'#f1c477':'#7caf86');
        }
      }
    }
  }
  function lamp(x: number) {
    halo(x, 29, 28);
    r(x - 1, 22, 3, 16, ink);
    r(x - 3, 36, 7, 2, wood);
    frame(x - 4, 20, 9, 12, wood, "#ffe29a");
    r(x - 2, 21, 4, 10, "#fff5c4");
    r(x - 5, 19, 11, 3, trim);
    r(x - 5, 30, 11, 2, trim);
  }
  function board(x: number, w: number, mood: boolean) {
    r(x + 2, 15, w, 33, shadow);
    frame(x, 12, w, 33, ink, cream);
    r(x + 2, 14, w - 4, 29, mood ? "#a2644c" : "#d4ddd0");
    const colors = ["#e9ba64", "#6485a7", "#4c9288", "#c95f6a"];
    for (let i = 0; i < 5; i++) {
      const p = x + 5 + i * 10;
      if (mood) {
        const q = 16 + roll(6);
        r(p + 1, q + 1, 9, 12, shadow);
        r(p, q, 9, 12, "#fff1c8");
        r(p + 1, q + 1, 7, 7, colors[i % 4]);
        r(p + 3, q, 2, 2, ink);
        r(p, 35, 7, 6, colors[(i + 1) % 4]);
      } else {
        r(p, 18, 6, 3, colors[i % 4]);
        r(p, 23, 7, 1, "#708582");
        r(p, 27, 6, 4, colors[(i + 2) % 4]);
        r(p, 34, 6, 1, "#708582");
      }
    }
  }
  function rack(x: number) {
    frame(x, 9, 35, 50, ink, "#3a4b5c");
    r(x + 1, 10, 33, 2, "#8896a2");
    for (let i = 0; i < 6; i++) {
      const y = 14 + 7 * i;
      frame(x + 3, y, 29, 6, "#182437", "#263041");
      r(x + 6, y + 2, 11, 1, "#657787");
      for (let j = 0; j < 3; j++) r(x + 20 + 3 * j, y + 2, 2, 2, roll(3) ? "#5ce2cf" : "#f7a75e");
    }
  }
  function cabinet(x: number) {
    r(x + 3, 16, 40, 46, shadow);
    frame(x, 12, 40, 46, ink, "#60716c");
    r(x + 1, 13, 38, 2, "#adbaa7");
    for (let y = 16; y <= 43; y += 13) {
      frame(x + 3, y, 34, 13, "#2a3e3d", "#435a52");
      r(x + 13, y + 3, 14, 3, cream);
      r(x + 15, y + 8, 10, 2, ink);
    }
  }
  function coffeeBar(x: number, width: number) {
    // The counter stays entirely within the back-wall collision strip.
    r(x + 3, 40, width, 21, shadow);
    frame(x, 36, width, 20, ink, "#8e533b");
    for (let dx = 3; dx < width - 4; dx += 5) {
      r(x + dx, 40, 3, 13, "#bf8052");
      r(x + dx, 40, 1, 13, "#db9d65");
    }
    r(x + 2, 52, width - 4, 2, wood);
    frame(x - 2, 32, width + 4, 8, ink, "#bc8457");
    r(x - 1, 33, width + 2, 4, "#f6dca7");
    // Espresso machine with hopper, pressure dial and enamel cup.
    frame(x + 8, 10, 11, 7, ink, "#704333");
    frame(x + 4, 15, 24, 21, ink, "#687480");
    r(x + 5, 16, 22, 5, "#c6c7bc");
    r(x + 6, 17, 7, 3, "#33474c");
    r(x + 7, 18, 4, 1, "#85dece");
    r(x + 22, 17, 3, 3, "#bc5442");
    r(x + 7, 22, 17, 11, "#292633");
    r(x + 14, 22, 4, 4, "#ada99f");
    r(x + 17, 23, 9, 2, ink);
    for (const dx of [12, 33, 44]) {
      frame(x + dx + 5, 29, 4, 4, cream, wood);
      r(x + dx, 28, 6, 6, "#fff6dc");
      r(x + dx + 1, 28, 4, 1, wood);
      r(x + dx - 1, 34, 8, 1, "#b8acab");
    }
    for (let dx = 61; dx < Math.min(width - 18, 135); dx += 29) {
      frame(x + dx - 3, 29, 22, 7, "#755142", "#e9c692");
      for (let n = 0; n < 3; n++) {
        const sx = x + dx + n * 5;
        r(sx, 27 - (n % 2), 5, 6, "#a85732");
        r(sx + 1, 27 - (n % 2), 3, 4, "#ffbb5f");
        r(sx + 2, 28 - (n % 2), 2, 1, cream);
      }
    }
  }
  function globe(x: number) {
    r(x - 2, 38, 4, 7, wood);
    frame(x - 8, 43, 16, 4, ink, trim);
    for (let dy = -12; dy <= 12; dy++) {
      const dx = Math.round(Math.sqrt(144 - dy * dy));
      r(x - dx - 1, 27 + dy, 2 * dx + 3, 1, ink);
      r(x - dx, 27 + dy, 2 * dx + 1, 1, dy < 6 ? "#5293a2" : "#42687c");
      if (dy > -10 && dy < 10) {
        r(x - dx + 1, 27 + dy, Math.round(dx * (0.45 + 0.22 * Math.cos(dy))), 1, "#afbd77");
        r(x + Math.floor(dx / 3), 27 + dy, dy < 1 ? 6 : 3, 1, "#7d995e");
      }
      r(x + Math.round(1.25 * dx), 28 + dy, 2, 1, "#e1b763");
    }
    r(x - 5, 19, 4, 2, "#fcf6d9");
    r(x - 7, 21, 2, 3, "#fcf6d9");
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Recessed floor, staggered planks or ceramic tiles, and soft contact shade.
  r(2, 5, 268 + extra, 201, shadow);
  r(6, 48, 258 + extra, 155, dark);
  const tiles = pattern !== "planks";
  if (bottomEntry) {
    r(center - gap, 0, gap * 2, 55, light);
    for (let y = 4; y < 55; y += 10) {
      r(center - gap, y, gap * 2, 1, dark);
      r(center - 18 + (y % 23), y, 1, 10, dark);
    }
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(6, 54, 258 + extra, 150);
  ctx.clip();
  for (let row = 0; row < 16; row++) {
    const h = tiles ? 22 : 10,
      w = pattern === "slate" ? 42 : tiles ? 22 : 60,
      y = 54 + row * h;
    for (let x = 6 - (tiles ? 0 : (row * 19) % w); x < 264 + extra; x += w) {
      r(x + 1, y + 1, w - 1, h - 1, light);
      r(x + 1, y + 1, w - 1, h - 1, ["#ffe79c15", "#37233712", "#37233722", "#ffe79c07"][roll(4)]);
      r(x + 1, y + 1, w - 1, 1, "#ffe7ad31");
      if (pattern === "parquet") {
        const vertical = (row + (x - 6) / w) % 2 === 0;
        for (let k = 5; k < 21; k += 5)
          r(
            x + (vertical ? k : 1),
            y + (vertical ? 1 : k),
            vertical ? 1 : 20,
            vertical ? 20 : 1,
            "#633b2d42",
          );
      } else if (pattern === "ceramic") {
        r(x + 1, y + 1, 3, 3, trim);
        r(x + w - 3, y + h - 3, 3, 3, "#69564450");
      } else if (pattern === "carpet") {
        for (let k = 0; k < 38; k++) r(x + 1 + roll(w - 2), y + 1 + roll(h - 2), 1, 1, "#fff7ce32");
      }
      if (!tiles)
        for (let i = 0; i < 4; i++)
          r(x + 2 + roll(37), y + 3 + roll(6), 4 + roll(17), 1, roll(2) ? "#4f251a19" : "#ffeaa31d");
    }
  }
  ctx.restore();
  if (kind === "meeting" || kind === "lounge") {
    // Woven ovals break up the straight plank pattern without claiming a walkable tile.
    const rx = Math.min(center - 40, Math.round(center * (kind === "meeting" ? .8 : .63)));
    const ry = kind === "meeting" ? 49 : 43;
    for (const inset of [-2,0,3,5,10,11]) {
      const fill = inset < 0 ? shadow : inset === 0 ? ink : inset === 3 || inset === 10 ? trim : rug;
      for (let dy = inset - ry; dy <= ry - inset; dy++) {
        const dx = Math.round((rx-inset)*Math.sqrt(1-(dy/(ry-inset))**2));
        r(center-dx, 122+dy+(inset<0?3:0), 2*dx+1, 1, fill);
      }
    }
    for (let j = 0; j < 32; j++) {
      const theta = j * Math.PI / 16;
      const x = center + Math.round((rx-8)*Math.cos(theta));
      const y = 122 + Math.round((ry-8)*Math.sin(theta));
      r(x-1, y-1, 3, 2, trim);
    }
    for(let i=0;i<450;i++) {
      const x = roll(rx*2)-rx, y = roll(ry*2)-ry;
      if ((x/(rx-12))**2+(y/(ry-12))**2<1)
        r(center+x,122+y,2,1,roll(2)?"#fff2bf18":"#0b14301e");
    }
  } else if (!["kitchen", "game", "development", "presentation"].includes(kind)) {
    const w =
        Math.round(extra * 0.48) +
        (kind === "content" ? 134 : 154),
      x = Math.floor((270 + extra - w) / 2);
    r(x + 3, 81, w, 95, shadow);
    frame(x, 78, w, 95, ink, rug);
    frame(x + 3, 81, w - 6, 89, trim, rug);
    frame(x + 7, 85, w - 14, 81, trim, rug);
    for (let i = 0; i < 380; i++)
      r(x + 9 + roll(w - 19), 87 + roll(77), 2, 1, roll(2) ? "#fff2bf10" : "#0b143018");
    for (let i = 0; i < 4; i++) {
      const a = i % 2 ? x + w - 14 : x + 13,
        b = i < 2 ? 91 : 159;
      r(a - 3, b - 1, 7, 3, trim);
      r(a - 1, b - 3, 3, 7, trim);
      r(a, b, 1, 1, rug);
    }
    if (kind === "content" || kind === "private-office") {
      for (const a of [x + 22, 248 + extra - x]) {
        for (const b of [103, 125, 147]) {
          for (let i = -7; i <= 7; i++) {
            const half = 7 - Math.abs(i);
            r(a - half, b + i, 2 * half + 1, 1, "#ffe3a632");
            r(a + half, b + i, 1, 1, trim);
            r(a - half, b + i, 1, 1, trim);
          }
          r(a - 1, b - 1, 3, 3, trim);
        }
      }
    }
    if (!tiles)
      for (let i = 2; i < 94; i += 3) {
        r(x - 3, 78 + i, 3, 1, cream);
        r(x + w, 78 + i, 3, 1, cream);
      }
  }
  for (let i = 0; i < 6; i++) {
    r(7, 54, 256 + extra, 3 + i * 2, "#21162514");
    r(7, 54, 3 + i, 142, "#21162510");
    r(260 + extra - i, 54, 3 + i, 142, "#21162510");
  }
  ctx.save();
  if (bottomEntry) {
    // Lower rooms face the hall. Draw only the two wall sections flanking the doorway.
    ctx.beginPath();
    ctx.rect(0, 0, center - gap, 206);
    ctx.rect(center + gap, 0, ctx.canvas.width - center - gap, 206);
    ctx.clip();
  }
  // The wall is a stack of moulding, inset panelling and baseboards.
  frame(2, 1, 266 + extra, 54, ink, wall);
  // Layered bevels give the cutaway façade a little physical thickness.
  // Keep the bands inside the wall texture so doors and navigation stay aligned.
  r(5, 5, 260 + extra, 2, "#fff1d433");
  r(5, 53, 260 + extra, 3, "#170f18aa");
  r(6, 56, 258 + extra, 2, "#d7b48a66");
  for (let x = 7; x < 260 + extra; x += 13) {
    r(x, 8, 1, 42, shadow);
    r(x + 1, 8, 1, 42, "#fffba918");
  }
  r(3, 46, 264 + extra, 8, wood);
  r(3, 46, 264 + extra, 2, trim);
  r(3, 52, 264 + extra, 3, ink);
  r(3, 7, 264 + extra, 4, shadow);
  r(3, 1, 264 + extra, 7, ink);
  r(3, 2, 264 + extra, 4, wood);
  r(3, 2, 264 + extra, 2, "#dcaa76");
  // Cutaway capstones and inner reveals use the same horizontal projection
  // as the 12-unit side obstacles. A shadow falls onto the floor at the seam.
  const scale = gap / 40;
  const thickness = Math.round(12 * scale);
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0 : ctx.canvas.width-thickness;
    const inner = side < 0 ? thickness : x;
    frame(x, 1, thickness, 201, ink, wood);
    r(x+2, 2, thickness-4, 198, trim);
    r(x+2, 2, 2, 198, "#fff1c67f");
    r(x+thickness-4, 2, 3, 198, "#512c35a1");
    for (let y=14;y<190;y+=30) {
      r(x+1,y,thickness-2,2,wood);
      r(x+2,y+2,thickness-4,1,"#fff1c67f");
    }
    for (let band=0;band<4;band++) {
      const w = 3+band*3;
      r(side<0 ? inner : inner-w,55,w,138,"#160e2117");
    }
  }
  for (let x=thickness;x<ctx.canvas.width-thickness;x+=42) {
    const w=Math.min(42,ctx.canvas.width-thickness-x);
    r(x,2,w,5,trim);
    r(x,2,w,1,"#fff3c8a6");
    r(x,5,w,2,"#331e325c");
    r(x,2,1,5,wood);
  }
  for (const [x, w] of [
    [2, center - gap - 2],
    [center + gap, center - gap - 2],
  ]) {
    r(x, 190, w, 14, ink);
    r(x + 1, 191, w - 2, 6, wood);
    r(x + 1, 191, w - 2, 3, trim);
    r(x + 1, 198, w - 2, 3, "#483235");
    r(x + 3, 203, w - 6, 2, "#21172588");
  }
  if (kind === "lounge") {
    if (bottomEntry) {
      featureWall(22, ctx.canvas.width - 44);
      coffeeBar(15, center - 66);
      shelf(ctx.canvas.width - 66, 50);
    } else {
      featureWall(30, 210 + extra);
      const barWidth = Math.min(164 + extra, 186);
      coffeeBar(center - Math.floor(barWidth / 2), barWidth);
      if (center > 171) {
        shelf(17, center - 125);
        cabinet(ctx.canvas.width - 77);
      }
    }
  } else if (kind === "development") {
    rack(15);
    rack(52);
    featureWall(101, 73 + extra);
    board(192 + extra, 58, false);
  } else if (kind === "content") {
    board(25, 59, true);
    featureWall(97, 79 + extra);
    shelf(196 + extra, 56);
  } else if (kind === "finance") {
    cabinet(21);
    featureWall(88, 96 + extra);
    shelf(198 + extra, 52);
    globe(161 + extra);
  } else if (kind === "meeting" || (kind === "team-office" && theme!=="studio" && theme!=="library")) {
    featureWall(25, 220 + extra);
  } else if (theme==='studio') {
    for(let x=16;x<ctx.canvas.width-25;x+=14){
      frame(x,11,13,33,'#252438','#353447');
      for(let y=15;y<41;y+=5)r(x+2,y,9,2,'#55516c');
    }
    frame(center-56,9,112,36,ink,'#132434');
    for(let i=0;i<49;i++){
      const h=2+Math.round(Math.abs(Math.sin(i*.37)*Math.cos(i*.61))*13);
      r(center-49+i*2,27-h,1,h*2,i<29?'#5ad9c6':'#ff9c78');
    }
    for(const x of [24,ctx.canvas.width-42]){frame(x,13,18,29,ink,'#323249');
      for(const y of [20,33]){r(x+4,y-4,10,9,'#121426');r(x+7,y-2,4,4,'#ffb06b');}}
  } else if(theme==='library'){
    for(let x=13;x<ctx.canvas.width-62;x+=54)shelf(x,53);
    frame(center-35,10,70,33,ink,'#31504c');
    frame(center-32,12,64,28,trim,'#234442');
    for(const side of [-1,1])for(let i=0;i<13;i++){
      const y=19+Math.round(3*Math.cos(i/5));
      r(center+side*(i+1),y,1,13,cream);
      for(let j=0;j<3;j++)r(center+side*(i+1),y+4+j*3,1,1,'#b2a080');
    }
    for(const x of [47,ctx.canvas.width-47]){r(x,10,2,23,ink);r(x-8,32,18,6,trim);halo(x,39,26);}
  } else if (washroom) {
    for(let x=10;x<ctx.canvas.width-16;x+=9){
      for(let y=11;y<43;y+=9) r(x,y,8,8,y===29?"#52868d":"#acccc9");
    }
    frame(center-44,12,88,30,"#426871","#a7dce2");
    for(let x=center-38;x<center+24;x+=29){
      for(let y=15;y<39;y++) r(x+Math.floor((39-y)/2),y,4,1,"#eaffff99");
    }
    for(const x of [26,ctx.canvas.width-58]){
      r(x,18,32,3,ink);
      for(const dx of [3,17]){
        r(x+dx,19,12,21,dx===3?"#f3f1db":"#75b8c4");
        r(x+dx,36,12,2,"#437d88");
      }
    }
  } else if (kind === "kitchen") {
    featureWall(81, 108 + extra);
    for (const x of [13, 193 + extra]) {
      frame(x, 12, 64, 30, wood, cream);
      for (let i = 0; i < 2; i++) {
        frame(x + 2 + i * 30, 14, 30, 26, "#ac7655", "#dfae75");
        r(x + 25 - i * 18 + i * 25, 32, 3, 3, wood);
      }
    }
  } else if (kind === "presentation") {
    board(25, 58, false);
    featureWall(100, 134 + extra);
  } else if (kind === "game") {
    board(30, 58, true);
    featureWall(107, 74 + extra);
    rack(210 + extra);
  } else {
    featureWall(86, 98 + extra);
    shelf(16, 66);
    shelf(188 + extra, 66);
    if (!bottomEntry) {
      ctx.save();
      ctx.translate(Math.floor(extra / 2), 0);
      frame(104, 11, 62, 34, ink, trim);
      r(106, 13, 58, 30, "#28353e");
      // Pixel sunburst in a framed print.
      const colors = ["#ff8e32", "#72b977", "#0a9cc7", "#067bb5", "#1abca1", "#e0ae43", "#ff6029", "#ea462e"];
      for (let i = 0; i < 8; i++) {
        const theta = (Math.PI * i) / 4;
        for (let d = 5; d <= 11; d++) {
          const x = 135 + Math.round(d * Math.sin(theta)),
            y = 28 - Math.round(d * Math.cos(theta));
          const a = d === 11 ? 2 : 1;
          r(x - a, y - a, 2 * a + 1, 2 * a + 1, colors[i]);
        }
      }
      ctx.restore();
    }
  }
  const sconces: Record<string, number[]> = {
    lounge: [22, 246],
    meeting: [17, 252],
    "team-office": [17, 252],
    development: [94, 183],
    kitchen: [79, 191],
    finance: [74, 196],
    presentation: [92, 247],
    game: [97, 195],
    content: [90, 186],
  };
  for (const x of sconces[kind] ?? [90, 181]) lamp(x > 135 ? x + extra : x);
  ctx.restore();
  if (bottomEntry) {
    for (const post of [center - gap - 5, center + gap]) {
      r(post, 1, 5, 55, ink);
      r(post + 1, 2, 3, 52, "#b7855d");
      r(post + 1, 2, 1, 52, "#e6b578");
    }
  }
  for (const side of [-1, 1]) {
    const cut = side < 0 ? facade.left : facade.right;
    if (!cut) continue;
    const x = side < 0 ? 0 : ctx.canvas.width - cut;
    const joint = side < 0 ? cut : ctx.canvas.width - cut;
    const y = 190 - facade.depth;
    ctx.clearRect(x, y, cut, 206 - y);
    frame(x + 2, y, cut - 4, 14, ink, wood);
    r(x + 3, y + 1, cut - 6, 3, trim);
    r(x + 3, y + 8, cut - 6, 4, "#483235");
    const half = Math.round(5*scale);
    frame(joint-half, y, 2*half, facade.depth + 14, ink, wood);
    r(joint-half+2, y+1, 2*half-4, facade.depth+11, trim);
    r(joint-half+2, y+1, 2, facade.depth+11, "#fff2cca0");
    r(joint+half-4, y+1, 3, facade.depth+11, "#51323cac");
    r(joint - 2, y + facade.depth + 12, 4, 3, "#21172599");
  }
  if (facade.inset) {
    // The public floor runs between the projecting wings up to the slider.
    const threshold = 201-facade.inset;
    ctx.clearRect(center-gap,threshold,gap*2,206-threshold);
    const postWidth = Math.round(8*scale);
    for (const x of [center-gap-postWidth,center+gap]) {
      frame(x,threshold-5,postWidth,facade.inset+6,ink,wood);
      r(x+1,threshold-4,postWidth-3,facade.inset+3,trim);
      r(x+2,threshold-3,2,facade.inset+1,"#fff3c880");
      r(x+1,threshold+8,postWidth-2,2,wood);
    }
  }
  plant(Math.round(25*scale), 80);
  plant(ctx.canvas.width-Math.round(25*scale), 80);
  ctx.restore();
}
