import { describe, it, expect } from 'vitest';
import {
  MAX_TRIP_DAYS,
  MAX_TRIPS,
  initialTrips,
  tripDates,
  currencyOf,
  toKzt,
  tripBudget,
  pickCapital,
  holidaysInTrip,
  splitByForecast,
  pluralRu,
  routeLabel,
  tripsReducer,
  encodeTrip,
  decodeTrip,
} from './trip.js';

describe('tripDates', () => {
  it('возвращает все даты включительно', () => {
    expect(tripDates('2027-03-01', '2027-03-05')).toEqual([
      '2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04', '2027-03-05',
    ]);
  });
  it('конец раньше начала → []', () => {
    expect(tripDates('2027-03-05', '2027-03-01')).toEqual([]);
  });
  it('один день', () => {
    expect(tripDates('2027-03-01', '2027-03-01')).toEqual(['2027-03-01']);
  });
  it('ровно 30 дней ок', () => {
    expect(tripDates('2027-01-01', '2027-01-30').length).toBe(30);
  });
  it('больше 30 дней → null', () => {
    expect(tripDates('2027-01-01', '2027-01-31')).toBeNull();
  });
  it('неверный формат → null', () => {
    expect(tripDates('2027-1-1', '2027-03-05')).toBeNull();
    expect(tripDates('2027-03-01', 'not-a-date')).toBeNull();
  });
  it('30 февраля → null', () => {
    expect(tripDates('2027-02-30', '2027-03-01')).toBeNull();
  });
  it('переход через год', () => {
    expect(tripDates('2026-12-28', '2027-01-02')).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02',
    ]);
  });
});

describe('currencyOf', () => {
  it('код начинающийся с cca2', () => {
    expect(currencyOf({ cca2: 'PA', currencies: [{ code: 'PAB' }, { code: 'USD' }] })).toBe('PAB');
  });
  it('несколько подходящих — первый по алфавиту', () => {
    expect(currencyOf({ cca2: 'PA', currencies: [{ code: 'PAX' }, { code: 'PAB' }] })).toBe('PAB');
  });
  it('своей нет — первая по алфавиту из всех', () => {
    expect(currencyOf({ cca2: 'PS', currencies: [{ code: 'EGP' }, { code: 'ILS' }, { code: 'JOD' }] })).toBe('EGP');
  });
  it('нет валют → null', () => {
    expect(currencyOf({ cca2: 'XX', currencies: [] })).toBeNull();
    expect(currencyOf({ cca2: 'XX' })).toBeNull();
  });
  it('currencies в виде строк', () => {
    expect(currencyOf({ cca2: 'US', currencies: ['USD'] })).toBe('USD');
  });
  it('currencies — объект (формат world-countries@5.1.0)', () => {
    expect(currencyOf({ cca2: 'PA', currencies: { PAB: {}, USD: {} } })).toBe('PAB');
    expect(currencyOf({ cca2: 'PS', currencies: { EGP: {}, ILS: {}, JOD: {} } })).toBe('EGP');
    expect(currencyOf({ cca2: 'IT', currencies: { EUR: { name: 'Euro' } } })).toBe('EUR');
    expect(currencyOf({ cca2: 'XX', currencies: {} })).toBeNull();
  });
});

describe('toKzt', () => {
  it('делит на курс, 2 знака', () => {
    expect(toKzt(1500, 'TRY', { try: 0.015 })).toBe(100000);
  });
  it('KZT → та же сумма', () => {
    expect(toKzt(1500, 'KZT', {})).toBe(1500);
  });
  it('нет курса → null', () => {
    expect(toKzt(100, 'USD', { eur: 0.002 })).toBeNull();
  });
  it('нет кода → null', () => {
    expect(toKzt(100, null, { usd: 0.002 })).toBeNull();
  });
  it('код в любом регистре', () => {
    expect(toKzt(100, 'USD', { usd: 0.002 })).toBe(50000);
  });
});

describe('tripBudget', () => {
  it('считает бюджет', () => {
    expect(tripBudget({ dailyLocal: 1500, days: 5, code: 'THB', rates: { thb: 0.004 }, extraKzt: 1000 })).toEqual({
      totalLocal: 7500,
      totalKzt: 1876000,
    });
  });
  it('отрицательная сумма → null', () => {
    expect(tripBudget({ dailyLocal: -100, days: 3, code: 'USD', rates: { usd: 0.002 } })).toBeNull();
  });
  it('дробное число дней → null', () => {
    expect(tripBudget({ dailyLocal: 100, days: 2.5, code: 'USD', rates: { usd: 0.002 } })).toBeNull();
  });
  it('нет курса → null', () => {
    expect(tripBudget({ dailyLocal: 100, days: 3, code: 'XYZ', rates: {} })).toBeNull();
  });
});

