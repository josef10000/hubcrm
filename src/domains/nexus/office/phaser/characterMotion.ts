import type { Expression, Facing, Gesture, Pose } from "../../officeArt/art/api";
import type { OfficeAgent } from "../officeModel";

export function heading(dx: number, dy: number): Facing {
  const horizontal = dx > 0 ? "right" : "left";
  const vertical = dy > 0 ? "down" : "up";
  if (Math.abs(dx) < Math.abs(dy) * 0.4) return vertical;
  if (Math.abs(dy) < Math.abs(dx) * 0.4) return horizontal;
  return `${vertical}-${horizontal}`;
}

export function manner(
  agent: OfficeAgent,
  pose: Pose,
  time: number,
  still: boolean,
  looking: boolean,
  celebrating: boolean,
) {
  const phase = time + agent.look * 593 + agent.id.length * 317;
  const subtle = agent.appearance?.gesture === "subtle";
  const cycle = phase % (subtle ? 23500 : agent.appearance?.gesture === "lively" ? 8200 : 14300);
  let expression: Expression = "neutral";
  let gesture: Gesture | undefined;
  if (agent.status === "blocked") expression = cycle < 1100 ? "sad" : "worried";
  else if (agent.status === "offline" || pose === "sleep") expression = "sleepy";
  else if (celebrating || pose === "cheer") expression = cycle % 1500 < 750 ? "proud" : "laughing";
  else if (agent.status === "review" || pose === "read") expression = "curious";
  else if (pose === "type" || pose === "use") expression = "focused";
  else if (pose === "play" || pose === "game") expression = cycle % 3000 < 500 ? "surprised" : "focused";
  else if (pose === "talk" || pose === "drink" || pose === "raise_hand") expression = "happy";
  else if (pose === "laugh") expression = "laughing";
  else if (pose === "sulk") expression = "angry";
  if (!still) {
    if (phase % (3250 + (agent.look % 7) * 205) < 125 && pose !== "sleep") expression = "blink";
    if (pose === "type" && agent.status === "working" && (time + agent.look * 619) % 8600 > 7190) {
      if (expression !== "blink") expression = "curious";
    }
    if (pose === "stand") {
      if (looking) gesture = agent.look % 2 < 1 ? "lookLeft" : "lookRight";
      else if (cycle < 850) gesture = "lookLeft";
      else if (cycle < 1460) gesture = "lookRight";
      else if (cycle < 3450 && !subtle) gesture = "pockets";
      else if (cycle > 5290 && cycle < 6950 && !subtle) gesture = "fold";
      else if (cycle > 7200 && cycle < 7800) gesture = "glasses";
      else gesture = "breathe";
    }
  }
  return { expression, gesture };
}

type Walker = {
  point: { x: number; y: number };
  route: readonly { x: number; y: number }[];
  agent: OfficeAgent;
};

// Match strides only on the shared leg of a social trip. Each destination,
// route and collision check stays independent when the two paths fork.
export function companionPace(me: Walker, companion: Walker) {
  const a = me.route[0], b = companion.route[0];
  if (!a || !b || me.agent.walking || companion.agent.walking ||
      !["idle", "break"].includes(me.agent.status) ||
      !["idle", "break"].includes(companion.agent.status)) return 1;
  const x = me.point.x - companion.point.x, y = me.point.y - companion.point.y;
  const gap = Math.hypot(x,y);
  if (gap < 42 || gap > 105) return 1;
  const dx = a.x - me.point.x, dy = a.y - me.point.y;
  if (dx*x + dy*y <= 0 || dx*(b.x-companion.point.x) + dy*(b.y-companion.point.y) <= 0) return 1;
  return Math.max(.72, 1 - (gap-42)/140);
}

export function passingGreeting(me: Walker, passers: readonly Walker[]) {
  for (const other of passers) {
    const next = other.route[0];
    if (!next || other.agent.status === "offline") continue;
    const dx = other.point.x - me.point.x, dy = other.point.y - me.point.y;
    // Catch their eye on approach, before they have walked past.
    if (dx*dx+dy*dy < 78*78 && dx*(next.x-other.point.x)+dy*(next.y-other.point.y) < 0)
      return heading(dx,dy);
  }
}

// Four distinct typing frames, a short mouse pause, then a longer scan of the screen.
export function typingFrame(time: number, look: number) {
  const phase = (time + look * 619) % 8600;
  if (phase > 7190 || (phase > 2640 && phase < 3170)) return 0;
  return Math.floor(phase / (100 + (look % 5) * 7)) % 4;
}

type StoryBeat = {
  pose?: Pose;
  expression?: Expression;
  item?: import('../../officeArt/art/api').HeldItem;
  gesture?: Gesture;
};

