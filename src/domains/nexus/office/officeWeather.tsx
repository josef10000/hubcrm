import { createContext, useContext, useEffect, useState } from "react";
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
const defaultCity: City = {
  name: "Carapicuíba",
  admin1: "São Paulo",
  country: "Brasil",
  latitude: -23.52272,
  longitude: -46.835,
};
const key = "office-weather-city";
function saved(): City | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultCity;
    const c = JSON.parse(raw);
    return c && Number.isFinite(c.latitude) && Number.isFinite(c.longitude) ? c : null;
  } catch {
    return null;
  }
}
export async function forecast(city: City, signal: AbortSignal): Promise<Conditions> {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current: "precipitation,cloud_cover",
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
    clouds: current.cloud_cover / 100,
    rain: current.precipitation > 0,
    updated: Date.now(),
  };
}
export function useOfficeWeather() {
  const [city, setCity] = useState(saved);
  const [conditions, setConditions] = useState<Conditions>();
  const [failed, setFailed] = useState(false);
  const [manual, setManual] = useState<boolean | null>(null);
  useEffect(() => {
    if (!city) return;
    const controller = new AbortController();
    let lastRequest = 0;
    async function refresh() {
      if (!city || document.hidden || Date.now() - lastRequest < 895000) return;
      lastRequest = Date.now();
      try {
        const data = await forecast(city, AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]));
        if (!controller.signal.aborted) {
          setConditions(data);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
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
  }, [city]);
  const rain = manual ?? conditions?.rain ?? false;
  function choose(c: City | null) {
    if (c === city) return;
    setCity(c);
    setFailed(false);
    setConditions(undefined);
    setManual(null);
    try {
      if (c) localStorage.setItem(key, JSON.stringify(c));
      else localStorage.setItem(key, "null");
    } catch {
      /* session only */
    }
  }
  return {
    city,
    conditions,
    failed,
    rain,
    manual,
    choose,
    toggle: () => setManual(!rain),
    reset: () => setManual(null),
  };
}
export const OfficeWeather = createContext<ReturnType<typeof useOfficeWeather> | null>(null);
export function WeatherSettings() {
  const state = useContext(OfficeWeather);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<City[]>([]);
  const [status, setStatus] = useState("");
  if (!state) return null;
  const { city, conditions, failed, manual, choose, reset } = state;
  return (
    <details className="office-weather">
      <summary>
        Clima · {city?.name ?? "Escolher cidade"}
        {manual !== null ? (manual ? " · chuva manual" : " · chuva desligada") : ""}
      </summary>
      {city && (
        <>
          <small role="status">
            {label(city)} ·{" "}
            {failed
              ? "Sem conexão, usando luz local"
              : conditions
                ? (conditions.rain ? "Chuva" : "Sem chuva") +
                  " às " +
                  new Date(conditions.updated).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Consultando clima…"}
          </small>
          <button type="button" onClick={() => choose(null)}>
            Desconectar cidade
          </button>
        </>
      )}
      {manual !== null && (
        <button type="button" onClick={reset}>
          Voltar ao automático
        </button>
      )}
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
