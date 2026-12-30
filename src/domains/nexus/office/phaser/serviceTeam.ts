import type Phaser from 'phaser';
import type { CharacterFrameRequest, Pose, HeldItem, Facing } from '../../officeArt/art/api';
import { POSE_DURATION, POSE_FRAMES } from '../../officeArt/art/character/render';
import { officeAppearance } from '../../officeArt/HabblaudCharacter';
import { roomScale } from './officeDepth80';
import { officeSpot, type Point, type Obstacle } from '../officeNavigation';
import type { OfficeProp } from '../officeModel';

type Post = { x: number; y: number; role: string; color: string; job: Pose; item?: HeldItem; dir: Facing };
export function servicePosts(key: string, props: OfficeProp[]): Post[] {
  const posts: Post[] = [];
  function at(x: number, y: number, role: string, color: string, job: Pose, dir: Facing, item?: HeldItem) {
    posts.push({ x, y, role, color, job, dir, item });
  }
  const prop = (kind: string) => props.find((p) => !p.hidden && p.kind === kind);
  switch (key) {
    case 'playStudio':
      at(170,348,'Projecionista','#ff9361','use','up');
      at(828,348,'Curadora','#da5950','use','up');
      at(808,494,'Cineasta','#ffbd77','talk','left','papers');
      break;
    case 'musicStudio':
      at(170,348,'Técnica de som','#ca81ed','use','up');
      at(830,348,'DJ','#f86c92','use','up');
      at(206,484,'Produtor','#79dcd0','talk','right');
      at(810,486,'Arquivista','#ffa25a','stand','left','papers');
      break;
    case 'sushi':
      at(250,292,'Sushiman','#f8edcf','use','left','tray');
      break;
    case 'konbini':
      at(166,364,'Operador de caixa','#42afa4','use','down');
      at(834,364,'Atendente da loja','#42afa4','talk','down');
      break;
    case 'planetarium':
      at(488,351,'Astrônoma','#8583af','talk','right','papers');
      break;
    case 'robotics':
      at(502,237,'Instrutor de robótica','#5489af','talk','right','papers');
      break;
    case 'hotel':
      at(688, 253, 'Concierge', '#723552', 'talk', 'left', 'papers');
      break;
    case 'hospital':
      at(308, 249, 'Enfermagem', '#5dabb3', 'read', 'right', 'papers');
      break;
    case 'foodcourt':
      at(268, 216, 'Cozinheiro', '#f7c875', 'use', 'left', 'tray');
      at(730, 216, 'Atendente', '#7cad83', 'talk', 'right', 'shopping');
      break;
    case 'aquarium':
      at(500, 315, 'Guia do aquário', '#188a9b', 'talk', 'down');
      break;
    case 'railway':
      at(490, 275, 'Agente de plataforma', '#465487', 'use', 'left', 'phone');
      break;
    case 'photo':
      at(735, 234, 'Assistente de luz', '#8f6785', 'use', 'right');
      break;
    case 'fair':
      at(280, 466, 'Bilheteria', '#dc7545', 'talk', 'left', 'papers');
      break;
    case 'courts':
      at(860, 445, 'Treinadora', '#ef9949', 'stretch', 'left');
      break;
    case 'auditorium':
      at(897, 240, 'Mediação', '#905382', 'talk', 'left', 'papers');
      break;
    case 'workshop':
      at(256, 269, 'Suporte técnico', '#52bdb9', 'read', 'left', 'laptop');
      break;
    case 'gym':
      at(492, 231, 'Instrutora', '#dc6048', 'stretch', 'left');
      break;
    case 'dining': {
      const kitchen = prop('kitchen'),
        shop = prop('shop');
      if (kitchen) at(kitchen.x * 10 - 108, kitchen.y * 6.4, 'Cozinheiro', '#fff2da', 'use', 'right', 'tray');
      if (shop) at(shop.x * 10 - 105, shop.y * 6.4, 'Atendente', '#d57744', 'talk', 'right', 'shopping');
      break;
    }
    case 'library': {
      const p = prop('bookshelf');
      if (p) at(p.x * 10 - 58, p.y * 6.4 + 12, 'Bibliotecária', '#9b5a3e', 'read', 'right', 'book');
      break;
    }
    case 'garden': {
      const p = prop('plant');
      if (p) at(p.x * 10 + 46, p.y * 6.4 + 8, 'Jardineiro', '#468352', 'use', 'left');
      break;
    }
    case 'servers':
      at(365, 185, 'Técnica', '#496f93', 'type', 'left', 'laptop');
      break;
    case 'cinema':
      at(104, 551, 'Projecionista', '#94455b', 'use', 'right', 'phone');
      break;
    case 'market':
      at(307, 288, 'Feirante', '#cb623d', 'talk', 'left', 'shopping');
      break;
    case 'museum':
      at(490, 326, 'Conservação', '#3b827a', 'use', 'down');
      break;
  }
  return posts;
}