const meetings = new Set(['brief','interview','toast','greet','chat','deliver','gift','cheer','cat','lost','find','search','rain']);
export const meetInPerson = (action: string) => meetings.has(action);

// Partners alternate speaking and listening on the same clock. Neither reacts
// to someone who is still in transit or on the far side of a room.
export function storyBeat(action:string, lead:boolean, together:boolean, ms:number):StoryBeat {
  const turn=(ms % 5400 < 2700)===lead;
  const beat=(ms+(lead?0:2700))%5400;
  const dialog:StoryBeat = turn ? {pose:'talk',expression:'happy'} :
    {pose:'stand',expression:'curious',gesture:beat<3900?'breathe':'fold'};
  switch(action){
    case 'brief':
      if(!together)return {};
      if(turn)return {pose:'read',item:'papers',expression:'focused'};
      return beat>4350?{pose:'raise_hand',expression:'curious'}:{pose:'stand',gesture:'fold',expression:'curious'};
    case 'interview':
      if(!together)return {};
      if(lead)return turn?{pose:'talk',expression:'happy'}:{pose:'stand',gesture:'breathe',expression:'focused'};
      return turn?{pose:'talk',item:'phone',expression:'curious'}:{pose:'read',item:'phone',expression:'focused'};
    case 'toast':
      if(!together)return {};
      if(ms<1700)return {pose:'stand',item:'coffee',expression:'happy'};
      if(ms<3400)return {pose:'drink',item:'coffee',expression:'happy'};
      return dialog;
    case 'phone': return lead ? {pose:'read',item:'phone',expression:beat<1000?'surprised':'focused'} : {};
    case 'read': return {pose:'read',item:'book',expression:beat<1500?'happy':'curious'};
    case 'gift': case 'deliver': {
      const handed=together && ms>2850;
      if(lead!==handed)return {pose:'stand',item:'box',expression:handed?'happy':'focused'};
      if(!together)return {};
      return {pose:handed?'raise_hand':'talk',expression:handed?'happy':'surprised'};
    }
    case 'find': return lead && together && ms>2000?{pose:'cheer',expression:'happy'}:{pose:'use',expression:'curious'};
    case 'lost': case 'search':
      if(!together||ms<2200)return {pose:'stand',gesture:beat<2700?'lookLeft':'lookRight',expression:'worried'};
      return lead ? {pose:'stand',expression:'curious'} : {pose:'raise_hand',expression:'happy'};
    case 'cat':return {pose:beat<1500?'use':'stand',expression:beat<1500?'surprised':'happy'};
    case 'coffee':return beat<1400?{pose:'drink',item:'coffee'}:together?dialog:{};
    case 'cheer':return beat<1800?{pose:'cheer',expression:'proud'}:{pose:'laugh'};
    case 'greet':case 'chat':case 'rain':
      if(!together)return {};
      if(ms<1600)return {pose:'raise_hand',expression:'happy'};
      if(ms%10800>9400)return {pose:'laugh'};
      return dialog;
    case 'music':return {expression:beat<2000?'happy':'focused'};
    case 'rest':return {pose:beat<1200?'stretch':'stand',expression:'sleepy'};
    case 'play':return {expression:beat<1000?'surprised':'focused'};
    case 'work':return {expression:beat<800?'curious':'focused'};
    case 'exercise':return {expression:beat<1000?'proud':'focused'};
    case 'meal':return {expression:beat<2000?'happy':'curious'};
    default:return {};
  }
}

// Keep the cat within the little open patch reserved between the two actors.
export function storyCat(g:import('phaser').GameObjects.Graphics, x:number,y:number,ms:number) {
  const stride=Math.cos(ms/1400);
  const side=stride>0?1:-1;
  const at=Math.round(x+Math.sin(ms/1400)*10);
  const foot=Math.abs(stride)>.25 && ms%440<220 ? 2:0;
  const r=(a:number,b:number,w:number,h:number,c:number)=>
    g.fillStyle(c,1).fillRect(at+(side>0?a:-a-w),Math.round(y)+b,w,h);
  g.fillStyle(0x23203c,.26).fillEllipse(at,y,20,5);
  r(-7,-9,13,6,0xdf803e);r(-7,-4,3,4-foot,0xfec172);r(2,-4,3,2+foot,0xffdc97);
  r(-9,-10,3,4,0xdf803e);r(-10,-13,2,4,0xffbf77);
  r(-11,-15+foot,3,3,0xffedc6);r(-4,-9,2,4,0xaf502e);r(0,-9,2,3,0xaf502e);
  r(2,-13,9,8,0xffad5a);r(2,-15,3,3,0xdf803e);r(8,-15,3,3,0xdf803e);
  r(6,-8,5,3,0xffedce);r(8,-11,2,2,0x38233a);r(10,-9,2,1,0x682330);
}
