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
