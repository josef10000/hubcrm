export function clock(seconds: number) {
  const n = Number.isFinite(seconds) ? Math.floor(Math.max(seconds, 0)) : 0;
  const pad = (num: number) => String(num).padStart(2, '0');
  return (n >= 3600 ? Math.floor(n / 3600) + ':' : '') + pad(Math.floor(n / 60) % 60) + ':' + pad(n % 60);
}
export function resumeAt(time: number, duration: number) {
  return Number.isFinite(time) && time > 0 && time < duration - Math.min(duration * 0.05, 3) ? time : 0;
}
export function lines(text: string) {
  const out: { time: number; text: string }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const stamp = /\[(\d{1,3}):([0-5]\d(?:[.,]\d{1,3})?)\]/g;
    const lyric = raw.replace(stamp, '').trim();
    if (lyric)
      for (const match of raw.matchAll(stamp)) {
        out.push({ time: Number(match[1]) * 60 + Number(match[2].replace(',', '.')), text: lyric });
      }
  }
  return out.sort((a, b) => a.time - b.time);
}
export function activeLine(list: { time: number }[], position: number) {
  let i = 0,
    hi = list.length;
  while (i < hi) {
    const mid = Math.floor((i + hi) / 2);
    if (list[mid].time <= position) i = mid + 1;
    else hi = mid;
  }
  return i - 1;
}
