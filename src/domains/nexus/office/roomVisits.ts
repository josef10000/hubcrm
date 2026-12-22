import { reelSeconds } from './phaser/matinee';
import { lifeProfile } from './lifeProfile';
import type { OfficeAgent, OfficeProp, OfficePropKind } from './officeModel';
import type { OfficeLifePose } from './useOfficeLife';
import { exhibits } from './museumFloor';
import type { FloorKit } from './floorKit';

type Step = [OfficePropKind, string, number, number, boolean?];
// Each step describes the actual object, the task, seconds of use and the
// distance of the feet from its centre. The offset rotates with edited furniture.
const sequences: Record<string, Step[]> = {
  library: [
    ['bookshelf', 'Escolhendo livro', 4, 35],
    ['chair', 'Lendo', 19, 25, true],
    ['bookshelf', 'Devolvendo livro', 3, 35],
  ],
  studio: [
    ['workstation', 'Gravando', 14, 41],
    ['bookshelf', 'Mixando áudio', 9, 33],
    ['workstation', 'Editando áudio', 13, 41, true],
  ],
  spa: [
    ['fridge', 'Na ducha', 13, 37],
    ['kitchen-counter', 'No lavatório', 6, 31],
  ],
  garden: [
    ['plant', 'Regando', 16, 28],
    ['sofa', 'No jardim', 13, 29, true],
    ['coffee-table', 'Desenhando', 9, 25],
  ],
  terrace: [
    ['coffee-table', 'Pausa para café', 10, 26],
    ['sofa', 'No terraço', 13, 29, true],
    ['plant', 'Cuidando das flores', 6, 28],
  ],
  pool: [
    ['sofa', 'No solário', 12, 32, true],
    ['fridge', 'Pegando água', 6, 35],
  ],
  atrium: [
    ['bookshelf', 'Escolhendo livro', 5, 34],
    ['sofa', 'Lendo', 15, 31, true],
    ['plant', 'Regando', 6, 30],
  ],
  reception: [
    ['bookshelf', 'Folheando revistas', 6, 33],
    ['sofa', 'Lendo', 12, 32, true],
    ['pouf', 'Em pausa', 6, 28, true],
  ],
  garage: [
    ['whiteboard', 'Consultando rotas', 6, 27],
    ['sofa', 'Aguardando transporte', 11, 32, true],
  ],
};
type Visit = { slot: string; step: number; since?: number; seconds: number; started: number };
type Candidate = { slot: string; pose: OfficeLifePose; seconds: number; step: number };
function propCandidates(props: OfficeProp[], key: string) {
  const options: Candidate[] = [];
  for (const [step, [kind, label, seconds, dy, seated]] of sequences[key].entries()) {
    for (const p of props) {
      if (p.hidden || p.size <= 0 || p.kind !== kind) continue;
      if (key === 'studio' && kind === 'workstation') {
        if (p.name === 'Edição de áudio' && label === 'Gravando') continue;
        if (p.name === 'Mesa de gravação' && label === 'Editando áudio') continue;
      }
      const angle = ((p.rotation ?? 0) * Math.PI) / 180;
      const x = Math.sin(angle),
        y = Math.cos(angle);
      const facing = Math.abs(x) > 0.5 ? (x > 0 ? 'right' : 'left') : y > 0 ? 'up' : 'down';
      options.push({
        slot: p.id,
        seconds,
        step,
        pose: {
          propId: p.id,
          label,
          moving: false,
          social: false,
          x: p.x - (x * dy) / 10,
          y: p.y + (y * dy) / 6.4,
          facing,
          seated: !!seated,
        },
      });
    }
  }
  if (key === 'pool') {
    // The clear deck provides a recovery station when all loungers are full.
    options.push({
      slot: 'towel',
      step: 3,
      seconds: 6,
      pose: {
        x: 38,
        y: 414 / 6.4,
        facing: 'down',
        label: 'Secando',
        moving: false,
        seated: false,
        social: false,
      },
    });
    options.push({
      slot: 'ladder',
      step: 2,
      seconds: 24,
      pose: {
        x: 29.6,
        y: 406 / 6.4,
        facing: 'up',
        label: 'Nadando',
        moving: false,
        seated: false,
        social: false,
      },
    });
  }
  if (key === 'reception') {
    for (const [i, x] of [269, 377].entries()) {
      options.push({
        slot: 'counter-' + i,
        seconds: 7,
        step: 3,
        pose: {
          label: 'Na recepção',
          x: x / 10,
          y: 282 / 6.4,
          facing: 'up',
          moving: false,
          seated: false,
          social: false,
        },
      });
      options.push({
        slot: 'gate-' + i,
        seconds: 3,
        step: 4,
        pose: {
          label: 'Validando crachá',
          x: (i === 0 ? 432 : 568) / 10,
          y: 389 / 6.4,
          facing: i === 0 ? 'left' : 'right',
          moving: false,
          seated: false,
          social: false,
        },
      });
    }
  }
  return options;
}
const walks: Record<string, number[][]> = {
  sushi: [[0,4],[1,5],[2,6],[3,7]],
  konbini: [[0,1,4],[1,3,5],[2,0,4],[3,2,5]],
  robotics: [[0,4],[1,4],[2,5],[3,5]],
  sauna: [[4,0],[4,1],[5,2],[5,3]],
  greenhouse: [[0,1],[2,3],[4,5],[6,7]],
  pool: [[2, 3, 0, 1]],
  // Sequences keep preparation, interaction and recovery in physical order.
  photo: [
    [1, 0, 2],
    [0, 3, 1],
  ],
  workshop: [
    [0, 1],
    [2, 3],
  ],
  foodcourt: [
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ],
  aquarium: [
    [0, 1, 4],
    [3, 2, 5],
  ],
  fair: [
    [2, 0, 1],
    [3, 1, 0],
  ],
  railway: [
    [4, 0],
    [5, 3],
    [4, 1],
    [5, 2],
  ],
  hotel: [
    [0, 1, 2],
    [0, 1, 3],
  ],
  hospital: [
    [0, 1, 2],
    [0, 1, 3],
  ],
  warehouse: [
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ],
  innovation: [
    [3, 0],
    [4, 1],
    [5, 2],
    [6, 1],
  ],
  atelier: [
    [4, 0],
    [5, 3],
    [4, 1],
    [5, 2],
  ],
  newsroom: [
    [2, 0, 4],
    [7, 1, 5],
    [3, 0, 6],
  ],
  helipad: [[2, 0, 1]],
  lake: [
    [0, 1, 2, 4],
    [3, 6, 5, 7],
  ],
  beach: [
    [4, 5, 7, 0],
    [6, 8, 2, 3],
    [1, 7, 5],
  ],
  zen: [
    [0, 2, 4],
    [1, 3, 5],
  ],
  lookout: [
    [0, 1, 4, 6],
    [2, 3, 5],
  ],
  petpark: [
    [0, 1, 3],
    [2, 1, 4],
  ],
  pets: [
    [0, 2, 4, 5, 6, 1, 3],
    [1, 3, 0, 2, 4, 5, 6],
  ],
  reception: [[3, 4, 0, 1, 2]],
  trucks: [
    [0, 3],
    [1, 5],
    [2, 4],
  ],
  openCinema: [
    [6, 7, 0],
    [6, 7, 1],
    [6, 7, 2],
    [6, 7, 3],
    [6, 7, 4],
    [6, 7, 5],
  ],
  market: [
    [0, 1, 6],
    [3, 4, 7],
    [2, 5],
  ],
  metro: [
    [4, 0, 1],
    [5, 7, 3],
    [4, 6, 2],
  ],
  track: [
    [0, 4, 5],
    [1, 5, 4],
    [2, 4, 5],
    [3, 5, 4],
  ],
  plaza: [
    [2, 5],
    [3, 6],
    [7, 4],
    [0, 1],
  ],
  parking: [
    [0, 6],
    [2, 7],
    [1, 4],
    [3, 5],
  ],
  servers: [
    [0, 2, 6, 1],
    [1, 3, 7, 0],
    [4, 8, 1],
    [5, 9, 0],
  ],
};
function seconds(key: string, index: number) {
  if (key === 'sushi') return index<4?6:15;
  if (key === 'konbini') return 6;
  if (key === 'sauna') return index>=4?5:20;
  if (key === 'arena') return 32;
  if (key === 'planetarium') return 32;
  if (key === 'cinema') return reelSeconds;
  if (key === 'foodcourt') return index < 4 ? 6 : 18;
  if (key === 'fair') return index < 2 ? 22 : 5;
  if (key === 'auditorium') return 44;
  if (key === 'railway') return index < 4 ? 8 : 14;
  if (key === 'photo') return index === 1 ? 5 : 11;
  if (key === 'hospital' || key === 'hotel') return index < 2 ? 6 : 12;
  if (key === 'openCinema') return index < 6 ? 60 : 5;
  if (key === 'track' && index < 4) return 40;
  if (['bowling', 'music', 'sport', 'nap'].includes(key)) return 30;
  if (['trucks', 'market', 'metro', 'plaza'].includes(key)) return 8;
  return 16;
}
export class RoomVisits {
  private floor = '';
  private waiting = new Set<string>();
  private bookings = new Map<string, Visit>();
  clear() {
    this.waiting.clear();
    this.bookings.clear();
  }
  arrive(id: string, time: number) {
    const visit = this.bookings.get(id);
    if (visit) visit.since ??= time;
  }
  plan(key: string, kit: FloorKit | undefined, agents: OfficeAgent[], props: OfficeProp[], now: number) {
    if (this.floor !== key) {
      this.clear();
      this.floor = key;
    }
    const museum = key === 'museum';
    if (!kit && !museum && !sequences[key]) {
      this.clear();
      return;
    }
    const guests = agents.filter((a) => !a.walking && (a.status === 'idle' || a.status === 'break'));
    if (!guests.length) {
      this.clear();
      return new Map<string, OfficeLifePose>();
    }
    const options: Candidate[] = kit
      ? kit.stations.map((s, i) => ({
          slot: String(i),
          step: i,
          seconds: seconds(key, i),
          pose: {
            ...s,
            x: s.x / 10,
            y: s.y / 6.4,
            stationIndex: i,
            moving: false,
            social: false,
            seated: !!s.seated,
          },
        }))
      : museum
        ? exhibits.map(([x, y], i) => ({
            slot: String(i),
            step: i,
            seconds: 14,
            pose: {
              label: 'Na galeria',
              x: x / 10,
              y: (y + 56) / 6.4,
              moving: false,
              seated: false,
              social: false,
              facing: 'up' as const,
            },
          }))
        : propCandidates(props, key);
    const seats = options.length;
    if (key === 'cinema') {
      for (const [i, x] of [165, 835, 270, 730, 375, 625].entries()) {
        options.push({
          slot: 'exit-' + i,
          step: seats,
          seconds: 5,
          pose: {
            x: x / 10,
            y: 595 / 6.4,
            label: 'Saindo da sessão',
            facing: 'down',
            seated: false,
            social: false,
            moving: false,
          },
        });
      }
    }
    if (key === 'pets') {
      for (const [i, [x, y]] of [
        [355, 490],
        [643, 396],
        [650, 238],
      ].entries()) {
        options.push({
          slot: 'walk-' + i,
          step: 4 + i,
          seconds: 2,
          pose: {
            x: x / 10,
            y: y / 6.4,
            label: 'Passeando com o cão',
            facing: 'right',
            seated: false,
            social: false,
            moving: false,
          },
        });
      }
    }
    const result = new Map<string, OfficeLifePose>();
    const taken = new Set<string>();
    for (const [id, v] of this.bookings) {
      if (!guests.some((a) => a.id === id) || !options.some((o) => o.slot === v.slot && o.step === v.step))
        this.bookings.delete(id);
      else taken.add(v.slot);
    }
    // Release completed visits as a batch. This also allows two occupied
    // stations to swap visitors without depending on the order of runtime events.
    const previous = new Map<string, Visit>();
    for (const [id, v] of this.bookings) {
      if (v.since === undefined ? now - v.started > 48000 : now - v.since >= v.seconds * 1000) {
        previous.set(id, v);
        taken.delete(v.slot);
        this.bookings.delete(id);
      }
    }
    // Preserve arrival order even if the heartbeat reorders the roster.
    // Existing waiters go first, so a full venue can never starve newcomers.
    const eligible = new Map(guests.map((a) => [a.id, a]));
    for (const id of this.waiting) if (!eligible.has(id)) this.waiting.delete(id);
    for (const a of guests) if (!this.bookings.has(a.id)) this.waiting.add(a.id);
    const order = [...this.waiting, ...this.bookings.keys()];
    if (key === 'foodcourt'||key==='sushi') {
      // A prepared tray must move to a free seat or retain its counter
      // before any new customer can reserve that same counter.
      const ready = (id: string) => {
        const v = previous.get(id);
        return v && v.step < 4 && v.since !== undefined ? 1 : 0;
      };
      order.sort((a, b) => ready(b) - ready(a));
    }
    for (const id of order) {
      const a = eligible.get(id)!;
      let v = this.bookings.get(a.id);
      if (!v) {
        const seed = key === 'trucks' ? lifeProfile(a).truck : Math.abs(Math.trunc(a.look));
        const last = previous.get(a.id);
        const paths = walks[key];
        const path = paths?.[seed % paths.length];
        const leaving = key === 'cinema' && last && last.step < seats;
        const next =
          key === 'cinema'
            ? leaving
              ? seats
              : seed % seats
            : path
              ? path[(path.indexOf(last?.step ?? -1) + 1) % path.length]
              : kit || museum
                ? ((last?.step ?? seed - 1) + 1) % options.length
                : ((last?.step ?? -1) + 1) % sequences[key].length;
        const available = options.filter(
          (o) =>
            !taken.has(o.slot) &&
            (key !== 'cinema' || leaving || o.step < seats) &&
            (o.pose.label !== 'Devolvendo livro' || last?.step === 1),
        );
        // A counter reservation is required before eating. If all tables
        // are full keep the prepared order at the counter and yield to
        // seated guests when their own service ends.
        if (key === 'foodcourt'||key==='sushi') {
          const served = last && last.step < 4 && last.since !== undefined;
          const eligible = available.filter((o) => (served ? o.step >= 4 : o.step < 4));
          if (!eligible.length && served && !taken.has(last.slot)) {
            this.bookings.set(a.id, { ...last, since: now - 5400 });
            this.waiting.delete(a.id);
            taken.add(last.slot);
            result.set(a.id, options[last.step].pose);
            continue;
          }
          available.splice(0, available.length, ...eligible);
        }
        const matching = available.filter((o) => o.step === next);
        const alternatives = available.filter((o) => o.slot !== last?.slot);
        const pool = matching.length ? matching : alternatives.length ? alternatives : available;
        const selected = pool.length ? pool[seed % pool.length] : undefined;
        if (selected) {
          v = { slot: selected.slot, seconds: selected.seconds, step: selected.step, started: now };
          this.waiting.delete(a.id);
          this.bookings.set(a.id, v);
          taken.add(v.slot);
        }
      }
      const choice = v && options.find((o) => o.slot === v.slot && o.step === v.step);
      if (choice) result.set(a.id, choice.pose);
    }
    return result;
  }
}
