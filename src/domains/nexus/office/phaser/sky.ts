export interface Conditions {
  sunrise: number;
  sunset: number;
  rain: boolean;
  fog?: boolean;
  storm?: boolean;
  clouds: number;
  updated: number;
  temperature?: number;
  windSpeed?: number;
  windDirection?: number;
  rainRate?: number;
  wetUntil?: number;
}
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => {
  const v = clamp(n);
  return v * v * (3 - 2 * v);
};

export function weatherDynamics(weather:Conditions | undefined, now:number){
  const wind=clamp((weather?.windSpeed ?? 6)/45);
  // Meteorological direction describes where the wind comes from.
  const drift=-Math.sin((weather?.windDirection ?? 270)*Math.PI/180)*wind;
  const showers=weather?.rain ? clamp(Math.sqrt((weather.rainRate ?? 1)/10)) : 0;
  const wetness=weather?.rain ? 1 : clamp(((weather?.wetUntil ?? 0)-now)/(30*60000));
  return {wind,drift,showers,wetness};
}

export function sunlight(now: number, mode: string, weather?: Conditions) {
  // Carapicuíba fallback when the solar service is temporarily unavailable.
  const midnight=Math.floor((now-10800000)/86400000)*86400000+10800000;
  const dawn=weather?.sunrise??midnight+6*3600000;
  const dusk=weather?.sunset??midnight+18.5*3600000;
  const manual: Record<string, number> = { morning: 0.038, day: 0.47, evening: 0.995, night: 1.45 };
  const progress = manual[mode] ?? (now - dawn) / (dusk - dawn);
  const edge = Math.min(progress, 1 - progress);
  const daylight = smooth((edge + 0.075) / 0.18);
  const gold = 1 - smooth(Math.abs(edge) / 0.135);
  const angle = clamp(progress);
  const length = 86400000 - (dusk - dawn);
  const moon = mode === "night" ? 0.37 : clamp((now - dusk + (now < dawn ? 86400000 : 0)) / length);
  return { ...weatherDynamics(weather,now), daylight, gold, angle, moon, fog: weather?.fog, storm: weather?.storm, shadow: Math.cos(angle * Math.PI) };
}

const blend = (a: number, b: number, t: number) => {
  const channel = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return "rgb(" + channel(16) + "," + channel(8) + "," + channel(0) + ")";
};
const hash = (n: number) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;

