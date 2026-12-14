import type Phaser from "phaser";
import type { OfficeSceneState } from "./sceneTypes";

export function drawHall(ctx: CanvasRenderingContext2D, state: OfficeSceneState) {
  const width = ctx.canvas.width, stretch = width / 1000;
  const night = state.lighting === "night",
    dusk = state.lighting === "evening";
  function block(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  block("#664c41", 0, 0, width, 640);
  for (let y = 74; y < 640; y += 14)
    for (let x = -56; x < width; x += 112) {
      const offset = (y - 74) % 28 ? 56 : 0;
      block(state.floorColor, x + offset, y, 111, 13);
      block("rgba(58,38,31," + (0.26 + 0.05 * Math.sin(y + x)) + ")", x + offset, y, 111, 13);
      block("#ffffff0c", x + offset, y, 111, 1);
      block("#ffffff09", x + offset, y, 1, 13);
    }
  // Continuous runner with a stitched brass border.
  for (const y of [327, 605]) {
    block("#222330", 0, y - 24, width, 50);
    block("#334b50", 0, y - 21, width, 43);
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
  const sky = ctx.createLinearGradient(0, 0, 0, 65);
  sky.addColorStop(0, night ? "#131d40" : dusk ? "#715580" : "#7eb5c8");
  sky.addColorStop(1, night ? "#53557a" : dusk ? "#fab475" : "#ffe6bb");
  ctx.fillStyle = sky;
  ctx.fillRect(8, 5, width - 16, 59);
  for (let layer = 0; layer < 2; layer++) {
    for (let x = 8; x < width - 10; x += layer ? 32 : 21) {
      const height = 10 + Math.round((layer ? 24 : 39) * Math.abs(Math.sin(x * 32.3)));
      const shade = night ? ["#373c60", "#202740"] : dusk ? ["#956c7a", "#594d63"] : ["#87a7ad", "#546d7a"];
      block(shade[layer], x, 64 - height, layer ? 30 : 19, height);
      block(shade[layer], x + 5, 61 - height, 8, 3);
      for (let i = 4; i < height; i += 6)
        for (let j = 3; j < (layer ? 28 : 16); j += 6)
          if ((x + j * 3 + i * 7) % 13 < 7) block(night || dusk ? "#ffd990" : "#bad5d3", x + j, 64 - i, 3, 3);
    }
  }
  for (let x = 0; x < width; x += 100) {
    block("#ffffff1f", x + 7, 5, 27, 59);
    block("#23323e", x, 0, 7, 66);
    block("#577078", x + 6, 5, 2, 59);
  }
  block("#ac815a", 0, 64, width, 4);
  block("#5d4537", 0, 68, width, 6);
  for (const x of [330 * stretch, 670 * stretch]) {
    block("#342731", x - 25, 0, 50, 74);
    for (let i = -23; i < 24; i += 6) block("#745140", x + i, 0, 3, 68);
    block("#28232a", x - 5, 24, 10, 22);
    block("#ffd68b", x - 8, 28, 16, 12);
    const light = ctx.createRadialGradient(x, 34, 2, x, 34, 44);
    light.addColorStop(0, "#ffd38199");
    light.addColorStop(1, "#ffd38100");
    ctx.fillStyle = light;
    ctx.fillRect(x - 44, 0, 88, 78);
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
  rain: boolean,
  stretch: number,
) {
  g.clear();
  const clock = new Date(),
    t = state.reducedMotion ? 0 : time;
  for (const [i, h] of [
    clock.getHours() / 12 + clock.getMinutes() / 720,
    clock.getMinutes() / 60,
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
  if (rain) {
    g.lineStyle(1, 0xc8eeff, 0.62);
    for (let i = 0; i < 118 * stretch; i++) {
      const x = ((i * 137) % (1000 * stretch - 20)) + 10,
        y = 6 + ((i * 29 + t * 0.055) % 49);
      if (x % 100 > 9 && Math.abs(x - 330 * stretch) > 28 && Math.abs(x - 670 * stretch) > 28) g.lineBetween(x, y, x - 2, y + 7);
    }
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
