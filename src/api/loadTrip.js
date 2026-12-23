/* loadTrip(country, dates) — независимые запросы одновременно (Promise.allSettled).
Прогноз зависит от геокодинга — цепочка. Каждый блок со своим состоянием загрузки/ошибки.
*/

import { loadGeocoding } from './geocoding.js';
import { loadForecast } from './forecast.js';
import { loadHolidays } from './holidays.js';
import { loadKztRates } from './currencies.js';
import { pickCapital } from '../lib/trip.js';

const idle = () => ({ data: null, error: null, loading: false });

export async function loadTrip(country, dates) {
  const capital = Array.isArray(country.capital) ? country.capital[0] || '' : country.capital || '';
  const cca2 = country.cca2;
  const year = dates.length ? dates[0].slice(0, 4) : new Date().toISOString().slice(0, 4);

  const [geoRes, ratesRes, holidaysRes] = await Promise.allSettled([
    loadGeocoding(capital, cca2),
    loadKztRates(),
    loadHolidays(year, cca2),
  ]);

  const geocoding =
    geoRes.status === 'fulfilled'
      ? { data: geoRes.value, error: null, loading: false }
      : { data: null, error: geoRes.reason, loading: false };
  const currencies =
    ratesRes.status === 'fulfilled'
      ? { data: ratesRes.value, error: null, loading: false }
      : { data: null, error: ratesRes.reason, loading: false };
  const holidays =
    holidaysRes.status === 'fulfilled'
      ? { data: holidaysRes.value, error: null, loading: false }
      : { data: null, error: holidaysRes.reason, loading: false };

  let forecast = idle();
  let capitalCoords = null;
  if (geocoding.data && geocoding.data.results) {
    capitalCoords = pickCapital(geocoding.data.results, cca2);
  }
  if (capitalCoords && dates.length) {
    try {
      const data = await loadForecast(capitalCoords.lat, capitalCoords.lon, dates[0], dates[dates.length - 1]);
      forecast = { data, error: null, loading: false };
    } catch (e) {
      forecast = { data: null, error: e, loading: false };
    }
  }

  return { country, capitalCoords, geocoding, forecast, holidays, currencies, dates };
}