// A single panoramic strip. Each window reveals the corresponding slice of this same image.
export function paintSky(
  ctx: CanvasRenderingContext2D,
  light: ReturnType<typeof sunlight>,
  now: number,
  rain: boolean,
  cover: number,
  reduced: boolean,
  glazed = true,
  skyline = true,
) {
  const { daylight: day, gold, angle, moon } = light;
  const w = ctx.canvas.width;
  const t = reduced ? 0 : now % 3600000;
  const sky = ctx.createLinearGradient(0, 0, 0, 60);
  sky.addColorStop(0, blend(0x0b1537, 0x62b6db, day));
  sky.addColorStop(1, blend(0x795b87, 0xffebbf, day));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, 60);
  const glow = ctx.createLinearGradient(0, 0, 0, 45);
  glow.addColorStop(0, "#ae6585");
  glow.addColorStop(1, "#ffac59");
  ctx.globalAlpha = gold * 0.88;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, 60);
  ctx.fillStyle = "#fffcec";
  for (let i = 1; i < 115; i++) {
    ctx.globalAlpha = (1 - day) * (0.6 + 0.36 * Math.sin((t * Math.PI) / 1800 + i));
    ctx.fillRect(Math.floor(hash(i) * w), Math.floor(hash(i + 555) * 38), i % 9 ? 1 : 2, 1);
  }
  const lunar = day < 0.18;
  const phase = lunar ? moon : angle;
  const x = Math.round((0.065 + phase * 0.85) * w),
    y = Math.round(28 - 18 * Math.sin(phase * Math.PI));
  ctx.globalAlpha = lunar ? 1 - day : clamp(day * 2);
  const halo = ctx.createRadialGradient(x, y, 2, x, y, 28);
  halo.addColorStop(0, lunar ? "#bccfffbe" : "#fff6b3ee");
  halo.addColorStop(1, "#fff1ad00");
  ctx.fillStyle = halo;
  ctx.fillRect(x - 28, y - 28, 56, 56);
  ctx.fillStyle = lunar ? "#ebefff" : "#fff6c5";
  for (let dy = -6; dy <= 6; dy++) {
    const half = Math.round(Math.sqrt(36 - dy * dy));
    ctx.fillRect(x - half, y + dy, lunar ? Math.max(1, half + 2) : half * 2 + 1, 1);
  }
  ctx.globalAlpha = 1;
  const clouds = rain ? 1 : cover;
  ctx.fillStyle = blend(0x243451, 0x788c9e, day);
  ctx.globalAlpha = clouds * 0.6;
  ctx.fillRect(0, 0, w, 60);
  for (let i = 0; i < 8 + clouds * 24; i++) {
    const direction = light.drift < 0 ? -1 : 1;
    const speed = direction*(i%2?1:1.5)*(3+Math.round(light.wind*24));
    const left = Math.floor(((hash(i + 22) + 64 + t*speed/3600000) % 1) * (w + 110)) - 100;
    const top = Math.floor(hash(300 + i) * 23) + 3;
    ctx.globalAlpha = 0.23 + clouds * 0.29;
    ctx.fillStyle = blend(0x4c5175, rain ? 0xb3c1c9 : 0xfff5e8, day);
    ctx.fillRect(left, top + 5, 76, 3);
    ctx.fillRect(left + 12, top + 2, 43, 3);
    ctx.fillRect(left + 20, top, 21, 2);
  }
  ctx.globalAlpha = 1;
  if (light.storm && !reduced) {
    // A soft, local glow behind the distant skyline, timed identically in all windows.
    const interval = 23800;
    const age = now % interval;
    if (age < 1150) {
      const at = Math.floor(w * (.1 + hash(Math.floor(now / interval)) * .8));
      const flash = ctx.createRadialGradient(at, 12, 2, at, 12, 118);
      flash.addColorStop(0, "#e5edff");
      flash.addColorStop(1, "#b1ceff00");
      ctx.globalAlpha = Math.sin(age * Math.PI / 1150) * .52;
      ctx.fillStyle = flash;
      ctx.fillRect(at - 120, 0, 240, 60);
      ctx.fillStyle = "#fffaff";
      for(let i=0; i<35; i++) ctx.fillRect(at + (i < 15 ? -i : 12-i), i, 2, 1);
      ctx.globalAlpha = 1;
    }
  }
  if (!rain && !light.storm && day>.25) {
    ctx.fillStyle = blend(0x191e40, 0x3e515d, day);
    for (let i=0; i<8; i++) {
      const bx=Math.floor(((t/72000 + .22 + (i>4?.45:0))%1)*(w+100))-48 + (i%5)*10;
      const by=10 + 2*Math.abs((i%5)-2) + Math.round(3*Math.sin(t/2100+i/4));
      const flap=Math.round(Math.sin(t/265+i*1.3));
      ctx.fillRect(bx,by,2,1);
      for (const dir of [-1,1]) ctx.fillRect(bx+(dir===1?2:-2),by+flap,2,1);
    }
  }
  if(!skyline)return;
  for (let layer = 0; layer < 2; layer++) {
    if (layer===1 && light.fog) {
      ctx.fillStyle=blend(0x546a86,0xc3d4d6,day);
      ctx.globalAlpha=.56;
      ctx.fillRect(0,0,w,60);
      ctx.globalAlpha=1;
    }
    const width = layer ? 30 : 20;
    const shade = layer ? blend(0x172440, 0x486775, day) : blend(0x353959, 0x849ca7, day);
    for (let i = 0; i * width < w; i++) {
      const left = i * width,
        h = 10 + Math.floor(hash(i + layer * 200) * (layer ? 20 : 30));
      ctx.fillStyle = shade;
      ctx.fillRect(left, 60 - h, width, h);
      ctx.fillRect(left + 5, 57 - h, 7, 3);
      ctx.fillStyle = "#ffffff16";
      ctx.fillRect(left, 60 - h, 3, h);
      for (let j = 4; j < h - 2; j += 6)
        for (let k = 4; k < width - 2; k += 6) {
          const id = i * 41 + j * 7 + k + layer * 900;
          const threshold = hash(id);
          ctx.fillStyle =
            threshold < 0.67 * (1 - day) + 0.08 * clouds
              ? id % 3
                ? "#ffcf83"
                : "#ffecba"
              : day > 0.6
                ? "#d6f6fa73"
                : "#a8b3e52b";
          ctx.fillRect(left + k, 60 - h + j, 3, 3);
        }
    }
  }
  if (light.fog) {
    const haze=ctx.createLinearGradient(0,0,0,60);
    haze.addColorStop(0,"#bcd7eb00");
    haze.addColorStop(.75,day>.4?"#cfdae18c":"#8495ac73");
    haze.addColorStop(1,"#acc1cd38");
    ctx.fillStyle=haze;
    ctx.fillRect(0,0,w,60);
  }
  // Pedestrians and their umbrellas stay behind the barrier, above the traffic lanes.
  ctx.fillStyle=blend(0x293957,0x8d9fa3,day);
  ctx.fillRect(0,51,w,2);
  for (let i=0; i<18; i++) {
    const dir=i%2?1:-1;
    const px=Math.floor(((hash(i+87)+dir*t/300000+13)%1)*(w+14))-7;
    const step=Math.sin(t/230+i)>.2;
    ctx.fillStyle="#263347";
    ctx.fillRect(px,46,2,2);
    ctx.fillRect(px-(step?1:0),49,1,2);
    ctx.fillRect(px+1,49,1,2);
    ctx.fillStyle=["#ebd7aa","#c77961","#74b2c7"][i%3];
    ctx.fillRect(px,48,2,2);
    if(rain){
      ctx.fillRect(px-2,45,6,1);ctx.fillRect(px-1,44,4,1);
    }
  }
  // A raised avenue runs through the near skyline. Every pane samples the same traffic.
  ctx.fillStyle = blend(0x0d1730, 0x364f65, day);
  ctx.fillRect(0, 53, w, 7);
  ctx.fillStyle = blend(0x5b6e84, 0xb0b7b6, day);
  ctx.fillRect(0, 53, w, 1);
  for (let x = 3; x < w; x += 14) ctx.fillRect(x, 57, 6, 1);
  for (let i = 0; i < 15; i++) {
    const side = i % 2 ? 1 : -1;
    const progress = (hash(113 + i) + (t * (i % 2 ? 60 : 80)) / 3600000) % 1;
    const cx = Math.round((side > 0 ? progress : 1 - progress) * (w + 32)) - 16;
    const cy = side > 0 ? 56 : 59;
    ctx.fillStyle = ["#779eb4", "#c57156", "#e6d6ae", "#84bbc1"][i % 4];
    ctx.fillRect(cx - 4, cy - 2, 9, 2);
    ctx.fillRect(cx - 2, cy - 4, 5, 2);
    ctx.fillStyle = "#243653";
    ctx.fillRect(cx - 1, cy - 3, 3, 1);
    ctx.fillStyle = "#f88b70";
    ctx.fillRect(cx - side * 4, cy - 1, 1, 1);
    ctx.fillStyle = "#fff2b9";
    ctx.fillRect(cx + side * 4, cy - 2, 2, 1);
    ctx.globalAlpha = (1 - day) * 0.48;
    ctx.fillRect(cx + side * 5, cy - 1, side * 6, 1);
    ctx.globalAlpha = 1;
  }
  for (let x = 34; x < w; x += 71) {
    ctx.fillStyle = "#283c55";
    ctx.fillRect(x, 45, 1, 14);
    ctx.fillRect(x - 3, 45, 7, 1);
    ctx.fillStyle = blend(0xffdb85,0xbed1d1,smooth((day-.17)/.6));
    ctx.fillRect(x - 3, 46, 7, 1);
    ctx.fillStyle = "#ffdc8d35";
    ctx.globalAlpha = 1-smooth((day-.17)/.6);
    ctx.fillRect(x - 5, 45, 11, 5);
    ctx.globalAlpha = 1;
  }
  if (rain) {
    ctx.fillStyle = "#c2e6ff93";
    for (let i = 0; i < 50+light.showers*240; i++) {
      const x = Math.floor(hash(i + 410) * w),
        y = Math.floor((hash(i + 800) * 68 + t * (0.05+light.showers*.06)) % 68) - 8;
      ctx.fillRect(x, y, 1, 4);
      ctx.fillRect(x + Math.round(3*light.drift), y + 4, 1, 4);
    }
  }
  if(!glazed)return;
  // One glass layer shared by the office windows. Glare tracks sun angle, not the frame rate.
  ctx.save();
  for (let x=0; x<w+80; x+=126) {
    const sx=x+Math.round(light.shadow*28);
    ctx.fillStyle=gold>.5?"#ffdfa7":"#edfaff";
    ctx.globalAlpha=.04+day*.06+gold*.04;
    ctx.beginPath();
    ctx.moveTo(sx,0);ctx.lineTo(sx+36,0);
    ctx.lineTo(sx+4,60);ctx.lineTo(sx-32,60);
    ctx.fill();
    ctx.fillStyle="#ffdf9f";
    ctx.globalAlpha=(1-day)*.22;
    ctx.fillRect(x+14,12,40,3);
    ctx.fillRect(x+18,15,32,1);
  }
  ctx.restore();
}
