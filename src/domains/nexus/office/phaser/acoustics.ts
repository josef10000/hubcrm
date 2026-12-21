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
