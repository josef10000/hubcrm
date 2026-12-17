import { expect, it, vi, afterEach } from "vitest";
import { sunlight, weatherDynamics } from "./sky";
import { forecast } from "../officeWeather";

const hour = 3600000;
const conditions = { sunrise: 6 * hour, sunset: 18 * hour, clouds: 0, rain: false, updated: 0 };

it("uses the city's sunrise and sunset with continuous light and moving shadows", () => {
  const at = (h: number) => sunlight(h * hour, "auto", conditions);
  expect(at(4).daylight).toBe(0);
  expect(at(6).gold).toBe(1);
  expect(at(6.05).daylight).toBeGreaterThan(at(6).daylight);
  expect(at(12).daylight).toBe(1);
  expect(at(8).shadow).toBeGreaterThan(0);
  expect(at(16).shadow).toBeLessThan(0);
  expect(at(18).gold).toBe(1);
  expect(at(19).daylight).toBe(0);
  expect(at(22).moon).toBeLessThan(at(1).moon);
});
it("honors forced lighting even when the selected city is dark", () => {
  expect(sunlight(0, "day", conditions).daylight).toBe(1);
  expect(sunlight(12 * hour, "night", conditions).daylight).toBe(0);
  expect(sunlight(0, "morning", conditions).angle).toBeLessThan(sunlight(0, "evening", conditions).angle);
});
afterEach(() => vi.unstubAllGlobals());
it("reads rain and solar times in epoch seconds and rejects missing data", async () => {
  const city = { name: "Carapicuíba", latitude: -23.52272, longitude: -46.835 };
  const signal = new AbortController().signal;
  const data = {
    current: { precipitation: 0.08, interval:900, cloud_cover: 99, wind_speed_10m:18, wind_direction_10m:270 },
    daily: { sunrise: [1000], sunset: [2000] },
  };
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(data))
      .mockResolvedValueOnce(Response.json({ ...data, current: { precipitation: null, cloud_cover: 99 } })),
  );
  expect(await forecast(city, signal)).toMatchObject({
    rain: true,
    clouds: 0.99,
    rainRate:0.32, windSpeed:18, windDirection:270,
    sunrise: 1000000,
    sunset: 2000000,
  });
  await expect(forecast(city, signal)).rejects.toThrow();
});


it('uses meteorological direction and clamps extreme wind and rainfall rates',()=>{
  const storm={...conditions,rain:true,rainRate:40,windSpeed:110,windDirection:90};
  expect(weatherDynamics(storm,hour)).toMatchObject({wind:1,drift:-1,showers:1,wetness:1});
  const calm=weatherDynamics({...storm,windSpeed:9,windDirection:270,rainRate:.1},hour);
  expect(calm.drift).toBeGreaterThan(0);
  expect(calm.showers).toBeCloseTo(.1);
});

it('allows puddles to evaporate after rain and does not assume rain when data is missing',()=>{
  const wet={...conditions,wetUntil:hour};
  expect(weatherDynamics(wet,hour*.75).wetness).toBeCloseTo(.5);
  expect(weatherDynamics(wet,hour).wetness).toBe(0);
  expect(weatherDynamics(undefined,hour)).toMatchObject({wetness:0,showers:0});
});
