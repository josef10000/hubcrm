import { occluded, atmosphere, scores, spatialMix, footsteps, surroundings, type Listener, type Point } from './acoustics';
// Paired transients share the room bus and its mute/volume controls.
const accents = {
  door: [1.2,370,215,.24,true],
  cup: [3,1370,1970,.23,false],
  turnPage: [4,3100,1800,.22,true],
  checkout: [4,930,1260,.16,false],
  liftWeights: [1.1,540,390,.11,true],
  punch: [.9,125,310,.14,true],
  spin: [.7,240,320,.15,true],
  rowing: [1.8,380,620,.32,true],
  roll: [3,180,250,.65,true],
  pins: [3,890,1320,.21,true],
  hoop: [2,153,198,.18,false],
  kick: [2,109,161,.16,true],
  arcade: [3,494,659,.1,false],
  drums: [.68,118,2400,.12,true],
  keys: [1.4,330,494,.48,false],
  synth: [1.4,392,587,.39,false],
  servo: [4,460,348,.24,true],
  fridge: [6,110,185,.23,true],
  lens: [4,740,1060,.09,true],
  pet: [5,525,661,.14,false],
  dish: [3,1620,1220,.11,false],
  water: [4,860,730,.21,true],
} as const;
type Accent=keyof typeof accents;
const byObject:Record<string,Accent|undefined>={
  'coffee-table':'cup','kitchen-counter':'cup',bookshelf:'turnPage',fridge:'fridge',
  'dining-table':'dish',arcade:'arcade','air-hockey':'hoop',foosball:'kick',
  weights:'liftWeights',press:'liftWeights',pulley:'liftWeights',rower:'rowing',
  treadmill:'spin',bike:'spin',elliptical:'spin',
  servers:'servo',pets:'pet',observatory:'lens',cafe:'cup',market:'checkout',lake:'water',
};
export function objectAccent(key:string,index:number,ms:number,label:string):Accent|undefined{
  if(ms<0)return;
  if(key==='warehouse')return index<4?'checkout':'roll';
  if(key==='innovation')return index<3?'servo':undefined;
  if(key==='greenhouse')return index%2===0?'water':'turnPage';
  if(key==='arena')return 'arcade';
  if(key==='atelier')return 'turnPage';
  if(key==='bowling'){
    const phase=ms%4500;
    if(phase>=450&&phase<700)return 'roll';
    if(phase>=2750&&phase<3000)return 'pins';
    return;
  }
  if(key==='sport')return ms%3800<240 ? index<2?'hoop':'kick' : undefined;
  if(key==='music')return (['keys','drums','synth'] as const)[index];
  if(key==='punching-bag')return Math.sin(ms/165)>.92?'punch':undefined;
  if(['bakery','shop','kitchen','juice'].includes(key))return ms>=3350&&ms<3600?'checkout':undefined;
  if(label==='Lendo')return 'turnPage';
  if(label==='Pegando água'||label==='Na ducha')return 'water';
  return byObject[key];
}
export type Cue = Accent | "step" | "key" | "voice" | "lift" | "shot" | "rain" | "dry";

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
  let listener: Listener = { x:500, y:320, zoom:1, venue:'office', outside:false, rain:false };
  let beat = 0;
  let nextBeat = 0;
  let nextDrop = 0;
  let nextSceneSound = 0;
  let turn = 0;
  let voices = 0;
  // Schedule short phrases on the existing render clock. No timers survive a scene change.
  function surroundingsAt(view: Listener, now:number) {
    const {sound,gap} = surroundings(view, Date.now(), turn++);
    nextSceneSound = now + gap * (.85 + Math.random() * .45);
    if(sound === 'quiet') return;
    const side = Math.random() < .5 ? -1 : 1;
    const source = {x:view.x + side * (60 + Math.random()*95), y:view.y - 55};
    if(sound==='traffic') {
      const end = {x:view.x - side*140, y:source.y};
      // Moving tyre hiss and the falling fundamental of a passing vehicle.
      note(148,1.9,.022,0,false,source,!view.outside,102,end);
      note(view.rain ? 1330 : 680,2.2,.075,0,true,source,!view.outside,490,end);
    } else if(sound==='bird') {
      const pitch=1230+Math.random()*550;
      note(pitch,.19,.016,0,false,source,false,pitch*1.46);
      note(pitch*1.3,.24,.013,.21,false,source,false,pitch*.92);
      if(turn%3)note(pitch*.93,.22,.011,.56,false,source,false,pitch*1.23);
    } else if(sound==='crickets') {
      const pitch = 3670+Math.random()*520;
      for(const t of [0,.064,.13,.46,.53,.596])note(pitch,.051,.008,t,false,source,false,pitch*1.02);
    } else if(sound==='steam') {
      note(3200,.83,.045,0,true,source,false,1750);
      note(1850,.42,.024,.37,true,source);
    } else {
      note(1540,.18,.017,0,false,source);
      note(1930,.12,.01,.12,false,source);
    }
  }
  function listen(view: Listener) {
    const now = context.currentTime;
    if (listener.venue !== view.venue || listener.outside !== view.outside || listener.rain !== view.rain) {
      const target = atmosphere(view);
      filter.frequency.setTargetAtTime(target.cutoff, now, .45);
      rain.gain.setTargetAtTime(target.gain, now, .45);
      beat = 0;
      nextBeat = now + .25;
      nextSceneSound = now + 1.25;
    }
    listener = view;
    if (context.state !== 'running') return;
    if (now >= nextSceneSound) surroundingsAt(view,now);
    if (view.rain && now >= nextDrop) {
      nextDrop = now + .04 + Math.random() * .15;
      note(2300 + Math.random() * 4700, .09, .06, 0, true,
        {x:view.x + Math.random() * 400 - 200, y:view.y - 95}, !view.outside);
    }
    const score = scores[view.venue];
    if (!score || now < nextBeat) return;
    const [interval, melody] = score;
    // Breathe between phrases rather than playing a perpetual short loop.
    if (beat > 0 && beat % (melody.length * 2) === 0) {
      beat = 0;
      nextBeat = now + 3 + Math.random()*3;
      return;
    }
    nextBeat = now + interval;
    const source = view.source ?? {x:500,y:225};
    const hz = 220 * 2 ** (melody[beat % melody.length] / 12);
    note(hz, interval * 1.55, .034, 0, false, source, view.throughWall);
    if (beat % 4 === 0) note(hz / 2, interval * 2, .025, 0, false, source, view.throughWall);
    beat++;
  }
  const next: Partial<Record<Cue, number>> = {};

  function note(hz: number, duration: number, amplitude: number, offset = 0, noisy = false,
    position?: Point, throughWall = false, endHz = hz * .95, endPosition?:Point) {
    // Includes future syllables in the budget. Busy rooms cannot pile up synth voices.
    if(voices>=24)return;
    voices++;
    const mix = spatialMix(listener, position ?? listener, throughWall || !!position && occluded(listener,position));
    amplitude *= mix.gain;
    const start = context.currentTime + offset;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(amplitude, start + (endPosition ? duration*.47 : Math.min(0.025, duration / 6)));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    const pan = context.createStereoPanner();
    pan.pan.value = mix.pan;
    const air = context.createBiquadFilter();
    air.frequency.value = mix.cutoff;
    if(endPosition) {
      const endMix = spatialMix(listener,endPosition,throughWall);
      pan.pan.setValueAtTime(mix.pan,start);
      pan.pan.linearRampToValueAtTime(endMix.pan,start+duration);
    }
    envelope.connect(air).connect(pan).connect(bus);
    function release(source: AudioScheduledSourceNode, band?: BiquadFilterNode) {
      source.onended=()=>{
        voices--;
        source.onended=null;
        source.disconnect();
        band?.disconnect();
        envelope.disconnect();
        air.disconnect();
        pan.disconnect();
      };
    }
    if (noisy) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      const band = context.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.setValueAtTime(hz,start);
      band.frequency.linearRampToValueAtTime(endHz,start+duration);
      release(source,band);
      source.connect(band).connect(envelope);
      source.start(start, Math.random() * 2, duration);
    } else {
      const source = context.createOscillator();
      source.frequency.setValueAtTime(hz, start);
      source.frequency.linearRampToValueAtTime(endHz, start + duration);
      release(source);
      source.connect(envelope);
      source.start(start);
      source.stop(start + duration);
    }
  }
  function cue(kind: Cue, source?: Point) {
    function play(hz:number, duration:number, amplitude:number, offset=0, noisy=false) {
      note(hz,duration,amplitude,offset,noisy,source);
    }
    if (context.state !== "running") return;
    const now = context.currentTime;
    if ((next[kind] ?? 0) > now) return;
    if(kind in accents){
      const [gap,first,second,duration,noisy]=accents[kind as Accent];
      next[kind]=now+gap;
      play(first,duration,.036,0,noisy);
      play(second,duration*.68,.019,duration*.77,noisy);
      if(kind==='pins')play(780,.24,.032,.32,true);
      return;
    }
    switch (kind) {
      case "rain":
      case "dry":
        if (listener.rain !== (kind === "rain")) listen({...listener,rain:kind === "rain"});
        break;
      case "step": {
        const [heel,toe,volume] = footsteps(listener);
        next.step = now + 0.31 + Math.random()*.06;
        play(heel + Math.random() * 60, 0.15, volume, 0, true);
        play(toe, 0.08, volume*.26, 0.028, true);
        break;
      }
      case "key":
        next.key = now + 0.09 + Math.random() * 0.25;
        play(1600 + Math.random() * 1300, 0.043, 0.052, 0, true);
        play(640, 0.04, 0.009, 0.022);
        break;
      case "lift":
        next.lift = now + 2;
        play(880, 0.65, 0.045);
        play(660, 0.9, 0.19, 0.19);
        break;
      case "shot":
        next.shot = now + 1.5;
        play(1200, 0.07, 0.045);
        play(1480, 0.08, 0.033, 0.49);
        break;
      case "voice": {
        next.voice = now + 1.3 + Math.random();
        const pitch = 120 + Math.random() * 70;
        for (let i = 0; i < 4; i++) {
          const f = pitch * (0.9 + Math.random() * 0.3);
          play(f, 0.28, 0.017, i * 0.16);
          play(f * 3, 0.19, 0.006, i * 0.16);
          play(f * 5, 0.21, 0.035, i * 0.16, true);
        }
      }
    }
  }
  return { cue, gain, context, listen };
}
