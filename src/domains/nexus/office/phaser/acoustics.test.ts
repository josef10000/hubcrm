import { describe, expect, it } from 'vitest';
import { atmosphere, scores, spatialMix, occluded, footsteps, surroundings } from './acoustics';
import { quality, presets } from '../renderQuality';

const room = { x: 500, y: 340, zoom: 1, venue: 'cafe', rain: false, outside: false };
describe('Hub City audio and rendering', () => {
  it('pans around the camera and attenuates in both axes', () => {
    const center = spatialMix(room, room);
    const left = spatialMix(room, { x: 200, y: 340 });
    const right = spatialMix(room, { x: 800, y: 340 });
    expect(center.pan).toBe(0);
    expect(left.pan).toBeLessThan(0);
    expect(right.pan).toBe(-left.pan);
    expect(right.gain).toBeLessThan(center.gain);
    expect(spatialMix(room, { x: 500, y: 640 }).gain).toBeCloseTo(right.gain);
    expect(spatialMix({ ...room, zoom: 2 }, room).gain).toBeGreaterThan(center.gain);
  });
  it('dampens music through walls and rain under a roof', () => {
    const wall = spatialMix(room, room, true);
    expect(wall.cutoff).toBeLessThan(spatialMix(room, room).cutoff);
    expect(wall.gain).toBeLessThan(spatialMix(room, room).gain);
    const wet = { ...room, rain: true };
    expect(atmosphere(wet).cutoff).toBeLessThan(atmosphere({ ...wet, outside: true }).cutoff);
    expect(atmosphere(wet).gain).toBeGreaterThan(atmosphere(room).gain);
    expect(scores.cafe).not.toEqual(scores.cinema);
  });
  it('uses bounded rendering presets and tolerates invalid storage', () => {
    expect(quality('invalid')).toBe('balanced');
    expect(presets[quality('economy')].fps).toBeLessThan(presets.balanced.fps);
    expect(presets[quality('high')].width).toBeGreaterThan(presets.balanced.width);
  });
});

it('occludes sounds behind solid walls and releases the filter when a door opens', () => {
  const source = { x: 500, y: 190 };
  const door = { x: 500, y: 250, open: 0 };
  expect(occluded({ ...room, doors: [door] }, source)).toBe(true);
  expect(occluded({ ...room, doors: [{ ...door, open: 1 }] }, source)).toBe(false);
  expect(occluded({ ...room, walls: [{ ...door, w: 60, h: 15 }] }, source)).toBe(true);
  expect(occluded({ ...room, walls: [{ ...door, x: 600, w: 60, h: 15 }] }, source)).toBe(false);
});

it('follows São Paulo time and leaves rainy gardens quiet', () => {
  const day = Date.parse('2026-11-12T10:00:00Z');
  const night = Date.parse('2026-11-13T00:00:00Z');
  const garden = { ...room, outside: true, venue: 'garden' };
  const streets = { ...garden, venue: 'plaza' };
  expect(surroundings(garden, day, 0).sound).toBe('bird');
  expect(surroundings(garden, night, 0).sound).toBe('crickets');
  expect(surroundings({...garden, rain: true}, night, 1).sound).toBe('quiet');
  expect(surroundings(streets, day, 0).gap).toBeLessThan(surroundings(streets, night, 0).gap);
  expect(surroundings(room, day, 0).sound).toBe('ceramic');
  expect(surroundings(room, day, 1).sound).toBe('steam');
  expect(surroundings({...room,venue:'nap'}, day, 0).sound).toBe('quiet');
});

it('distinguishes footsteps on quiet floors, tile and wet streets', () => {
  expect(footsteps({...room,venue:'library'})[2]).toBeLessThan(footsteps(room)[2]);
  expect(footsteps({...room,outside:true,rain:true})[1]).toBeGreaterThan(footsteps(room)[1]);
});