export function serviceTeam(
  scene: Phaser.Scene,
  stretch: number,
  texture: (r: CharacterFrameRequest) => string,
  key: string,
  props: OfficeProp[],
  walls: Obstacle[],
  targets: Point[],
) {
  const posts = servicePosts(key, props);
  return posts.flatMap((p, index) => {
    const pos = officeSpot(p, walls, targets);
    if (!pos || Math.hypot(pos.x - p.x, pos.y - p.y) > 31) return [];
    const { x, y } = pos;
    walls.push({ x, y, w: 19, h: 18 });
    const look = officeAppearance(key.length + index * 3, p.color);
    const chef = p.role === 'Cozinheiro'||p.role==='Sushiman';
    const uniform = chef || key === 'garden' || key === 'museum' || key === 'market';
    Object.assign(look, {
      top: p.color,
      topStyle: chef ? 'jacket' : key === 'library' ? 'blouse' : 'polo',
      accessory: uniform ? 'cap' : key === 'library' ? 'glasses' : key === 'cinema' || key === 'musicStudio' ? 'headphones' : 'none',
      bottom: '#273546',
      bottomStyle: 'pants',
      accessoryColor: chef ? '#fff8e5' : '#273746',
      lanyard: '#ffcd72',
      pattern: 'plain',
    });
    const scale = 0.81 * roomScale(stretch);
    const image = scene.add
      .image(x * stretch, y, texture({ appearance: look, pose: 'stand', dir: p.dir, frame: 0 }))
      .setOrigin(0.5, 44 / 48)
      .setScale(scale)
      .setDepth(y + 10)
      .setData('officeProp', true)
      .setName(p.role);
    const ink = scene.add
      .graphics()
      .setDepth(y + 11)
      .setPosition(x * stretch, y)
      .setData('officeProp', true);
    scene.add
      .ellipse(x * stretch, y + 1, 23, 7, 0x161c2e, 0.3)
      .setDepth(-1)
      .setData('officeProp', true);
    let previous = '';
    function update(t: number, people: Point[]) {
      const near = people.find((a) => Math.hypot(a.x - x, a.y - y) < (key === 'gym' ? 135 : 86));
      const tick = t ? t + index * 1277 : 0;
      const duty = tick % 12000 < 8500;
      const pose = near && tick % 4500 < 1800 ? 'talk' : duty ? p.job : 'stand';
      const frame = Math.floor(tick / POSE_DURATION[pose]) % POSE_FRAMES[pose];
      const dir = pose === 'talk' && near ? (near.x > x ? 'down-right' : 'down-left') : p.dir;
      const stamp = [dir, pose, frame, Math.floor(tick / 150) % 16].join('/');
      if (stamp === previous) return;
      previous = stamp;
      image.setTexture(
        texture({
          appearance: look,
          dir,
          pose,
          frame,
          held: pose === p.job ? p.item : undefined,
          expression: pose === 'talk' ? 'happy' : 'focused',
        }),
      );
      ink.clear();
      if (pose !== 'use') return;
      const a = Math.sin(tick / 410);
      if (key === 'garden') {
        ink.fillStyle(0x4bc2ae).fillRect(-16, -16, 10, 8);
        ink.lineStyle(2, 0x4bc2ae).lineBetween(-11, -12, -22, -19);
        for (let i = 0; i < 4; i++) {
          const u = (tick / 760 + i / 4) % 1;
          ink.fillStyle(0x96eafb).fillRect(-22 - u * 10, -19 + u * 16, 2, 3);
        }
      } else if (key === 'museum') {
        ink.lineStyle(2, 0xbd8650).lineBetween(4, -17, 8 + a * 10, 2);
        ink.fillStyle(0x78c4bd).fillRect(1 + a * 10, 0, 15, 4);
      } else if (chef) {
        for (let i = 0; i < 3; i++)
          ink.fillStyle(0xfff6dd, 0.65).fillEllipse(i * 4 - 3 + a, -23 - 3 * Math.sin(i + tick / 370), 2, 5);
      } else if (key === 'cinema') ink.fillStyle(0x98e0fa, 0.7).fillRect(7, -19, 5, 4);
    }
    return [{ image, update }];
  });
}
