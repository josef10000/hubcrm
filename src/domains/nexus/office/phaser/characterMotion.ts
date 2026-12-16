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
