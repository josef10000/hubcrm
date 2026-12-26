import type Phaser from 'phaser';
import { officeRoute, officeSpot, type Point, type Obstacle } from '../officeNavigation';
import type { CharacterFrameRequest, Facing, Pose, HeldItem } from '../../officeArt/art/api';
import { officeAppearance } from '../../officeArt/HabblaudCharacter';
import { roomScale } from './officeDepth80';
import { POSE_DURATION, POSE_FRAMES } from '../../officeArt/art/character/render';

type Task = 'clean' | 'stock' | 'parcel' | 'water' | 'linen' | 'repair';
const shifts: Record<string, [Task, number[]]> = {
  reception: ['parcel', [0, 1]],
  sushi: ['clean',[4,5,6,7]],
  konbini: ['stock',[0,1,2,3]],
  sauna: ['linen',[4,5]],
  planetarium: ['clean',[4,5,6,7]],
  robotics: ['repair',[0,1,2,3]],
  foodcourt: ['clean', [4, 5, 6, 7]],
  cafe: ['clean', [3, 4]],
  trucks: ['clean', [3, 4, 5]],
  warehouse: ['parcel', [4, 5, 6, 7]],
  market: ['stock', [0, 1, 2, 3, 4, 5]],
  hotel: ['linen', [2, 3]],
  hospital: ['clean', [2, 3]],
  greenhouse: ['water', [0, 2, 4]],
  innovation: ['repair', [0, 1, 2]],
  workshop: ['repair', [0, 1, 2, 3]],
  servers: ['repair', [2, 3, 4, 5]],
  atelier: ['stock', [4, 5]],
  auditorium: ['clean', [1, 2, 3, 4]],
  railway: ['clean', [0, 1, 2, 3]],
};
const jobs: Record<Task, [string, string, HeldItem | undefined]> = {
  clean: ['Higienização', '#319783', undefined],
  stock: ['Reposição', '#da9562', 'box'],
  parcel: ['Expedição', '#db8044', 'box'],
  water: ['Cultivo', '#448353', undefined],
  linen: ['Rouparia', '#736195', 'shopping'],
  repair: ['Manutenção', '#426a94', 'laptop'],
};
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// Routes are calculated on a change of assignment or sustained obstruction only.
// An occupied table stays out of the cleaning rotation until the last guest leaves.
export function serviceRound(key: string, seats: Point[], walls: Obstacle[]) {
  const shift = shifts[key];
  if (!shift) return;
  const [task, indices] = shift;
  const stops = indices.map((i) => seats[i]).filter(Boolean);
  if (!stops.length) return;
  const home = officeSpot(key === 'reception' ? {x:432,y:545} : { x: key === 'warehouse' ? 906 : 68, y: 553 }, walls, seats);
  if (!home) return;
  const pos = { ...home };
  let route: Point[] = [],
    mode: 'idle' | 'approach' | 'use' | 'return' = 'idle';
  let next = 0,
    cursor = 0,
    wait = 0,
    blocked = 0,
    last = 0,
    started = 0,
    dirty = -1;
  let target = home,
    dir: Facing = 'right',
    step = 0;
  // Each anchor owns at most one pending effect, regardless of visitor count.
  const busy = stops.map(() => false);
  const traces = stops.map((point) => ({ point, since: 0, cleared: 0, waiting: false }));
  function go(to: Point, people: Point[]) {
    if (distance(pos, to) < 8) {
      route = [];
      return true;
    }
    const path = officeRoute(pos, to, walls, people);
    if (!path.length || distance(path[path.length - 1], to) > 14) return false;
    route = path;
    return true;
  }
  const update = (now: number, people: Point[]) => {
    if (now <= 0) {
      last = 0;
      return;
    }
    const dt = last ? Math.min(70, Math.max(0, now - last)) : 0;
    last = now;
    if (!next) next = now + 1900;
    if (now >= next) {
      next = now + 420;
      for (const [i, p] of stops.entries()) {
        const occupied = people.some((a) => distance(p, a) < 43);
        const trace = traces[i];
        if (occupied && !busy[i]) trace.since = now;
        if (!occupied && busy[i] && now - trace.since >= 4000) {
          trace.waiting = true;
          if (task === 'clean') dirty = i;
        }
        busy[i] = occupied;
      }
      if (mode === 'idle' && now >= wait) {
        for (let j = 0; j < stops.length; j++) {
          const i = (dirty >= 0 ? dirty : cursor) % stops.length;
          dirty = -1;
          cursor = (i + 1) % stops.length;
          if (busy[i]) continue;
          if (!go(stops[i], people)) continue;
          target = stops[i];
          mode = 'approach';
          started = now;
          break;
        }
        wait = now + 2400;
      } else if (
        (mode === 'approach' && (now - started > 33000 || people.some((p) => distance(p, target) < 42))) ||
        (mode === 'use' && (now >= wait || people.some((p) => distance(p, pos) < 40)))
      ) {
        if (mode === 'use' && now >= wait) {
          const trace = traces[stops.indexOf(target)];
          if (trace) {
            trace.waiting = false;
            trace.cleared = now;
          }
        }
        mode = 'return';
        target = home;
        route = [];
        blocked = 0;
      }
      if (mode === 'return' && !route.length && distance(pos, home) >= 15) go(home, people);
    }
    const waypoint = route[0];
    if (waypoint) {
      const d = distance(pos, waypoint),
        f = Math.min(1, (dt * 0.054) / Math.max(0.01, d));
      const dx = waypoint.x - pos.x,
        dy = waypoint.y - pos.y;
      const ahead = { x: pos.x + dx * f, y: pos.y + dy * f };
      if (people.some((p) => distance(p, ahead) < 24 && distance(p, ahead) < distance(p, pos))) {
        if (now >= blocked) {
          blocked = now + 1200;
          go(target, people);
        }
        return;
      }
      dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      pos.x += dx * f;
      pos.y += dy * f;
      step += f * d;
      if (f === 1) route.shift();
    }
    if (!route.length && distance(pos, target) < 15) {
      if (mode === 'approach') {
        mode = 'use';
        started = now;
        wait = now + 3900;
        dir = task === 'clean' ? 'down' : 'up';
      } else if (mode === 'return') {
        mode = 'idle';
        wait = now + 5200;
        dir = 'down';
      }
    }
  };
  return {
    pos,
    task,
    update,
    traces,
    busy,
    frame(now: number) {
      const working = mode === 'use',
        moving = !!route.length;
      const pose: Pose = working ? (task === 'repair' ? 'type' : 'use') : moving ? 'walk' : 'stand';
      const held =
        mode === 'idle' || mode === 'return' || (working && now - started > 2000) ? undefined : jobs[task][2];
      return {
        working,
        pose,
        held,
        dir,
        frame: moving
          ? Math.floor(step / 5) % POSE_FRAMES.walk
          : Math.floor(now / POSE_DURATION[pose]) % POSE_FRAMES[pose],
      };
    },
  };
}
export function renderRound(
  scene: Phaser.Scene,
  stretch: number,
  texture: (r: CharacterFrameRequest) => string,
  key: string,
  seats: Point[],
  walls: Obstacle[],
) {
  const run = serviceRound(key, seats, walls);
  if (!run) return [];
  const { task, pos } = run;
  const [title, color] = jobs[task];
  const appearance = officeAppearance(30 + key.length, color);
  Object.assign(appearance, {
    top: color,
    topStyle: 'polo',
    accessory: 'cap',
    accessoryColor: color,
    bottom: '#1b2a40',
    bottomStyle: 'pants',
    pattern: 'plain',
  });
  const scale = 0.81 * roomScale(stretch);
  const image = scene.add
    .image(pos.x * stretch, pos.y, texture({ appearance, pose: 'stand', frame: 0, dir: 'down' }))
    .setOrigin(0.5, 44 / 48)
    .setScale(scale)
    .setData('officeProp', true)
    .setName(title);
  const shadow = scene.add
    .ellipse(pos.x * stretch, pos.y + 1, 19, 6, 0x121628, 0.26)
    .setDepth(-1)
    .setData('officeProp', true);
  const tools = scene.add.graphics().setScale(scale).setData('officeProp', true);
  const residue = scene.add.graphics().setScale(stretch, 1).setDepth(-1.5).setData('officeProp', true);
  let painted = -1;
  let stamp = '',
    last = -1;
  function update(time: number, people: Point[]) {
    if (time && last > 0 && time - last < 32) return;
    last = time;
    run!.update(time, people);
    if (painted !== Math.floor(time / 160)) {
      painted = Math.floor(time / 160);
      residue.clear();
      if (time)
        run!.traces.forEach(({ point, waiting, cleared }, i) => {
          if (run!.busy[i]) return;
          const x = point.x,
            y = point.y - (key === 'cafe' ? 48 : key === 'foodcourt' ? 62 : key === 'trucks' ? 68 : 69);
          const elapsed = time - cleared;
          if (task === 'clean' && ['cafe', 'foodcourt', 'trucks'].includes(key)) {
            if (waiting) {
              // Ring and crumbs at the former setting, never an extra full cup.
              residue.lineStyle(2, 0x693720, 0.47).strokeEllipse(x, y, 14, 7);
              residue
                .fillStyle(0x9d552c, 0.85)
                .fillRect(x - 9, y - 6, 3, 2)
                .fillRect(x + 10, y + 3, 2, 2);
              residue.fillStyle(0xffdc8b).fillRect(x + 8, y, 3, 2);
            } else if (cleared && elapsed < 2100) {
              const u = Math.round(elapsed / 120) - 9;
              residue
                .fillStyle(0xfff5d6, 1 - elapsed / 2100)
                .fillRect(x + u, y - 4, 2, 9)
                .fillRect(x + u - 3, y, 8, 2);
            }
          } else if (task === 'water' && cleared && elapsed < 90000) {
            const height = Math.min(35, Math.floor(elapsed / 600));
            residue.fillStyle(0x275132).fillRect(x - 16, y - height, 3, height);
            if (height > 9) residue.fillStyle(0x8ec453).fillEllipse(x - 10, y - height + 6, 10, 6);
            if (height > 26)
              residue
                .fillStyle(0xfb96b9)
                .fillEllipse(x - 15, y - height, 13, 10)
                .fillStyle(0xffcf66)
                .fillRect(x - 17, y - height - 2, 5, 4);
          } else if (task === 'repair' && waiting) {
            residue
              .fillStyle(0x684019, 0.7)
              .fillRect(x - 5, y, 10, 6)
              .fillStyle(0xffb846, 0.75 + 0.25 * Math.cos(time / 250))
              .fillRect(x - 3, y + 1, 6, 3);
          }
        });
    }
    const { pose, dir, frame, held, working } = run!.frame(time);
    const x = Math.round(pos.x * stretch),
      y = Math.round(pos.y);
    image.setPosition(x, y).setDepth(y + 10);
    shadow.setPosition(x, y + 1);
    const id = [pose, dir, frame, held].join('/');
    if (stamp !== id) {
      stamp = id;
      image.setTexture(texture({ appearance, pose, frame, dir, held }));
    }
    tools
      .clear()
      .setPosition(x, y)
      .setDepth(y + 11);
    if (!working || !time) return;
    const wave = Math.round(Math.sin(time / 280) * 10);
    if (task === 'clean') {
      tools.lineStyle(2, 0xf4ca88).lineBetween(7, -23, 9 + wave, 1);
      tools
        .fillStyle(0x26646a)
        .fillRect(1 + wave, -1, 16, 4)
        .fillStyle(0x81dad3)
        .fillRect(2 + wave, 2, 14, 2);
      tools
        .fillStyle(0xbcecf8, 0.65)
        .fillRect(12 - wave, 4, 3, 2)
        .fillRect(4 - wave, 6, 2, 2);
    } else if (task === 'water') {
      tools.fillStyle(0x419d86).fillRect(7, -19, 10, 7).lineStyle(2, 0x419d86).lineBetween(16, -15, 25, -22);
      for (let i = 0; i < 4; i++)
        tools.fillStyle(0x8ce1ee).fillRect(25 + i, -22 + ((time / 50 + i * 4) % 16), 2, 2);
    } else if (!held && (task === 'stock' || task === 'parcel' || task === 'linen')) {
      const linen = task === 'linen';
      tools.fillStyle(0x111928, 0.3).fillEllipse(15, 1, 19, 5);
      tools.fillStyle(linen ? 0x9a97ce : 0xbf7640).fillRect(7, -10, 16, 11);
      tools.fillStyle(linen ? 0xe1eaff : 0xf3b976).fillRect(7, -12, 16, 4);
      if (linen) tools.fillRect(7, -6, 16, 2).fillRect(7, -2, 16, 2);
      else tools.fillStyle(0xffe1a2).fillRect(13, -12, 4, 7).fillStyle(0xfef2db).fillRect(17, -5, 4, 3);
    } else if (task === 'repair') {
      tools.fillStyle(0x8bf7e6, 0.15 + 0.012 * wave).fillEllipse(0, -26, 26, 20);
    }
  }
  return [{ image, update, position: pos }];
}
