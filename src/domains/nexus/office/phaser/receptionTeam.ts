import type Phaser from 'phaser';
import type { CharacterFrameRequest, Pose } from '../../officeArt/art/api';
import { POSE_DURATION, POSE_FRAMES } from '../../officeArt/art/character/render';
import { officeAppearance } from '../../officeArt/HabblaudCharacter';
import { receptionPosts } from '../campus';
import { roomScale } from './officeDepth80';
import type { Point } from '../officeNavigation';

// Building personnel share the character renderer, but never join the runtime
// roster or compete with the agents for desks, tasks and lift trips.
export function receptionTeam(
  scene: Phaser.Scene,
  stretch: number,
  texture: (request: CharacterFrameRequest) => string,
) {
  return receptionPosts.map(({ x, y, guard }, i) => {
    const right = i % 2 === 1;
    const appearance = officeAppearance([3, 8, 5, 2][i], guard ? '#253957' : '#207a7e');
    Object.assign(appearance, {
      top: guard ? '#253957' : '#247875',
      topStyle: guard ? 'jacket' : right ? 'shirt_tie' : 'blouse',
      topAccent: guard ? '#efbe59' : '#f9ecd9',
      bottom: '#1f283d',
      bottomStyle: 'pants',
      hairStyle: ['bun', 'side_part', 'buzz', 'short'][i],
      facialHair: i === 2 ? 'stubble' : 'none',
      accessory: guard ? 'cap' : right ? 'glasses' : 'earrings',
      accessoryColor: guard ? '#1c2e4a' : '#eec278',
      lanyard: guard ? '#eac063' : '#f7e5b2',
      pattern: 'plain',
      build: guard ? 'broad' : 'regular',
    });
    const image = scene.add
      .image(x * stretch, y, texture({ appearance, pose: 'stand', dir: 'down', frame: 0 }))
      .setOrigin(0.5, 44 / 48)
      .setScale(0.82 * roomScale(stretch))
      .setDepth(y)
      .setData('officeProp', true);
    let last = '';
    function update(time: number, people: Point[]) {
      const near = people.some((p) =>
        guard
          ? Math.abs(p.x - x) < 122 && Math.abs(p.y - y) < 52
          : Math.abs(p.x - x) < 54 && p.y >= 235 && p.y < 298,
      );
      const tick = time ? time + i * 2371 : 0;
      const radio = guard && !near && time > 0 && tick % 15000 > 13100;
      const pose: Pose = guard
        ? near
          ? 'raise_hand'
          : radio
            ? 'talk'
            : 'stand'
        : near
          ? 'talk'
          : tick % 8400 < 5800
            ? 'type'
            : 'read';
      const dir = guard && (near || tick % 9000 > 5900) ? (right ? 'down-left' : 'down-right') : 'down';
      const frame = Math.floor(tick / POSE_DURATION[pose]) % POSE_FRAMES[pose];
      const expression = near ? 'happy' : tick % 4610 > 4440 ? 'blink' : 'focused';
      const key = [pose, dir, frame, expression].join('/');
      if (key === last) return;
      last = key;
      image.setTexture(
        texture({
          appearance,
          dir,
          pose,
          frame,
          expression,
          held: radio ? 'phone' : pose === 'read' ? 'papers' : undefined,
          gesture: guard && pose === 'stand' ? 'fold' : undefined,
        }),
      );
    }
    return { image, update };
  });
}
