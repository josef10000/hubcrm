import { interpolate, spring } from "remotion";
export const strokes = [
  "M14 68L46 36Q50 32 54 36L66 48",
  "M26 80L78 28",
  "M56 28H78V50",
];
export function evo(frame, i) {
  const v = spring({
    frame: Math.max(0, frame - i * 9),
    fps: 60,
    config: { mass: 0.85, damping: 14, stiffness: 118 },
  });
  return {
    opacity: Math.min(1, v),
    transform:
      "translateY(" + interpolate(v, [0, 1], [23, 0]).toFixed(2) + "px)",
  };
}
