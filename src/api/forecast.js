/* Прогноз — кеш 30 минут. */

import { Cache } from './cache.js';

const cache = new Cache(30 * 60 * 1000);

export async function loadForecast(lat, lon, start, end) {
  const key = `${lat},${lon},${start},${end}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunshine_duration,wind_speed_10m_max&start_date=${start}&end_date=${end}&timezone=UTC`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Прогноз недоступен (${r.status})`);
  const data = await r.json();
  cache.set(key, data);
  return data;
}