describe('pickCapital', () => {
  it('берёт PPLC с совпадающей страной', () => {
    const res = [
      { name: 'Other', country_code: 'US', feature_code: 'PPL', latitude: 1, longitude: 1 },
      { name: 'Capital', country_code: 'IT', feature_code: 'PPLC', latitude: 41.9, longitude: 12.5 },
    ];
    expect(pickCapital(res, 'IT')).toEqual({ name: 'Capital', lat: 41.9, lon: 12.5 });
  });
  it('PPLC побеждает fallback', () => {
    const res = [
      { name: 'City', country_code: 'IT', feature_code: 'PPL', latitude: 2, longitude: 2 },
      { name: 'Capital', country_code: 'IT', feature_code: 'PPLC', latitude: 3, longitude: 3 },
    ];
    expect(pickCapital(res, 'IT')).toEqual({ name: 'Capital', lat: 3, lon: 3 });
  });
  it('fallback — первое с той же страной (без PPLC)', () => {
    const res = [
      { name: 'City', country_code: 'IT', feature_code: 'PPL', latitude: 2, longitude: 2 },
    ];
    expect(pickCapital(res, 'IT')).toEqual({ name: 'City', lat: 2, lon: 2 });
  });
  it('ничего не найдено → null', () => {
    expect(pickCapital([{ name: 'X', country_code: 'US', feature_code: 'PPLC', latitude: 1, longitude: 1 }], 'IT')).toBeNull();
    expect(pickCapital([], 'IT')).toBeNull();
    expect(pickCapital(null, 'IT')).toBeNull();
  });
});

describe('holidaysInTrip', () => {
  it('фильтрует по датам поездки без повторов', () => {
    const holidays = [
      { date: '2027-04-01', name: 'A' },
      { date: '2027-04-01', name: 'B' },
      { date: '2027-04-02', name: 'C' },
    ];
    expect(holidaysInTrip(holidays, ['2027-04-01', '2027-04-02'])).toEqual([
      { date: '2027-04-01', name: 'A' },
      { date: '2027-04-02', name: 'C' },
    ]);
  });
  it('не массив → []', () => {
    expect(holidaysInTrip(null, ['2027-04-01'])).toEqual([]);
  });
  it('нет совпадений → []', () => {
    expect(holidaysInTrip([{ date: '2027-05-01', name: 'X' }], ['2027-04-01'])).toEqual([]);
  });
});

describe('splitByForecast', () => {
  it('сегодня + 15 дней в forecast, дальше — beyond', () => {
    const dates = ['2027-04-10', '2027-04-20', '2027-04-25', '2027-04-26', '2027-04-27'];
    expect(splitByForecast(dates, '2027-04-10')).toEqual({
      forecast: ['2027-04-10', '2027-04-20', '2027-04-25'],
      beyond: ['2027-04-26', '2027-04-27'],
    });
  });
  it('некорректная дата today — всё в beyond', () => {
    expect(splitByForecast(['2027-04-10'], 'bad')).toEqual({ forecast: [], beyond: ['2027-04-10'] });
  });
});

describe('pluralRu', () => {
  it('склоняет границы', () => {
    const f = ['граница', 'границы', 'границ'];
    expect(pluralRu(1, f)).toBe('граница');
    expect(pluralRu(2, f)).toBe('границы');
    expect(pluralRu(5, f)).toBe('границ');
    expect(pluralRu(11, f)).toBe('границ');
    expect(pluralRu(21, f)).toBe('граница');
    expect(pluralRu(111, f)).toBe('границ');
  });
});

describe('routeLabel', () => {
  it('null → только самолётом', () => {
    expect(routeLabel(null)).toBe('Только самолётом');
  });
  it('одна страна → уже здесь', () => {
    expect(routeLabel(['ITA'])).toBe('Вы уже здесь');
  });
  it('путь по суше', () => {
    expect(routeLabel(['KAZ', 'RUS', 'POL', 'DEU', 'FRA'])).toBe('По суше: 4 границы');
    expect(routeLabel(['KAZ', 'RUS'])).toBe('По суше: 1 граница');
  });
});

