// CPU-only workload. No listener, credentials, emulator or network transport.
import assert from 'node:assert/strict';
import { initialOfficeConfiguration } from '../src/domains/nexus/office/officeConfiguration';
import { installLifeFloors } from '../src/domains/nexus/office/lifeFloors';
import { installCampus } from '../src/domains/nexus/office/installCampus';
import { installClubs } from '../src/domains/nexus/office/floorKit';
import { openSpaces } from '../src/domains/nexus/office/outside45';
import { MAIN_OPERATION_ID as op } from '../src/domains/nexus/office/officeModel';
import { extraFloors } from '../src/domains/nexus/office/world12/venues';
import { createSimulation } from '../src/domains/nexus/office/world12/simulation';
import { choose } from '../src/domains/nexus/office/world12/director';

const steps = Number(process.argv[2] ?? 360);
assert(Number.isInteger(steps) && steps > 0 && steps <= 17280);
const starter = initialOfficeConfiguration.floors.filter((f) => f.operationId === op);
const floors = [
  ...openSpaces(installClubs(installCampus(installLifeFloors(starter, op), op), op), op),
  ...extraFloors(op),
];
const sim = createSimulation(floors);
const start = Date.UTC(2027, 6, 7, 12);
const population = sim.tick(start).length;
const samples: number[] = [];
const locations = new Set<string>();
let recent: string[] = [];
let cuts = 0;
const began = performance.now();
for (let step = 1; step <= steps; step++) {
  const now = start + 5000 * step;
  if (step % 60 === 0) sim.weather(step % 120 === 0);
  const before = performance.now();
  const people = sim.tick(now);
  if (step % 5 === 1) {
    const shot = choose('cinema', cuts++, floors, people, recent, sim.feature(), undefined, now);
    locations.add(shot.id);
    recent = [shot.id, ...recent.filter((id) => id !== shot.id)].slice(0, floors.length - 1);
  }
  samples.push(performance.now() - before);
  assert.equal(people.length, population);
  assert.equal(new Set(people.map((p) => p.floorId)).size, floors.length);
}
samples.sort((a, b) => a - b);
const p95 = samples[Math.floor(steps * 0.95)];
console.log({
  steps,
  population,
  rooms: floors.length,
  cuts,
  locations: locations.size,
  p95ms: p95,
  durationMs: performance.now() - began,
});
assert(p95 < 80, 'p95 acima de 80 ms por ciclo de simulação local');
