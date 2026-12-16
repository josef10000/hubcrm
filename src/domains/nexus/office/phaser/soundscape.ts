export type Cue = "step" | "key" | "voice" | "lift" | "shot" | "rain" | "dry";

// One small synth per audible scene. All guests share the same rate limits.
export function soundscape(level: number) {
  const context = new AudioContext();
  const bus = context.createGain();
  bus.connect(context.destination);
  const gain = (percent: number) => bus.gain.setTargetAtTime(percent / 100, context.currentTime, 0.025);
  bus.gain.value = level / 100;
  const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const bed = context.createBufferSource();
  bed.buffer = buffer;
  bed.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 450;
  const rain = context.createGain();
  rain.gain.value = 0.03;
  bed.connect(filter).connect(rain).connect(bus);
  bed.start();
  let wet = false;
  const next: Partial<Record<Cue, number>> = {};

  function note(hz: number, duration: number, amplitude: number, offset = 0, noisy = false) {
    const start = context.currentTime + offset;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(amplitude, start + Math.min(0.025, duration / 6));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    envelope.connect(bus);
    if (noisy) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      const band = context.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = hz;
      source.connect(band).connect(envelope);
      source.start(start, Math.random() * 2, duration);
    } else {
      const source = context.createOscillator();
      source.frequency.setValueAtTime(hz, start);
      source.frequency.linearRampToValueAtTime(hz * 0.95, start + duration);
      source.connect(envelope);
      source.start(start);
      source.stop(start + duration);
    }
  }
  function cue(kind: Cue) {
    if (context.state !== "running") return;
    const now = context.currentTime;
    if ((next[kind] ?? 0) > now) return;
    switch (kind) {
      case "rain":
      case "dry":
        if (wet === (kind === "rain")) return;
        wet = kind === "rain";
        filter.frequency.setTargetAtTime(wet ? 3400 : 450, now, 0.5);
        rain.gain.setTargetAtTime(wet ? 0.145 : 0.03, now, 0.5);
        break;
      case "step":
        next.step = now + 0.34;
        note(190 + Math.random() * 60, 0.15, 0.29, 0, true);
        note(750, 0.08, 0.06, 0.02, true);
        break;
      case "key":
        next.key = now + 0.09 + Math.random() * 0.25;
        note(1600 + Math.random() * 1300, 0.043, 0.052, 0, true);
        note(640, 0.04, 0.009, 0.022);
        break;
      case "lift":
        next.lift = now + 2;
        note(880, 0.65, 0.045);
        note(660, 0.9, 0.19, 0.19);
        break;
      case "shot":
        next.shot = now + 1.5;
        note(1200, 0.07, 0.045);
        note(1480, 0.08, 0.033, 0.49);
        break;
      case "voice": {
        next.voice = now + 1.3 + Math.random();
        const pitch = 120 + Math.random() * 70;
        for (let i = 0; i < 4; i++) {
          const f = pitch * (0.9 + Math.random() * 0.3);
          note(f, 0.28, 0.017, i * 0.16);
          note(f * 3, 0.19, 0.006, i * 0.16);
          note(f * 5, 0.21, 0.035, i * 0.16, true);
        }
      }
    }
  }
  return { cue, gain, context };
}