describe('tripsReducer', () => {
  const t1 = { id: '1', country: 'ITA', start: '2027-04-01', end: '2027-04-05', daily: 100 };
  const t2 = { id: '2', country: 'FRA', start: '2027-05-01', end: '2027-05-03', daily: 200 };

  it('initial state', () => {
    expect(initialTrips).toEqual({ trips: [] });
  });
  it('ADD добавляет поездку', () => {
    const next = tripsReducer(initialTrips, { type: 'ADD', trip: t1 });
    expect(next.trips).toHaveLength(1);
    expect(next.trips[0]).toBe(t1);
  });
  it('ADD не меняет исходный state', () => {
    const before = { trips: [t1] };
    tripsReducer(before, { type: 'ADD', trip: t2 });
    expect(before.trips).toHaveLength(1);
  });
  it('ADD игнорирует неверные даты', () => {
    const next = tripsReducer(initialTrips, { type: 'ADD', trip: { ...t1, start: '2027-02-30', end: '2027-03-01' } });
    expect(next.trips).toHaveLength(0);
  });
  it('ADD игнорирует повтор id', () => {
    const next = tripsReducer({ trips: [t1] }, { type: 'ADD', trip: { ...t1, country: 'FRA' } });
    expect(next.trips).toHaveLength(1);
  });
  it('ADD игнорирует повтор страны + начала', () => {
    const next = tripsReducer({ trips: [t1] }, { type: 'ADD', trip: { ...t2, country: 'ITA', start: '2027-04-01' } });
    expect(next.trips).toHaveLength(1);
  });
  it('ADD сортирует по дате начала', () => {
    const next = tripsReducer({ trips: [t2] }, { type: 'ADD', trip: t1 });
    expect(next.trips[0]).toBe(t1);
    expect(next.trips[1]).toBe(t2);
  });
  it('ADD не более 10', () => {
    let state = initialTrips;
    for (let i = 0; i < 12; i++) {
      const m = String(i + 1).padStart(2, '0');
      state = tripsReducer(state, {
        type: 'ADD',
        trip: { ...t1, id: String(i), start: `2027-${m}-01`, end: `2027-${m}-05` },
      });
    }
    expect(state.trips).toHaveLength(10);
  });
  it('REMOVE удаляет по id', () => {
    const next = tripsReducer({ trips: [t1, t2] }, { type: 'REMOVE', id: '1' });
    expect(next.trips).toHaveLength(1);
    expect(next.trips[0].id).toBe('2');
  });
  it('SET_DAILY меняет сумму', () => {
    const next = tripsReducer({ trips: [t1] }, { type: 'SET_DAILY', id: '1', daily: 999 });
    expect(next.trips[0].daily).toBe(999);
  });
  it('SET_DAILY отрицательная игнорируется', () => {
    const next = tripsReducer({ trips: [t1] }, { type: 'SET_DAILY', id: '1', daily: -1 });
    expect(next.trips[0].daily).toBe(100);
  });
});

describe('encodeTrip / decodeTrip', () => {
  it('кодирует и раскодирует поездку', () => {
    const trip = { country: 'TUR', start: '2027-03-01', end: '2027-03-05', daily: 1500 };
    const search = encodeTrip(trip);
    expect(search).toBe('?c=TUR&s=2027-03-01&e=2027-03-05&d=1500');
    expect(decodeTrip(search)).toEqual(trip);
  });
  it('страна не 3 заглавные → null', () => {
    expect(decodeTrip('?c=tur&s=2027-03-01&e=2027-03-05&d=100')).toBeNull();
    expect(decodeTrip('?c=ITALY&s=2027-03-01&e=2027-03-05&d=100')).toBeNull();
  });
  it('неверные даты → null', () => {
    expect(decodeTrip('?c=TUR&s=2027-02-30&e=2027-03-01&d=100')).toBeNull();
  });
  it('неверная сумма → 0', () => {
    expect(decodeTrip('?c=TUR&s=2027-03-01&e=2027-03-05&d=abc')).toBe(0);
  });
});

describe('constants', () => {
  it('MAX_TRIP_DAYS = 30, MAX_TRIPS = 10', () => {
    expect(MAX_TRIP_DAYS).toBe(30);
    expect(MAX_TRIPS).toBe(10);
  });
});
