export type Point = { x: number; y: number };
export type Listener = Point & {
  zoom: number;
  venue: string;
  outside: boolean;
  rain: boolean;
  source?: Point;
  throughWall?: boolean;
  walls?: readonly (Point & { w: number; h: number })[];
  doors?: readonly (Point & { open: number })[];
};

// Clip a source-to-camera segment against the actual wall footprints.
export function occluded(listener: Listener, source: Point) {
  function crosses(rect: Point, w: number, h: number) {
    let start = 0,
      end = 1;
    for (const axis of ['x', 'y'] as const) {
      const span = (axis === 'x' ? w : h) / 2;
      const delta = source[axis] - listener[axis],
        offset = rect[axis] - listener[axis];
      if (!delta) {
        if (Math.abs(offset) > span) return false;
        continue;
      }
      const a = (offset - span) / delta,
        b = (offset + span) / delta;
      start = Math.max(start, Math.min(a, b));
      end = Math.min(end, Math.max(a, b));
      if (start > end) return false;
    }
    return true;
  }
  return (
    !!listener.walls?.some((w) => crosses(w, w.w, w.h)) ||
    !!listener.doors?.some((d) => d.open < 0.5 && crosses(d, 80, 5))
  );
}

export function spatialMix(listener: Listener, source: Point, throughWall = false) {
  const depth = 165 / Math.max(1, listener.zoom);
  const dx = source.x - listener.x;
  const distance = Math.hypot(dx, source.y - listener.y, depth);
  return {
    pan: dx / distance,
    gain: (throughWall ? 0.35 : 1) / (1 + (distance / 215) ** 2),
    cutoff: throughWall ? 650 : Math.max(900, 15000 / (1 + (distance / 360) ** 2)),
  };
}

export function atmosphere({ venue, outside, rain }: Listener) {
  const shore = ['pool', 'river', 'lake', 'water', 'beach', 'spa'].includes(venue);
  const traffic = ['parking', 'trucks', 'station', 'metro', 'garage', 'factory', 'server', 'servers'].includes(
    venue,
  );
  return {
    cutoff: rain ? (outside ? 5100 : 920) : shore ? 1900 : traffic ? 240 : outside ? 670 : 400,
    gain: rain ? (outside ? 0.135 : 0.075) : shore ? 0.055 : traffic ? 0.09 : outside ? 0.04 : 0.018,
  };
}

// Semitones above A3, with a different pulse for each venue.
export const scores: Record<string, readonly [number, number[]] | undefined> = {
  atelier: [0.82, [0, 7, 11, 14, 16, 9, 5, 7, 2, 9, 12, 14, 11, 7, 4, 2]],
  arena: [0.29, [0, 7, 12, 14, 7, 10, 15, 19, 5, 12, 17, 21, 7, 12, 15, 10]],
  terrace: [1.12, [4, 7, 11, 14, 9, 12, 7, 5, 2, 5, 9, 12, 7, 11, 4, 2]],
  cafe: [0.57, [3, 7, 10, 14, 12, 7, 5, 0]],
  restaurant: [0.68, [0, 4, 11, 9, 7, 4, 2, 4]],
  music: [0.36, [0, 7, 12, 15, 14, 10, 7, 3]],
  studio: [0.42, [5, 12, 10, 7, 3, 0, 7, 10]],
  arcade: [0.23, [12, 19, 24, 19, 15, 22, 26, 22]],
  gym: [0.32, [-12, 0, -5, 0, -9, 3, -5, 0]],
  cinema: [1.4, [-12, -5, 0, 3, 2, -2, -5, -9]],
  openCinema: [1.1, [-5, 2, 5, 9, 12, 7, 2, 0]],
  spa: [1.8, [0, 7, 14, 12, 7, 5]],
  zen: [2, [5, 12, 17, 14, 7, 0]],
  bowling: [0.44, [0, 3, 5, 6, 7, 10, 7, 3]],
};

// Consult the civil clock only when choosing the next ambient phrase.
const localHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23',
});
const foliage = new Set(['park','garden','greenhouse','zen','terrace','lake','petpark','lookout','track','river','beach']);
const roadside = new Set(['parking','garage','metro','station','trucks','market','plaza','warehouse','helipad']);
const quietFloors = new Set(['library','cinema','nap','studio','music','spa','gym']);
const tile = new Set(['restaurant','cafe','reception','atrium','pool','gallery','garage','metro']);

// [heel, toe, gain]. The quieter second impact slides slightly on hard surfaces.
export function footsteps({venue, outside, rain}: Listener): readonly [number, number, number] {
  if (outside && rain) return [220, 2250, .16];
  if (quietFloors.has(venue)) return [138, 350, .09];
  if (tile.has(venue)) return [320, 1520, .2];
  if (foliage.has(venue)) return [160, 950, .14];
  if (outside) return [260, 1120, .18];
  return [190, 750, .2];
}

export function surroundings(view: Listener, time: number, turn: number) {
  const hour = Number(localHour.format(time));
  const night = hour < 5 || hour >= 19;
  const rush = (hour >= 7 && hour < 10) || (hour >= 17 && hour < 20);
  const {venue, outside, rain} = view;
  if (!outside && (venue === 'cafe' || venue === 'restaurant')) {
    return {sound: turn % 2 ? 'steam' : 'ceramic', gap: 6} as const;
  }
  if (venue === 'garage' || (outside && (roadside.has(venue) || (!foliage.has(venue) && (rain || turn % 2 === 0))))) {
    return {sound:'traffic', gap:rush ? 4 : night ? 12 : 7} as const;
  }
  if (rain || (!outside && venue !== 'greenhouse')) return {sound:'quiet',gap:12} as const;
  if (night) return {sound:'crickets', gap:4} as const;
  return {sound:'bird', gap:hour < 9 ? 4 : 9} as const;
}
