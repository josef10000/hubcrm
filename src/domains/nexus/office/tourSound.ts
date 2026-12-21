import {createContext, useEffect, useRef, useState} from 'react';
import {soundscape} from './phaser/soundscape';

const key = 'hub-office-volume';
export const TourAudio = createContext<ReturnType<typeof useTourAudio> | null>(null);

// One user gesture enables a single mixer across the map, tour and panorama.
export function useTourAudio(){
  const audio = useRef<ReturnType<typeof soundscape> | null>(null);
  const [level, setLevel] = useState(() => {
    try {
      const value = Number(localStorage.getItem(key) ?? 35);
      if (value >= 0 && value <= 100) return value;
    } catch { /* Session only */ }
    return 35;
  });
  const [sound,setSound] = useState(false);
  const [failed,setFailed] = useState(false);
  function volume(value: number) {
    audio.current?.gain(value);
    setLevel(value);
    try { localStorage.setItem(key, String(value)); } catch { /* Session only */ }
  }
  function stop(){
    const player = audio.current;
    audio.current = null;
    if (player) void player.context.close();
  }
  function toggle(){
    setFailed(false);
    if(audio.current){stop();setSound(false);return;}
    try {
      const player = soundscape(level);
      audio.current = player;
      setSound(true);
      void player.context.resume().catch(()=>{
        if(audio.current===player){stop();setSound(false);setFailed(true);}
      });
    }catch{stop();setSound(false);setFailed(true);}
  }
  useEffect(()=>{
    const visibility=()=>{
      const ctx=audio.current?.context;
      if(ctx) void (document.hidden ? ctx.suspend() : ctx.resume());
    };
    document.addEventListener('visibilitychange',visibility);
    return ()=>{stop();document.removeEventListener('visibilitychange',visibility);};
  },[]);
  return { sound, toggle, level, volume, failed, mixer: audio };
}
