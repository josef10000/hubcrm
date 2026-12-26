// Saved layouts and pathfinding stay in the original 1000 × 640 coordinate space.
export function officeViewport(width: number, height: number) {
  const scale = Math.max(0.01, Math.min(width / 1000, height / 640));
  const worldWidth = Math.max(1000, Math.min(2560, Math.round(width / scale)));
  return {
    worldWidth,
    stretch: worldWidth / 1000,
    labelSize: Math.max(14, Math.min(21, Math.ceil(12 / scale))),
  };
}

// Change the camera window only. Coordinates, collisions and saved layouts stay in world space.
export function cameraWidth(width: number, height: number, overview = false) {
  const { worldWidth } = officeViewport(width, height);
  if (overview || width <= 0 || height <= 0) return worldWidth;
  return Math.min(worldWidth, Math.max(300, Math.round((640 * width) / height)));
}
