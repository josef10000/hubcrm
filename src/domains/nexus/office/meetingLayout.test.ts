import { describe, expect, it } from 'vitest';
import { conferenceSeat } from './meetingLayout';

describe('conference seating', () => {
  it('faces each side towards the actual table position', () => {
    const center = { x: 64, y: 51 };
    const seats = Array.from({ length: 4 }, (_, index) => conferenceSeat(index, 4, center));
    expect(seats.map(seat => seat.facing)).toEqual(['down', 'left', 'up', 'right']);
    expect(seats[0].x).toBeCloseTo(center.x);
    expect(seats[0].y).toBeLessThan(center.y);
  });
  it('assigns a distinct position to every participant', () => {
    const seats = Array.from({ length: 12 }, (_, index) => conferenceSeat(index, 12, { x: 50, y: 50 }));
    expect(new Set(seats.map(seat => [seat.x, seat.y].join(','))).size).toBe(12);
  });
});
