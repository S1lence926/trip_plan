/* Столица → координаты (кеш ~1 час). */

import { Cache } from './cache.js';

const CACHE_TTL = 60 * 60 * 1000;
const cache = new Cache(CACHE_TTL);

export async function loadGeocoding(capital, cca2) {
  const key = `${capital || ''}|${cca2 || ''}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(capital)}&count=10`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Геокодинг недоступен (${r.status})`);
  const data = await r.json();
  cache.set(key, data);
  return data;
}
