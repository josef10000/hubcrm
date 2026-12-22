import type { HeldItem, Pose } from '../../officeArt/art/api';
import type { FloorKit } from '../floorKit';

// Rasterized once on a layout change. Soft pools of light and short contact
// shadows use the same coordinate system as the furniture, even on wide screens.
export function finishFloor(c: CanvasRenderingContext2D, key: string, kit?: FloorKit) {
  c.save();
  const glow = c.createRadialGradient(483, 280, 79, 483, 280, 562);
  glow.addColorStop(0, '#ffefc708');
  glow.addColorStop(0.69, '#140f2103');
  glow.addColorStop(1, '#0f0b2642');
  c.fillStyle = glow;
  c.fillRect(0, 0, 1000, 640);
  for (const { x, y, w, h } of kit?.walls ?? []) {
    if (w > 900 || h > 320 || w < 38 || h < 12 || y + h / 2 < 163) continue;
    const base = y + h / 2;
    const shadow = c.createLinearGradient(0, base, 0, base + 10);
    shadow.addColorStop(0, '#20163457');
    shadow.addColorStop(1, '#20163400');
    c.fillStyle = shadow;
    c.fillRect(x - w / 2 + 3, base, w - 6, 10);
  }
  // Keep light off screens and skies. Sources are the two wall fixtures in these rooms.
  if (['photo', 'hospital', 'hotel', 'foodcourt', 'workshop', 'courts', 'auditorium'].includes(key)) {
    for (const x of [69, 931]) {
      const spill = c.createRadialGradient(x, 91, 5, x, 91, 103);
      spill.addColorStop(0, '#ffedb960');
      spill.addColorStop(1, '#ffce7700');
      c.fillStyle = spill;
      c.fillRect(x - 104, -13, 208, 208);
    }
  }
  c.restore();
}

export function venuePose(key: string, label: string, time: number): Pose | undefined {
  if (key === 'auditorium' && label === 'Apresentando projeto')
    return time % 7600 < 5400 ? 'talk' : 'raise_hand';
  if (key === 'robotics') return time % 5000 < 3300 ? 'use' : 'type';
  if (key === 'konbini' || label === 'Escolhendo sushi' || label === 'Pegando toalha') return 'use';
  if (key === 'workshop' && label === 'Montando computador') return time % 6400 < 4200 ? 'type' : 'use';
  if (key === 'foodcourt' && label !== 'Lanche') return time < 1900 ? 'talk' : 'use';
  if (key === 'aquarium' && label === 'Observando o cardume')
    return time > 3500 && time < 5000 ? 'raise_hand' : 'stand';
  if (label === 'Revelando fotos' || label === 'Programando' || label === 'Editando notícias') return 'type';
  if (label === 'Esperando trem' || label === 'Esperando o ônibus') return 'wait';
  if (label === 'Fazendo check-in' || label === 'Recebendo orientação') return time < 2800 ? 'talk' : 'use';
  if (label === 'Jogando tênis') return 'play';
}

export function handoff(key: string, label: string, ms: number): HeldItem | undefined {
  if (label === 'Escolhendo sushi' && ms > 3900) return 'tray';
  if (label === 'Pagando no caixa') return ms > 3500 ? 'box' : 'phone';
  if (key === 'foodcourt' && label !== 'Lanche') {
    if (ms >= 750 && ms < 2300) return 'phone';
    if (ms >= 4100) return 'tray';
  }
  if (label === 'Conferindo entregas' || label === 'Agendando consulta' || label === 'Recebendo orientação')
    return 'papers';
  if (label === 'Separando pedidos' && ms > 4500) return 'box';
  if (label === 'Fazendo check-in' || label === 'Comprando bilhete' || label === 'Escolhendo sessão')
    return ms > 800 ? 'phone' : undefined;
  if (label === 'Fotografando' || label === 'Fotografando produto' || label === 'Conferindo monitor')
    return 'phone';
  if (label === 'Jogando tênis') return 'paddle';
  if (label === 'Disputando a partida') return 'controller';
  if (label === 'Pipoca' && ms > 2100) return 'popcorn';
}
