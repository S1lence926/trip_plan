/* src/lib/trip.js — контракт итогового MVP «Планировщик поездки».
Все функции чистые: без fetch, без state, без JSX. Даты — строки «ГГГГ-ММ-ДД» в UTC.
Курсы — объект «код валюты строчными → сколько стоит 1 ₸».
*/

export const MAX_TRIP_DAYS = 30;
export const MAX_TRIPS = 10;
export const initialTrips = { trips: [] };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseDateISO(str) {
  if (!DATE_RE.test(str)) return null;
  const d = new Date(str + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return null;
  if (d.toISOString().slice(0, 10) !== str) return null; // отсекаем несуществующие (30 февраля)
  return d;
}

/* Все даты поездки включительно. Конец раньше начала → []. Больше 30 дней или неверная дата → null. */
export function tripDates(start, end) {
  const s = parseDateISO(start);
  const e = parseDateISO(end);
  if (s === null || e === null) return null;
  if (e < s) return [];
  const days = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
  if (days > MAX_TRIP_DAYS) return null;
  const out = [];
  for (let i = 0; i < days; i++) {
    out.push(new Date(s.getTime() + i * 86400000).toISOString().slice(0, 10));
  }
  return out;
}

/* Код валюты заглавными. Среди currencies — код, начинающийся с cca2 (несколько — первый по алфавиту);
такого нет — первый по алфавиту из всех; валют нет → null. */
export function currencyOf(country) {
  if (!country || !country.cca2) return null;
  const cca2 = String(country.cca2).toUpperCase();
  const raw = country.currencies;
  let codes = [];
  if (Array.isArray(raw)) {
    codes = raw
      .map((c) => (typeof c === 'string' ? c : c && (c.code || c.code2)))
      .filter(Boolean);
  } else if (raw && typeof raw === 'object') {
    codes = Object.keys(raw);
  }
  codes = codes.map((c) => String(c).toUpperCase());
  if (codes.length === 0) return null;
  const startsWith = codes.filter((c) => c.startsWith(cca2));
  const pool = startsWith.length ? startsWith : codes;
  return pool.slice().sort()[0];
}

/* amount ÷ rates[код строчными], 2 знака. KZT → та же сумма. Нет курса или кода → null. */
export function toKzt(amount, code, rates) {
  if (!Number.isFinite(amount)) return null;
  const key = (code || '').toLowerCase();
  if (key === 'kzt') return Number(amount.toFixed(2));
  if (!rates || !(key in rates)) return null;
  return Number((amount / rates[key]).toFixed(2));
}

/* { totalLocal, totalKzt }: totalLocal = dailyLocal × days, totalKzt = toKzt(totalLocal) + extraKzt, всё 2 знака.
Отрицательная сумма, дробное число дней или нет курса → null. */
export function tripBudget({ dailyLocal, days, code, rates, extraKzt = 0 }) {
  if (!Number.isFinite(dailyLocal) || dailyLocal < 0) return null;
  if (!Number.isInteger(days) || days < 1) return null;
  const totalLocal = Number((dailyLocal * days).toFixed(2));
  const converted = toKzt(totalLocal, code, rates);
  if (converted === null) return null;
  const totalKzt = Number((converted + extraKzt).toFixed(2));
  return { totalLocal, totalKzt };
}

/* Из геокодинга: первое с country_code === cca2 и feature_code === "PPLC",
иначе первое с совпадающей страной; ничего → null. Результат { name, lat, lon }. */
export function pickCapital(results, cca2) {
  if (!Array.isArray(results) || !cca2) return null;
  let fallback = null;
  for (const r of results) {
    if (r && r.country_code === cca2) {
      if (r.feature_code === 'PPLC') {
        return { name: r.name, lat: r.latitude, lon: r.longitude };
      }
      if (fallback === null) fallback = r;
    }
  }
  if (fallback) {
    return { name: fallback.name, lat: fallback.latitude, lon: fallback.longitude };
  }
  return null;
}

/* Праздники { date, name }, попавшие на даты поездки: по дате, без повторов дат (остаётся первая).
Не массив → []. */
export function holidaysInTrip(holidays, dates) {
  if (!Array.isArray(holidays)) return [];
  const dateSet = new Set(Array.isArray(dates) ? dates : []);
  const seen = new Set();
  const out = [];
  for (const h of holidays) {
    if (h && h.date && dateSet.has(h.date) && !seen.has(h.date)) {
      seen.add(h.date);
      out.push(h);
    }
  }
  return out;
}

/* Даты с сегодня по сегодня + 15 → forecast, остальные → beyond. */
export function splitByForecast(dates, today) {
  if (!Array.isArray(dates)) return { forecast: [], beyond: [] };
  const t = parseDateISO(today);
  if (t === null) return { forecast: [], beyond: dates.slice() };
  const limit = new Date(t.getTime() + 15 * 86400000);
  const forecast = [];
  const beyond = [];
  for (const d of dates) {
    const dd = parseDateISO(d);
    if (dd === null) {
      beyond.push(d);
      continue;
    }
    if (dd >= t && dd <= limit) forecast.push(d);
    else beyond.push(d);
  }
  return { forecast, beyond };
}

/* Русское склонение границ: 1 граница, 2–4 границы, 5–20 границ, 11–14 границ, 21 граница, 111 границ. */
export function pluralRu(n, forms) {
  const [one, few, many] = forms;
  const m = n % 100;
  if (m >= 11 && m <= 14) return many;
  const d = n % 10;
  if (d === 1) return one;
  if (d >= 2 && d <= 4) return few;
  return many;
}

/* По результату shortestPath из МП7: null → «Только самолётом»,
одна страна → «Вы уже здесь», иначе «По суше: N граница/границы/границ». */
export function routeLabel(path) {
  if (!path) return 'Только самолётом';
  if (path.length === 1) return 'Вы уже здесь';
  const n = path.length - 1;
  return `По суше: ${n} ${pluralRu(n, ['граница', 'границы', 'границ'])}`;
}

/* tripsReducer. ADD — даты верные (1–30 дней), нет повтора id и пары «страна + начало»,
не больше 10, сортировка по дате начала. REMOVE. SET_DAILY (daily ≥ 0). Игнор = тот же объект.
Исходный state не изменяется. */
export function tripsReducer(state, action) {
  if (!state) state = initialTrips;
  switch (action.type) {
    case 'ADD': {
      const trip = action.trip;
      if (!trip) return state;
      const dates = tripDates(trip.start, trip.end);
      if (!dates || dates.length < 1 || dates.length > MAX_TRIP_DAYS) return state;
      if (state.trips.some((t) => t.id === trip.id)) return state;
      if (state.trips.some((t) => t.country === trip.country && t.start === trip.start)) return state;
      if (state.trips.length >= MAX_TRIPS) return state;
      const next = [...state.trips, trip].sort((a, b) => a.start.localeCompare(b.start));
      return { trips: next };
    }
    case 'REMOVE':
      return { trips: state.trips.filter((t) => t.id !== action.id) };
    case 'SET_DAILY': {
      if (action.daily === undefined || action.daily < 0) return state;
      return {
        trips: state.trips.map((t) =>
          t.id === action.id ? { ...t, daily: action.daily } : t
        ),
      };
    }
    default:
      return state;
  }
}

/* Поездка ↔ ?c=TUR&s=2027-03-01&e=2027-03-05&d=1500 */
export function encodeTrip(trip) {
  const params = new URLSearchParams();
  params.set('c', trip.country);
  params.set('s', trip.start);
  params.set('e', trip.end);
  params.set('d', String(trip.daily));
  return '?' + params.toString();
}

export function decodeTrip(search) {
  const raw = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(raw);
  const c = params.get('c');
  const s = params.get('s');
  const e = params.get('e');
  const d = params.get('d');
  if (!c || !/^[A-Z]{3}$/.test(c)) return null;
  const dates = tripDates(s, e);
  if (!dates) return null;
  const daily = Number(d);
  if (!Number.isFinite(daily)) return 0;
  return { country: c, start: s, end: e, daily };
}
