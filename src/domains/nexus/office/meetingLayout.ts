import type { Dir } from '../officeArt/art/api';

export function conferenceSeat(index: number, count: number, center: { x: number; y: number }) {
  const angle = index * 2 * Math.PI / Math.max(1, count) - Math.PI / 2;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const facing: Dir = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'down' : 'up') : (dx < 0 ? 'right' : 'left');
  return { x: center.x + dx * 12, y: center.y + dy * 8.5, facing };
}
