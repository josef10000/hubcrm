import type { OfficeLifePose } from '../useOfficeLife';
import type { OfficeProp } from '../officeModel';

// Count shots only when the players are actually at their sides of the table.
export class Matches {
  private tables = new Map<string, { participants: string; since: number }>();
  clear() {
    this.tables.clear();
  }
  play(
    plans: Map<string, OfficeLifePose>,
    props: OfficeProp[],
    ready: (id: string, plan: OfficeLifePose) => boolean,
    time: number,
  ) {
    for (const table of props) {
      if (table.kind !== 'pool-table' || table.hidden) continue;
      const players = [...plans]
        .filter(([, pose]) => pose.propId === table.id)
        .sort(([a], [b]) => a.localeCompare(b));
      if (!players.length || !players.every(([id, p]) => ready(id, p))) {
        this.tables.delete(table.id);
        for (const [, p] of players) {
          p.turn = false;
          p.label = 'Aguardando a partida';
        }
        continue;
      }
      const participants = JSON.stringify(players.map(([id]) => id));
      const old = this.tables.get(table.id);
      const game = old?.participants === participants ? old : { participants, since: time };
      this.tables.set(table.id, game);
      const elapsed = Math.max(0, time - game.since);
      const shot = Math.floor(elapsed / 8000);
      players.forEach(([, p], i) => {
        const turn = (shot + Math.floor(shot / 4)) % players.length === i;
        const ms = elapsed % 8000;
        p.turn = turn;
        p.turnTime = ms;
        p.label = !turn
          ? 'Observando a tacada'
          : shot % 4 === 0 && ms < 1450
            ? 'Organizando as bolas'
            : shot % 4 === 3 && ms > 5400 && players.length > 1
              ? 'Vitória na sinuca'
              : 'Preparando a tacada';
      });
    }
  }
}
