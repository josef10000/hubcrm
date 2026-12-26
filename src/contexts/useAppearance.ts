import { useEffect, useState } from 'react';

export const appearanceOptions = {
  background: ['gradient', 'dots', 'motion', 'photo'],
  font: ['Inter', 'system-ui', 'Georgia', 'Verdana'],
  scale: ['100%', '106%', '112%'],
  spacing: ['normal', '.015em', '.03em'],
  corners: ['14px', '18px', '24px'],
  blur: ['6px', '14px', '20px'],
  lighting: ['none', 'soft', 'normal'],
  particles: ['off', 'soft', 'normal'],
  motion: ['full', 'soft', 'off'],
  dock: ['center', 'left', 'right'],
  size: ['44px', '48px', '52px'],
  magnify: ['standard', 'none', 'soft'],
  globe: ['realistic', 'operation', 'minimal'],
  schedule: ['manual', 'clock', 'solar'],
  day: ['branco-elite', 'orange', 'blue', 'forest', 'nordic'],
  night: ['midnight', 'preto-absoluto', 'minimalist', 'forest', 'purple'],
} as const;
type Choices = typeof appearanceOptions;
export type Appearance = { [K in keyof Choices]: Choices[K][number] } & { sunrise: string; sunset: string };
export const defaultStyle: Appearance = {
  background: 'gradient', font: 'Inter', scale: '100%', spacing: 'normal', corners: '18px', blur: '14px',
  lighting: 'normal', particles: 'normal', motion: 'full', dock: 'center', size: '44px', magnify: 'standard', globe: 'realistic', schedule: 'manual',
  day: 'branco-elite', night: 'midnight', sunrise: '07:00', sunset: '19:00',
};
export function parseAppearance(value: unknown): Appearance {
  const result = { ...defaultStyle };
  if (!value || typeof value !== 'object') return result;
  const props = value as Record<string, unknown>;
  for (const key of Object.keys(appearanceOptions) as (keyof Choices)[]) {
    if ((appearanceOptions[key] as readonly unknown[]).includes(props[key])) Object.assign(result, { [key]: props[key] });
  }
  for (const key of ['sunrise', 'sunset'] as const) {
    const time = props[key];
    if (typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)) result[key] = time;
  }
  return result;
}
function readStored(key:string) {
  try { return parseAppearance(JSON.parse(localStorage.getItem(key) || localStorage.getItem('hubcrm-style') || 'null')); }
  catch { return defaultStyle; }
}

export function useAppearance(key='hubcrm-style') {
  const [active,setActive]=useState(()=>({key,style:readStored(key)}));
  if(active.key!==key)setActive({key,style:readStored(key)});
  const style=active.style;
  function setStyle(value:Appearance|((current:Appearance)=>Appearance)){
    setActive(prev=>({key,style:typeof value==='function'?value(prev.style):value}));
  }
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.hubDock = style.dock;
    root.dataset.hubMotion = style.motion;
    root.dataset.hubBackground = style.background;
    root.style.setProperty('--hub-lighting', { none: '0', soft: '.45', normal: '1' }[style.lighting]);
    root.style.setProperty('--hub-radius-panel', style.corners);
    root.style.setProperty('--hub-dock-size', style.size);
    root.style.setProperty('--hub-blur', style.blur);
    root.style.setProperty('--hub-font', style.font);
    root.style.fontSize = style.scale;
    root.style.letterSpacing = style.spacing;
    localStorage.setItem(key, JSON.stringify(style));
  }, [style,key]);
  useEffect(() => {
    localStorage.setItem('hubcrm-globe-style', style.globe);
    window.dispatchEvent(new CustomEvent('hub-globe-style', { detail: style.globe }));
  }, [style.globe]);
  return { style, setStyle };
}

// NOAA fractional-year approximation. Keep only coarse coordinates on this device.
function daylight(now: Date, latitude: number, longitude: number) {
  const day = (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 1)) / 86400000;
  const g = 2 * Math.PI * day / 365;
  const { sin, cos, tan, acos, PI } = Math;
  const eq = 229.18 * (.000075 + .001868*cos(g) - .032077*sin(g) - .014615*cos(2*g) - .040849*sin(2*g));
  const dec = .006918 - .399912*cos(g) + .070257*sin(g) - .006758*cos(2*g) + .000907*sin(2*g) - .002697*cos(3*g) + .00148*sin(3*g);
  const lat = latitude * PI / 180;
  const angle = cos(90.833 * PI / 180) / (cos(lat) * cos(dec)) - tan(lat)*tan(dec);
  const noon = 720 - 4 * longitude - eq;
  const minutes = now.getUTCHours()*60 + now.getUTCMinutes();
  return Math.abs((minutes - noon + 1980) % 1440 - 720) < 720 / PI * acos(Math.max(-1, Math.min(1, angle)));
}
export function useScheduledTheme(style: Appearance, manual: string) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (style.schedule === 'manual') return;
    const refresh = () => setNow(new Date());
    refresh();
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [style.schedule]);
  if (style.schedule === 'manual') return manual;
  const local = now.toTimeString().slice(0, 5);
  const city = localStorage.getItem('hubcrm-solar')?.split(',').map(Number);
  const isDay = style.schedule === 'solar' && city?.length === 2
    ? daylight(now, city[0], city[1])
    : style.sunrise < style.sunset ? local >= style.sunrise && local < style.sunset : local >= style.sunrise || local < style.sunset;
  return isDay ? style.day : style.night;
}
