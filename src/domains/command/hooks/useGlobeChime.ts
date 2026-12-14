import { useEffect, useRef, useState } from 'react';

function chime(context: AudioContext) {
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  const t = context.currentTime;
  oscillator.frequency.setValueAtTime(659, t);
  oscillator.frequency.setValueAtTime(988, t + .09);
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(.045, t + .015);
  volume.gain.exponentialRampToValueAtTime(.0001, t + .5);
  oscillator.connect(volume).connect(context.destination);
  oscillator.start(t);
  oscillator.stop(t + .52);
}

export function useGlobeChime(id: string | undefined, masked: boolean) {
  const context = useRef<AudioContext | null>(null);
  const [sound, setSound] = useState(false);
  const lastId = useRef(id);
  useEffect(() => {
    if (id && lastId.current !== id && !masked && context.current && !document.hidden) chime(context.current);
    lastId.current = id;
  }, [id, masked]);
  useEffect(() => () => {
    void context.current?.close();
    context.current = null;
  }, []);
  function toggleSound() {
    if (context.current) {
      void context.current.close();
      context.current = null;
      setSound(false);
    } else if (typeof AudioContext !== 'undefined') {
      const audio = new AudioContext();
      context.current = audio;
      setSound(true);
      chime(audio);
    }
  }
  return { sound, toggleSound };
}
