import { expect, it } from 'vitest';
import { departures, position, routes } from './transit';
it('aligns every stop countdown with boarding for two buses across each loop', () => {
  routes.forEach((route, index) => {
    for (let t = 0.031; t < route.duration; t += 0.25) {
      const service = departures(route, index, 2, t);
      const boarding = service.times
        .map((time) => position(route, time))
        .filter((bus) => bus.boarding)
        .map((bus) => bus.stop)
        .sort();
      const upcoming = route.stations
        .filter((station) => service.secondsUntil(station.departure) <= 2.8)
        .map((s) => s.index)
        .sort();
      expect(boarding).toEqual(upcoming);
    }
  });
});
