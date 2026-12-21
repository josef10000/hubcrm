import { affinity, lifeProfile, lifeSeed as hash } from './lifeProfile';
import {kitKey,kits} from './floorKit';
import {exhibits,isMuseum} from './museumFloor';
import {campusOf} from './campus';
import {venueOf} from './lifeFloors';
import { CommonsVisits } from "./commonsVisits";
import { isCommonsFloor } from "./commonsFloor";
import { useEffect, useState } from "react";
import type { OfficeAgent, OfficeArea, OfficeProp } from "./officeModel";

export interface OfficeLifePose {
  x: number;
  y: number;
  moving: boolean;
  label: string;
  seated: boolean;
  social: boolean;
  partner?: string;
  facing?: "up" | "down" | "left" | "right";
  stationIndex?:number;
  propId?: string;
  turn?: boolean;
  turnTime?: number;
  tray?: boolean;
}
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Decorative presence only: never changes runtime status, tasks, or event history. */
export function useOfficeLife(
  agents: OfficeAgent[],
  areas: OfficeArea[],
  props: OfficeProp[],
  enabled: boolean,
) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [enabled]);
  return planOfficeLife(agents, areas, props, enabled, now);
}

export function planOfficeLife(
  agents: OfficeAgent[],
  areas: OfficeArea[],
  props: OfficeProp[],
  enabled: boolean,
  now: number,
  visits?: CommonsVisits,
) {
  const poses = new Map<string, OfficeLifePose>();
  if (enabled && isCommonsFloor(areas)) return (visits ?? new CommonsVisits()).plan(agents, areas, props);
  visits?.clear();
  if (!enabled) return poses;
  const key=kitKey(areas);
  if(key){
    const stations=kits[key].stations;
    const taken=new Set<number>();
    // The food trucks and tables form three matching pairs. Cinema visitors
    // pick up their ticket and popcorn before settling into an available seat.
    const cycle=key==='openCinema'?90000:key==='track'?65000:32000;
    const paired=key==='trucks'?[0,1,2,3,5,4]:undefined;
    for(const a of agents.filter(a=>!a.walking && ['idle','break'].includes(a.status)).sort((a,b)=>a.id.localeCompare(b.id))){
      const seed=hash(a.id);
      const phase=(now+seed%cycle)%cycle;
      const turn=Math.floor((now+seed%cycle)/cycle);
      const first=key==='cinema'?seed%stations.length:paired ? paired[(lifeProfile(a).truck+turn)%3+(phase<14000?0:3)] :
        key==='openCinema'?phase<9000?6:phase<18000?7:(seed+turn)%6:
        key==='track'&&phase<48000?(seed+turn)%4:(seed+turn)%stations.length;
      for(let i=0;i<stations.length;i++){
        const stationIndex=(first+i)%stations.length;
        if(taken.has(stationIndex))continue;
        const station=stations[stationIndex];
        taken.add(stationIndex);
        poses.set(a.id,{...station,stationIndex,x:station.x/10,y:station.y/6.4,moving:false,social:false,seated:!!station.seated});
        break;
      }
    }
    return poses;
  }
  if(isMuseum(areas)){
    const visitors=agents.filter(a=>!a.walking && (a.status==='idle'||a.status==='break'));
    for(const [i,visitor] of visitors.entries()){
      const [x,y]=exhibits[(Math.floor(now/21000)+i*5)%exhibits.length];
      poses.set(visitor.id,{x:x/10,y:(y+56)/6.4,label:'Na galeria',moving:false,seated:false,social:false,facing:'up'});
    }
    return poses;
  }
  if (areas[0]?.openPlan && !venueOf(areas[0]) && !campusOf(areas)) {
    const spots = props
      .filter(
        (p) =>
          !p.hidden && ["pool-table", "arcade", "air-hockey", "foosball", "pouf", "sofa"].includes(p.kind),
      )
      .flatMap((p) =>
        ["pool-table", "air-hockey", "foosball"].includes(p.kind)
          ? [
              { p, side: -1 },
              { p, side: 1 },
            ]
          : [{ p, side: 0 }],
      );
    const claimed = new Set<number>();
    const round = Math.floor(now / 45000);
    for (const agent of agents
      .filter((a) => !a.walking && ["break", "idle"].includes(a.status))
      .sort((a, b) => Number(b.activity === "pool") - Number(a.activity === "pool"))) {
      const preferred =
        agent.activity === "pool"
          ? "pool-table"
          : agent.activity === "rest"
            ? "sofa"
            : ["arcade", "foosball", "arcade", "air-hockey"][(round + hash(agent.id)) % 4];
      let i = spots.findIndex(({ p }, i) => p.kind === preferred && !claimed.has(i));
      if (i < 0) i = spots.findIndex((_, i) => !claimed.has(i));
      if (i < 0) break;
      if (preferred === "arcade" && spots[i].p.kind === "arcade") {
        const machines = spots
          .map(({ p }, n) => (p.kind === "arcade" ? n : -1))
          .filter((n) => n >= 0 && !claimed.has(n));
        i = machines[(round + hash(agent.id)) % machines.length];
      }
      claimed.add(i);
      const { p, side } = spots[i];
      const seated = p.kind === "sofa" || p.kind === "pouf";
      const angle = ((p.rotation ?? 0) * Math.PI) / 180;
      const dx = side * (p.size * 0.375 + 22),
        dy = side ? 0 : p.kind === "arcade" ? p.size * 0.58 + 15 : 36;
      const cos = Math.cos(angle),
        sin = Math.sin(angle);
      const faceX = side ? -side * cos : sin,
        faceY = side ? -side * sin : -cos;
      const turn = side === 0 || (Math.floor(now / 8000) % 2 === 0 ? side === -1 : side === 1);
      poses.set(agent.id, {
        x: p.x + (dx * Math.cos(angle) - dy * Math.sin(angle)) / 10,
        y: p.y + (dx * Math.sin(angle) + dy * Math.cos(angle)) / 6.4,
        propId: p.id,
        seated,
        moving: false,
        social: false,
        turn,
        turnTime: now % 8000,
        label: seated
          ? "Descansando"
          : p.kind === "pool-table"
            ? turn
              ? "Preparando a tacada"
              : "Observando a tacada"
            : turn
              ? "Jogando"
              : "Observando a jogada",
        facing: seated
          ? "down"
          : Math.abs(faceX) > Math.abs(faceY)
            ? faceX > 0
              ? "right"
              : "left"
            : faceY > 0
              ? "down"
              : "up",
      });
    }
    return poses;
  }
  const venue = venueOf(areas[0]);
  const focus = venue && ({
    spa:'fridge',cinema:'chair',garden:'sofa',terrace:'sofa',studio:'workstation',library:'bookshelf',
  } as const)[venue];
  const available = agents
    .filter((agent) => !agent.walking && (agent.status === "idle" || agent.status === "break"))
    .sort((a, b) => a.id.localeCompare(b.id));
  // Change the pairing only after the quiet interval, so nobody leaves mid-conversation.
  const round = Math.floor(now / 135000);
  const first = round % Math.max(available.length, 1);
  const socialAgents = available.slice(first).concat(available.slice(0, first));
  // Periodically bring like-minded people together, retaining ordinary
  // rotation in other rounds to let them meet outside their usual circle.
  if (round % 3 === 2 && socialAgents.length > 2 && (!venue || venue === "terrace")) {
    const profiles = new Map(socialAgents.map(a => [a.id, lifeProfile(a)]));
    for (let i = 0; i + 2 < socialAgents.length; i += 2) {
      const profile = profiles.get(socialAgents[i].id)!;
      let best = i + 1;
      const score = (index: number) => affinity(profile, profiles.get(socialAgents[index].id)!);
      for (let j = best + 1; j < socialAgents.length; j++) {
        if (score(j) > score(best)) best = j;
      }
      [socialAgents[i + 1], socialAgents[best]] = [socialAgents[best], socialAgents[i + 1]];
    }
  }
  const lounge = areas.find((room) => room.kind === "lounge");
  const nearLounge = (point: { x: number; y: number }) =>
    !!lounge && Math.abs(point.x - lounge.x) < 14 && Math.abs(point.y - lounge.y) < 18;
  const otherRooms = areas.filter((room) => !nearLounge(room));
  const canChat = (a: OfficeAgent, b: OfficeAgent) => {
    const phase = Math.floor(now / 45000) % 3;
    return (!venue || venue === "terrace") && phase !== 2 && (phase === 1 || a.personality === "social" || b.personality === "social");
  };
  // Reserve the café before assigning independent breaks, regardless of agent order.
  let loungeVisitors = socialAgents.length >= 2 && canChat(socialAgents[0], socialAgents[1]) ? 2 : 0;
  const cafeTable = props.find((p) => !p.hidden && p.kind === "coffee-table" && nearLounge(p));
  const occupied = new Map<string, number>();
  for (const agent of [...agents].sort((a, b) => a.id.localeCompare(b.id))) {
    if (
      agent.status === "offline" ||
      agent.status === "blocked" ||
      agent.status === "review" ||
      agent.walking
    )
      continue;
    const seed = hash(agent.id);
    const period =
      (agent.personality === "active" ? 50000 : agent.personality === "calm" ? 95000 : 70000) +
      (seed % 17000);
    const cycle = Math.floor((now + (seed % period)) / period);
    const elapsed = (now + (seed % period)) % period;
    const home = areas.find((area) => area.id === agent.areaId) ?? areas[0] ?? { x: 50, y: 55 };
    const station = props.find(
      (prop) => !prop.hidden && prop.agentId === agent.id && prop.kind === "workstation",
    );
    const atDesk = agent.status === "working";
    const socialIndex = socialAgents.findIndex((item) => item.id === agent.id);
    const partner =
      socialIndex >= 0 ? socialAgents[socialIndex % 2 ? socialIndex - 1 : socialIndex + 1] : undefined;
    const social = Boolean(partner && canChat(agent, partner));
    const choices = props.filter(
      (prop) =>
        !prop.hidden &&
        (focus || loungeVisitors < 2 || !nearLounge(prop)) &&
        (focus ? prop.kind === focus : [
          "fridge",
          "coffee-table",
          "pool-table",
          "pouf",
          "sofa",
          "bookshelf",
          "kitchen-counter",
          "whiteboard",
          "chair",
        ].includes(prop.kind)) &&
        (occupied.get(prop.id) || 0) < (prop.kind === "pool-table" || prop.kind === "sofa" ? 2 : 1),
    );
    const furniture =
      !atDesk && !social && choices.length && (focus || cycle % 4 !== 0)
        ? choices[(seed + (focus ? 0 : cycle)) % choices.length]
        : undefined;
    const slot = furniture ? (occupied.get(furniture.id) ?? 0) : 0;
    if (furniture) occupied.set(furniture.id, slot + 1);
    const rooms = loungeVisitors >= 2 && otherRooms.length ? otherRooms : areas;
    const area = rooms[(seed + cycle) % Math.max(rooms.length, 1)] ?? home;
    if (!social && !atDesk && nearLounge(furniture ?? area)) loungeVisitors++;
    const item = atDesk ? station : furniture;
    const kind = furniture?.kind;
    const seated = atDesk || kind === "pouf" || kind === "sofa" || kind === "chair";
    const rotation = item?.rotation ?? 0;
    const angle = (rotation * Math.PI) / 180;
    const scaledWidth = (item?.size ?? 0) * 0.75;
    const side =
      kind === "coffee-table"
        ? (slot ? 1 : -1) * (scaledWidth / 2 + 24)
        : kind === "pool-table"
          ? (slot ? 1 : -1) * (scaledWidth / 2 + 18)
          : kind === "sofa"
            ? (slot ? 1 : -1) * Math.max(18, scaledWidth * 0.25)
            : 0;
    const offset = kind === "pool-table" || kind === "coffee-table" ? 0 : seated ? 30 : 32;
    const dx = side * Math.cos(angle) - offset * Math.sin(angle);
    const dy = side * Math.sin(angle) + offset * Math.cos(angle);
    const pair = Math.floor(socialIndex / 2);
    const socialRoom = pair === 0 && lounge ? lounge : (otherRooms[pair % otherRooms.length] ?? home);
    const table = pair === 0 && cafeTable && Math.abs(cafeTable.x - socialRoom.x) < 6 ? cafeTable : undefined;
    // Stand to either side of the table, not between the table and the doorway.
    const chatX = table?.x ?? socialRoom.x;
    const chatY = table?.y ?? socialRoom.y + 7;
    // Keep a quiet spot by the back wall, clear of the lower corridor doors.
    const byPanel = !item && !social && !atDesk && areas.length > 0 && area.y * 6.4 < 355 && cycle % 4 === 0;
    const x = byPanel
      ? area.x
      : item
        ? item.x + dx / 10
        : social
          ? chatX + (socialIndex % 2 ? 4 : -4)
          : (atDesk ? home.x : area.x) + ((seed % 3) - 1) * 7;
    const y = byPanel
      ? area.y - 5
      : item
        ? item.y + dy / 6.4
        : social
          ? chatY
          : (atDesk ? home.y : area.y) + 8;
    const facing = venue==="cinema" && seated ? "up" : byPanel
      ? "up"
      : !item
        ? undefined
        : seated && !atDesk
          ? "down"
          : Math.abs(dx) > Math.abs(dy)
            ? dx > 0
              ? "left"
              : "right"
            : dy > 0
              ? "up"
              : "down";
    // Shared world time gives the pair alternating turns despite different arrival times.
    const speaking = Math.floor(now / 3500) % 2 === socialIndex % 2 && now % 3500 < 2950;
    const label = venue && furniture ? {
        spa:"Na ducha",cinema:"Assistindo",garden:"No jardim",terrace:"No terraço",studio:"Gravando",library:"Lendo",
      }[venue] : kind==="fridge" ? "Pegando água" : byPanel
      ? "Em pausa"
      : atDesk
        ? station
          ? "Na estação"
          : "Lendo"
        : social
          ? speaking
            ? "Conversando · ambiente"
            : "Ouvindo · ambiente"
          : kind === "coffee-table" || kind === "kitchen-counter"
            ? "Pausa para café"
            : kind === "pool-table"
              ? (Math.floor(now / 8000) + slot) % 2
                ? "Observando a jogada"
                : "Preparando a tacada"
              : seated
                ? "Descansando"
                : kind === "bookshelf"
                  ? "Lendo"
                  : kind === "whiteboard"
                    ? "No quadro de ideias"
                    : "Passeando";
    poses.set(agent.id, {
      x: clamp(x, item ? 4 : 9, item ? 96 : 88),
      y: clamp(y, item || byPanel ? 17 : 31, item ? 94 : 86),
      moving: !atDesk && elapsed < 6500,
      label,
      seated: seated && !!item,
      social,
      partner: social ? partner?.id : undefined,
      facing,
      propId: item?.id,
      turnTime: now % 8000,
      turn: kind === "pool-table" ? label === "Preparando a tacada" : undefined,
    });
  }
  return poses;
}
