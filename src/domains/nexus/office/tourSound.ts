import {createContext,useEffect,useRef,useState} from 'react';
import {soundscape,type Cue} from './phaser/soundscape';

export const TourAudio=createContext<((cue:Cue)=>void)|undefined>(undefined);
export function useTourAudio(active:boolean,city:boolean,rain:boolean){
  const audio=useRef<ReturnType<typeof soundscape>|null>(null);
  const [sound,setSound]=useState(false);
  function stop(){
    const player=audio.current;
    audio.current=null;
    if(player)void player.context.close();
  }
  function toggle(){
    if(audio.current){stop();setSound(false);return;}
    try {
      const level=Number(localStorage.getItem('hub-office-volume')??35);
      const player=soundscape(level>0&&level<=100?level:35);
      audio.current=player;
      setSound(true);
      void player.context.resume().catch(()=>{if(audio.current===player){stop();setSound(false);}});
    }catch{stop();setSound(false);}
  }
  useEffect(()=>{
    if(!active){stop();setSound(false);return;}
    const visibility=()=>{
      const ctx=audio.current?.context;
      if(ctx)void(document.hidden?ctx.suspend():ctx.resume());
    };
    document.addEventListener('visibilitychange',visibility);
    return ()=>{stop();document.removeEventListener('visibilitychange',visibility);};
  },[active]);
  useEffect(()=>{
    if(!city||!sound||!active)return;
    audio.current?.cue(rain?'rain':'dry');
    const timer=setInterval(()=>audio.current?.cue(Math.random()<.4?'voice':'step'),2300);
    return ()=>clearInterval(timer);
  },[city,sound,rain,active]);
  return {sound,toggle,cue:audio.current?.cue};
}
