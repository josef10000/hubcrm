export const bands = [
  ['Graves', 110],
  ['Médios', 1000],
  ['Agudos', 5500],
] as const;
// Only create the audio graph on a direct interaction. A remote resource without
// CORS becomes silent when attached to Web Audio, so keep it on its native path.
export function attach(el: HTMLMediaElement) {
  const ctx = new AudioContext();
  try {
    const filters = bands.map(([, frequency], index) => {
      const filter = ctx.createBiquadFilter();
      filter.type = (['lowshelf', 'peaking', 'highshelf'] as const)[index];
      filter.frequency.value = frequency;
      filter.Q.value = 0.8;
      return filter;
    });
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 4;
    const bypass = ctx.createGain();
    const compressed = ctx.createGain();
    compressed.gain.value = 0;
    const tail = filters.reduce((prev, next) => {
      prev.connect(next);
      return next;
    });
    tail.connect(bypass).connect(ctx.destination);
    tail.connect(limiter).connect(compressed).connect(ctx.destination);
    ctx.createMediaElementSource(el).connect(filters[0]);
    return {
      wake: () => ctx.resume(),
      dispose: () => ctx.close(),
      set(gains: number[], level: boolean) {
        filters.forEach((f, i) => f.gain.setTargetAtTime(gains[i], ctx.currentTime, 0.02));
        bypass.gain.setTargetAtTime(level ? 0 : 1, ctx.currentTime, 0.02);
        compressed.gain.setTargetAtTime(level ? 1 : 0, ctx.currentTime, 0.02);
      },
    };
  } catch (e) {
    void ctx.close();
    throw e;
  }
}
