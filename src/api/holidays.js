/* Праздники — кеш 24 часа. 404 = у страны нет праздников в Nager.Date. */

import { Cache } from './cache.js';

const cache = new Cache(24 * 60 * 60 * 1000);

export async function loadHolidays(year, cca2) {
  const key = `${year}/${cca2}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const url = `https://date.nager.at/api/v3/PublicHolidays/${year}/${cca2}`;
  const r = await fetch(url);
  if (r.status === 404) return [];
  if (!r.ok) throw new Error(`Праздники недоступны (${r.status})`);
  const data = await r.json();
  cache.set(key, data);
  return data;
}
