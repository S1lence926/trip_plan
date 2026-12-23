/* src/components/TripPage.jsx — страница /trip?c=…&s=…&e=…&d=… */

import { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { decodeTrip, tripDates, splitByForecast, holidaysInTrip, tripBudget, currencyOf, routeLabel } from '../lib/trip.js';
import { shortestPath } from '../lib/borders.js';
import { dayScore, weatherLabel } from '../lib/weekend.js';
import { loadCountries } from '../api/countries.js';
import { loadTrip } from '../api/loadTrip.js';
import { useTrips } from './useTrips.js';
import NotFound from './NotFound.jsx';

const FROM_CCA3 = 'KAZ'; // пользователь планирует из Казахстана (тенге)

export default function TripPage() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const { addTrip } = useTrips();

  const parsed = decodeTrip(search);
  if (!parsed) return <NotFound search={search} />;

  const { country: cca3, start, end, daily } = parsed;

  const [countries, setCountries] = useState([]);
  const [countriesReady, setCountriesReady] = useState(false);
  const [country, setCountry] = useState(null);
  const [trip, setTrip] = useState(null);
  const [tripError, setTripError] = useState(null);

  // загрузка справочника стран — один раз
  useEffect(() => {
    loadCountries().then(setCountries).then(() => setCountriesReady(true)).catch(() => setCountriesReady(true));
  }, []);

  // загрузка данных поездки — когда страны готовы
  useEffect(() => {
    if (!countriesReady) return;
    let cancelled = false;
    (async () => {
      try {
        const d = tripDates(start, end);
        const c = countries.find((x) => x.cca3 === cca3);
        if (!c) throw new Error('Страна не найдена в справочнике');
        setCountry(c);
        const data = await loadTrip(c, d);
        if (!cancelled) setTrip(data);
      } catch (e) {
        if (!cancelled) setTripError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cca3, start, end, countriesReady]);

  if (!country || !trip) {
    return (
      <div className="container">
        <div className="card">Загрузка поездки…</div>
      </div>
    );
  }
  if (tripError) {
    return (
      <div className="container">
        <div className="card">
          <h2>Ошибка загрузки</h2>
          <p className="err">{tripError}</p>
          <button className="secondary" onClick={() => navigate('/')}>Вернуться назад</button>
        </div>
      </div>
    );
  }

  const dates = tripDates(start, end);
  const code = currencyOf(country);
  const rates = trip.currencies.data ? trip.currencies.data.kzt : null;
  const budget = rates ? tripBudget({ dailyLocal: daily, days: dates.length, code, rates, extraKzt: 0 }) : null;

  // маршрут по суле из Казахстана
  let path = null;
  try {
    path = shortestPath(FROM_CCA3, cca3, countries);
  } catch (e) {
    path = null;
  }

  // разбивка по прогнозу
  const { forecast, beyond } = splitByForecast(dates, new Date().toISOString().slice(0, 10));
  const dailyForecast = {};
  if (trip.forecast.data && trip.forecast.data.daily) {
    const fd = trip.forecast.data.daily;
    fd.time.forEach((d, i) => {
      dailyForecast[d] = {
        tmax: fd.temperature_2m_max[i],
        tmin: fd.temperature_2m_min[i],
        precip: fd.precipitation_probability_max[i],
        sun: (fd.sunshine_duration[i] || 0) / 3600,
        wind: fd.wind_speed_10m_max[i],
      };
    });
  }

  const holidayList = holidaysInTrip(trip.holidays.data || [], dates);

  return (
    <div className="container">
      <header>
        <Link to="/trips">← Мои поездки</Link>
        <div style="marginLeft: auto;">
          <button
            className="secondary"
            onClick={() => {
              const t = { id: Date.now().toString(), country: cca3, start, end, daily };
              const ok = tripDates(t.start, t.end);
              if (ok) {
                addTrip(t);
                navigate(`/trips`);
              }
            }}
          >
            Сохранить поездку
          </button>
        </div>
      </header>

      <div className="card">
        <div className="row">
          <img className="flag" src={`https://flagcdn.com/w80/${country.cca2.toLowerCase()}.png`} alt="" />
          <div>
            <h2 style="margin: 0 0 4px 0;">{country.translations?.rus?.common || country.name?.common || country.cca3}</h2>
            <div className="muted">{country.cca3} &nbsp;·&nbsp; {start} → {end} ({dates.length} дн.) &nbsp;·&nbsp; {daily} {code || ''} /день</div>
          </div>
        </div>
      </div>

      {/* Маршрут */}
      <div className="card">
        <h2>Маршрут по суше</h2>
        <p>{routeLabel(path)}</p>
        {path && path.length > 1 && (
          <div className="muted">
            {path.map((c3) => {
              const cn = countries.find((x) => x.cca3 === c3);
              return cn ? (cn.translations?.rus?.common || cn.name?.common || c3) : c3;
            }).join(' → ')}
          </div>
        )}
      </div>

      {/* Погода */}
      <div className="card">
        <h2>Погода в столице ({country.capital})</h2>
        {trip.forecast.error ? (
          <p className="err">Прогноз недоступен: {trip.forecast.error.message}</p>
        ) : (
          <div className="grid">
            {dates.map((d) => {
              const isBeyond = beyond.includes(d);
              const fd = dailyForecast[d];
              const score = fd ? dayScore({ temp: fd.tmax, precipProbability: fd.precip, sunshineHours: fd.sun, windSpeed: fd.wind }) : null;
              return (
                <div key={d} className="card" style="padding: 12px;">
                  <div style="font-weight: 700;">{d}</div>
                  {isBeyond ? (
                    <p className="muted">Прогноза пока нет (дальше сегодня + 15 дн.)</p>
                  ) : fd ? (
                    <div>
                      <div>{Math.round(fd.tmin)}…{Math.round(fd.tmax)} °C</div>
                      <div className="muted">осадки {fd.precip}% &nbsp;·&nbsp; солнце {fd.sun.toFixed(0)} ч &nbsp;·&nbsp; {weatherLabel(score)}</div>
                    </div>
                  ) : (
                    <p className="err">Нет данных о погоде</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Праздники */}
      <div className="card">
        <h2>Праздники в поездке ({country.cca3})</h2>
        {trip.holidays.error ? (
          <p className="err">Праздники недоступны: {trip.holidays.error.message}</p>
        ) : holidayList.length === 0 ? (
          <p className="muted">Нет公 holidays в эти даты (или данные отсутствуют).</p>
        ) : (
          <ul className="list">
            {holidayList.map((h) => (
              <li key={h.date + h.name}>
                <span>{h.date}</span>
                <span>{h.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Бюджет */}
      <div className="card">
        <h2>Бюджет</h2>
        {trip.currencies.error ? (
          <p className="err">Курсы недоступны: {trip.currencies.error.message}</p>
        ) : budget ? (
          <div className="row">
            <div>
              <div className="muted">Всего в локальной валюте</div>
              <div style="font-size: 20px; font-weight: 700;">{budget.totalLocal} {code}</div>
            </div>
            <div>
              <div className="muted">Всего в тенге (1 ₸ = {code ? (1 / rates[code.toLowerCase()]).toFixed(6) : '—'})</div>
              <div style="font-size: 20px; font-weight: 700;">{budget.totalKzt} ₸</div>
            </div>
          </div>
        ) : (
          <p className="err">Бюджет не считается: нет курса валюты {code || '—'}.</p>
        )}
      </div>
    </div>
  );
}
