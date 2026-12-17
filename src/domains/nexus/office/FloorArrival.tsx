import { useRef, useEffect, useState } from 'react';
import type { OfficeFloor } from './officeModel';
import './FloorArrival.css';

export function FloorArrival({floor,relaxed}:{floor:OfficeFloor;relaxed:boolean}) {
  const previous=useRef(floor.id);
  const [arrival,setArrival]=useState('');
  useEffect(()=>{
    if(previous.current===floor.id){setArrival('');return;}
    previous.current=floor.id;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    setArrival(floor.id);
    const timer=window.setTimeout(()=>setArrival(''),relaxed?1250:700);
    return ()=>window.clearTimeout(timer);
  },[floor.id,relaxed]);
  if(arrival!==floor.id)return null;
  return <div key={arrival} aria-hidden="true" className={relaxed?'tour-arrival tour-arrival-calm':'tour-arrival'}>
    <i/><i/>
    {!relaxed&&<span>{floor.name}</span>}
  </div>;
}
