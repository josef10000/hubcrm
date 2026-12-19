import { createContext, useContext, useEffect, useState } from "react";
import { useHubPrivacy } from '@/shared/hooks/useHubPrivacy';
import type { Conditions } from "./phaser/sky";
import { HubSelect } from "@/shared/components/HubSelect";

interface City {
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  country?: string;
}
const label = (city: City) => [city.name, city.admin1, city.country].filter(Boolean).join(", ");
export const defaultCity: City = {
  name: "Carapicuíba",
  admin1: "São Paulo",
  country: "Brasil",
  latitude: -23.52272,
  longitude: -46.835,
};
const key = "office-weather-city";
function saved(): City {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultCity;
    const c = JSON.parse(raw);
    return c && Number.isFinite(c.latitude) && Number.isFinite(c.longitude) ? c : defaultCity;
  } catch {
    return defaultCity;
  }
}
export async function forecast(city: City, signal: AbortSignal): Promise<Conditions> {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current: "precipitation,cloud_cover,temperature_2m,weather_code,wind_speed_10m,wind_direction_10m",
    wind_speed_unit: "kmh",
    precipitation_unit: "mm",
    daily: "sunrise,sunset",
    timezone: "auto",
    timeformat: "unixtime",
    forecast_days: "1",
  });
  const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params, { signal });
  if (!response.ok) throw Error();
  const { current, daily } = await response.json();
  const start = daily?.sunrise?.[0],
    end = daily?.sunset?.[0];
  if (![start, end, current?.precipitation, current?.cloud_cover].every(Number.isFinite) || end <= start)
    throw Error();
  return {
    sunrise: start * 1000,
    sunset: end * 1000,
    clouds: Math.min(1, Math.max(0, current.cloud_cover / 100)),
    // Open-Meteo's current precipitation is the accumulated amount over interval seconds.
    rainRate: Math.max(0,current.precipitation) * 3600 /
      (Number.isFinite(current.interval) && current.interval > 0 ? current.interval : 900),
    windSpeed: Number.isFinite(current.wind_speed_10m) ? Math.max(0,current.wind_speed_10m) : undefined,
    windDirection: Number.isFinite(current.wind_direction_10m) ? current.wind_direction_10m : undefined,
    rain: current.precipitation > 0,
    storm: [95,96,99].includes(current.weather_code),
    fog: [45,48].includes(current.weather_code),
    temperature: Number.isFinite(current.temperature_2m) ? current.temperature_2m : undefined,
    updated: Date.now(),
  };
}
export function useOfficeWeather(fixed=false,enabled=true) {
  const [city, setCity] = useState(fixed?defaultCity:saved);
  const [conditions, setConditions] = useState<Conditions>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if(!enabled)return;
    const controller = new AbortController();
    let nextRequest = 0;
    let lastRain = 0;
    async function refresh() {
      if (document.hidden || Date.now() < nextRequest) return;
      nextRequest = Date.now() + 895000;
      try {
        const data = await forecast(city, AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]));
        if (!controller.signal.aborted) {
          if(data.rain) lastRain = data.updated;
          // A city change starts a new effect. Don't transfer wet pavement to another city.
          setConditions(lastRain ? {...data,wetUntil:lastRain+45*60000} : data);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          nextRequest = 0;
          setConditions(undefined);
          setFailed(true);
        }
      }
    }
    void refresh();
    const timer = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      controller.abort();
    };
  }, [city,enabled]);
  function choose(c: City) {
    if (c === city) return;
    setCity(c);
    setFailed(false);
    setConditions(undefined);
    try {
      localStorage.setItem(key, JSON.stringify(c));
    } catch {
      /* session only */
    }
  }
  return {
    city,
    conditions,
    failed,
    choose,
  };
}
export const OfficeWeather = createContext<ReturnType<typeof useOfficeWeather> | null>(null);
export function WeatherSettings() {
  const state = useContext(OfficeWeather);
  const masked = useHubPrivacy();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<City[]>([]);
  const [status, setStatus] = useState("");
  if (!state) return null;
  const { city, conditions, failed, choose } = state;
  return (
    <details className="office-weather">
      <summary>Clima · {city.name} · Automático</summary>
      <small role="status">
        {label(city)} ·{" "}
        {failed
          ? "Clima indisponível. Nova tentativa em um minuto."
          : conditions
            ? [
                conditions.storm ? "Trovoadas" : conditions.fog ? "Neblina" : conditions.rain ? "Chuva" : "Sem chuva",
                masked ? null : conditions.temperature !== undefined ? Math.round(conditions.temperature) + " °C" : null,
                !masked && conditions.windSpeed !== undefined ? "Vento de "+Math.round(conditions.windSpeed)+" km/h" : null,
                !masked && conditions.rain && conditions.rainRate !== undefined ? conditions.rainRate.toLocaleString('pt-BR',{maximumFractionDigits:2})+" mm/h" : null,
                masked ? null : "Consulta às " +
                  new Date(conditions.updated).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
              ]
                .filter(Boolean)
                .join(" · ")
            : "Consultando clima…"}
      </small>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (query.trim().length < 2) return;
          setStatus("Buscando…");
          setResults([]);
          try {
            const res = await fetch(
              "https://geocoding-api.open-meteo.com/v1/search?name=" +
                encodeURIComponent(query.trim()) +
                "&count=6&language=pt",
              { signal: AbortSignal.timeout(10000) },
            );
            if (!res.ok) throw Error();
            const list = (await res.json()).results ?? [];
            setResults(list);
            setStatus(list.length ? "" : "Cidade não encontrada.");
          } catch {
            setStatus("Busca indisponível. Tente novamente.");
          }
        }}
      >
        <input
          aria-label="Cidade do escritório"
          placeholder="Nome da cidade"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setResults([]);
          }}
        />
        <button disabled={query.trim().length < 2 || status === "Buscando…"}>Buscar</button>
      </form>
      {status && <small role="status">{status}</small>}
      {results.length > 0 && (
        <HubSelect
          aria-label="Selecionar cidade do clima"
          value=""
          onChange={(e) => {
            if (e.target.value === "") return;
            choose(results[Number(e.target.value)]);
            setResults([]);
            setQuery("");
          }}
        >
          <option value="">Selecionar cidade</option>
          {results.map((c, i) => (
            <option key={i} value={String(i)}>
              {label(c)}
            </option>
          ))}
        </HubSelect>
      )}
      <small>
        Sol e chuva por cidade ·{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>{" "}
        · atualização a cada 15 min.
      </small>
    </details>
  );
}
