/* Курсы к тенге — кеш 24 часа. { date, kzt: { try, usd, ... } }. 1 ₸ = X валюты. */

import { Cache } from './cache.js';

const cache = new Cache(24 * 60 * 60 * 1000);

export async function loadKztRates() {
  const cached = cache.get('kzt');
  if (cached) return cached;
  const url = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/kzt.json';
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Курсы недоступны (${r.status})`);
  const data = await r.json();
  cache.set('kzt', data);
  return data;
}
