import type Phaser from 'phaser';
import { officeRoute, officeSpot, type Point, type Obstacle } from '../officeNavigation';
import type { OfficeProp } from '../officeModel';
import type { CharacterFrameRequest, Facing, Pose } from '../../officeArt/art/api';
import { officeAppearance } from '../../officeArt/HabblaudCharacter';
import { roomScale } from './officeDepth80';

export function tableService(
  scene: Phaser.Scene,
  stretch: number,
  texture: (r: CharacterFrameRequest) => string,
  props: OfficeProp[],
  walls: Obstacle[],
) {
  const tables = props.filter((p) => !p.hidden && p.kind === 'dining-table');
  const kitchen = props.find((p) => !p.hidden && p.kind === 'kitchen');
  if (!tables.length || !kitchen) return [];
  const home = officeSpot({ x: kitchen.x * 10, y: kitchen.y * 6.4 + 103 }, walls, []);
  if (!home) return [];
  const appearance = officeAppearance(63, '#407e85');
  Object.assign(appearance, { topStyle: 'blouse', bottomStyle: 'pants', bottom: '#253546', lanyard: null });
  const image = scene.add
    .image(home.x * stretch, home.y, texture({ appearance, pose: 'stand', dir: 'down', frame: 0 }))
    .setOrigin(0.5, 44 / 48)
    .setScale(0.81 * roomScale(stretch))
    .setData('officeProp', true)
    .setName('Garçom');
  const shadow = scene.add
    .ellipse(home.x * stretch, home.y + 1, 20, 6, 0x161c2e, 0.28)
    .setDepth(-1)
    .setData('officeProp', true);
  const pos = { ...home };
  let route: Point[] = [],
    last = 0,
    wait = 0,
    index = 0,
    carrying = false,
    stamp = '',
    dir: Facing = 'down';
  function update(now: number, people: Point[]) {
    const elapsed = Math.min(80, Math.max(0, now - last));
    last = now;
    if (!route.length && now > wait) {
      wait = now + 1400;
      if (carrying) {
        route = officeRoute(pos, home!, walls);
        carrying = false;
      } else {
        const occupied = tables.filter((p) =>
          people.some((a) => Math.abs(p.x * 10 - a.x) < 91 && Math.abs(p.y * 6.4 - a.y) < 76),
        );
        if (occupied.length) {
          const table = occupied[index++ % occupied.length];
          const target = { x: table.x * 10, y: table.y * 6.4 - 65 };
          const path = officeRoute(pos, target, walls, people);
          const end = path.at(-1);
          if (end && Math.hypot(target.x - end.x, target.y - end.y) < 32) {
            route = path;
            carrying = true;
          }
        }
      }
    }
    let pose: Pose = carrying ? 'use' : 'stand';
    const target = route[0];
    if (target && now) {
      const dx = target.x - pos.x,
        dy = target.y - pos.y,
        d = Math.hypot(dx, dy);
      const scale = Math.min(1, (elapsed * 0.072) / Math.max(0.01, d));
      if (people.some((p) => Math.hypot(p.x - target.x, p.y - target.y) < 13)) {
        if (now >= wait) {
          route = officeRoute(pos, route.at(-1)!, walls, people);
          wait = now + 1000;
        }
      } else {
        dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        pose = 'walk';
        pos.x += dx * scale;
        pos.y += dy * scale;
        if (scale === 1) {
          route.shift();
          if (!route.length) {
            dir = 'down';
            wait = now + 2400;
          }
        }
      }
    }
    const x = Math.round(pos.x * stretch),
      y = Math.round(pos.y);
    image.setPosition(x, y).setDepth(y + 10);
    shadow.setPosition(x, y + 1);
    const frame = pose === 'walk' ? Math.floor(now / 134) % 8 : 0;
    const key = [frame, dir, pose, carrying].join('/');
    if (stamp !== key) {
      stamp = key;
      image.setTexture(
        texture({ appearance, pose, frame, dir, held: carrying ? 'tray' : undefined, expression: 'happy' }),
      );
    }
  }
  return [{ image, update }];
}
