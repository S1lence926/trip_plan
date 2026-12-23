/* src/components/Home.jsx — страница / : выбор страны, дат, суммы в день. */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadCountries } from '../api/countries.js';
import { currencyOf, tripDates } from '../lib/trip.js';

export default function Home() {
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState(null);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [daily, setDaily] = useState('');
  const [msg, setMsg] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadCountries()
      .then(setCountries)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = countries.filter(
    (c) =>
      (c.translations?.rus?.common || '').toLowerCase().includes(q) ||
      (c.name?.common || '').toLowerCase().includes(q) ||
      c.cca2.toLowerCase().includes(q) ||
      c.cca3.toLowerCase().includes(q)
  );

  const code = country ? currencyOf(country) : null;

  function handleCreate(ev) {
    ev.preventDefault();
    if (!country) { setMsg('Выберите страну из списка'); return; }
    const dates = tripDates(start, end);
    if (!dates) { setMsg('Неверные даты: поездка должна быть от 1 до 30 дней'); return; }
    const d = Number(daily);
    if (!Number.isFinite(d) || d < 0) { setMsg('Введите корректную сумму в день'); return; }
    setMsg(null);
    navigate(
      `/trip?${new URLSearchParams({ c: country.cca3, s: start, e: end, d: String(d) }).toString()}`
    );
  }

  if (loading) return <div className="card">Загрузка списка стран…</div>;
  if (error) return <div className="card"><p className="err">Ошибка: {error}</p></div>;

  return (
    <div className="container">
      <header>
        <span className="flag" aria-hidden="true">🧳</span>
        <div>
          <h2>Планировщик поездки</h2>
          <p className="muted">Соберите по одной странице всё, чтобы решить &laquo;ехать или нет&raquo;.</p>
        </div>
      </header>

      <div className="card">
        <h2>Новая поездка</h2>
        {msg && <p className="err">{msg}</p>}
        <form onSubmit={handleCreate}>
          <label>Поиск страны</label>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Например: Италия, Италия, ITA"
          />
          <div style={{ maxWidth: 320, marginTop: 8 }}>
            {filtered.map((c) => (
              <button
                key={c.cca3}
                type="button"
                className="ghost secondary"
                onClick={() => {
                  setCountry(c);
                  setQuery(c.translations?.rus?.common || c.name?.common || c.cca3);
                }}
                style={{ width: '100%', background: 'transparent', border: 'none', padding: '6px 8px', cursor: 'pointer', textAlign: 'left' }}
              >
                {c.translations?.rus?.common || c.name?.common || c.cca3} ({c.cca3})
              </button>
            ))}
          </div>
          {country && (
            <>
              <p className="muted" style={{ margin: '8px 0 4px' }}>
                Страна: {country.translations?.rus?.common || country.name?.common || country.cca3} ({country.cca3}) &nbsp;
                <span className="badge">Валюта: {code || '—'}</span>
              </p>
              <label>Дата начала</label>
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
              <label>Дата конца</label>
              <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
              <label>Сумма в день ({code || 'локальная валюта'})</label>
              <input type="number" value={daily} onChange={(e) => setDaily(e.target.value)} min="0" step="1" />
              <button type="submit">Создать поездку</button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
