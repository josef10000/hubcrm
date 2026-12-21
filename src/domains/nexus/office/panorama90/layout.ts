import type { Conditions } from '../phaser/sky';
const rows = [
  'lookout observatory park water water garden hotel water water',
  'park school library museum theater studio openCinema restaurant beach',
  'garden hospital lab tech server cinema cafe arcade pool',
  'water zen office bank plaza park bowling gym sport',
  'water pets market cafe hq plaza restaurant mall track',
  'beach trucks studio garden plaza bank hotel parking park',
  'river river river river river river river river water',
  'water restaurant parking market office garage lab warehouse factory',
  'water water lake trucks garden station parking water park',
];
export const lots = rows
  .flatMap((row, i) =>
    row.split(' ').map((kind, j) => ({
      kind,
      x: (i - j) * 100,
      y: (i + j - 8) * 51,
      seed: i * 9 + j,
    })),
  )
  .sort((a, b) => a.y - b.y);
export const parks = new Set(
  'lookout observatory park zen lake garden openCinema beach pool sport plaza pets track trucks parking'.split(
    ' ',
  ),
);
export const expansion = [30, 45, 65, 69, 75, 80];
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export function localLight(now: number, weather?: Conditions) {
  const [h, m] = clock.format(now).split(':').map(Number);
  const hour = h + m / 60;
  const sun = weather && now - weather.updated < 1800000;
  const edge = sun
    ? Math.min(now - weather.sunrise, weather.sunset - now) / 3600000
    : Math.min(hour - 6, 18 - hour);
  return {
    hour,
    night: Math.round(12 * Math.max(0, Math.min(1, 0.48 - edge))) / 12,
    gold: Math.max(0, 1 - Math.abs(edge - 0.18)),
  };
}
export const containsTower = (x: number, y: number, level: number) =>
  Math.abs(x) < 48 && y < 28 && y > -146 - 9 * level;
