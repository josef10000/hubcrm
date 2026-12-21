// Opposing avenues share a brief all-red clearance after amber.
export const cycle = 12;
export const half = cycle / 2;
export const travel = 5;
export function lane(t: number, reverseAxis: boolean) {
  const elapsed = t + (reverseAxis ? half : 0);
  const phase = elapsed % cycle;
  const q = Math.min(1, phase / travel);
  return {
    signal: phase < travel ? 'green' : phase < 5.7 ? 'amber' : 'red',
    blocks: Math.floor(elapsed / cycle) + q * q * (3 - 2 * q),
  };
}

export function crossing(t: number, reverseAxis: boolean) {
  const phase = (t + (reverseAxis ? half : 0)) % (2 * cycle);
  const fraction = Math.min(1, Math.max(0, ((phase % cycle) - 6.5) / 4.6));
  return {
    walking: fraction > 0 && fraction < 1,
    progress: phase < cycle ? fraction : 1 - fraction,
  };
}

export function activity(hour: number) {
  const peak = (hour >= 7 && hour < 10) || (hour >= 17 && hour < 20);
  const quiet = hour < 6 || hour >= 23;
  return { peak, quiet, buses: peak ? 3 : quiet ? 1 : 2 };
}
