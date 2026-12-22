import { useState, useEffect } from 'react';
export function Ambient17({ masked }: { masked: boolean }) {
  const [weather, show] = useState('');
  useEffect(() => {
    if (masked) return;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden) return;
      try {
        const city = JSON.parse(localStorage.getItem('office-weather-city') || 'null') ?? {
          name: 'Carapicuíba',
          latitude: -23.52272,
          longitude: -46.835,
        };
        const response = await fetch(
          'https://api.open-meteo.com/v1/forecast?' +
            new URLSearchParams({
              latitude: String(city.latitude),
              longitude: String(city.longitude),
              current: 'temperature_2m,precipitation',
              timezone: 'auto',
            }),
          { signal: controller.signal },
        );
        const { current } = await response.json();
        if (!response.ok || !Number.isFinite(current.temperature_2m)) throw Error();
        show(
          city.name +
            ' · ' +
            Math.round(current.temperature_2m) +
            ' °C' +
            (current.precipitation > 0 ? ' · Chuva' : ''),
        );
      } catch {
        show('');
      }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 900000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [masked]);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span>{!masked && weather}</span>
      <a href="/world/" target="_blank" rel="noopener noreferrer">
        Hub City TV ↗
      </a>
    </div>
  );
}
