/* src/components/TripList.jsx — страница /trips: сохранённые поездки, reducer + localStorage. */

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTrips } from './useTrips.js';
import { tripDates } from '../lib/trip.js';

export default function TripList() {
  const navigate = useNavigate();
  const { state, addTrip, removeTrip, setDaily, tripLink } = useTrips();

  useEffect(() => {
    // сохранение в localStorage уже в useTrips (reducer → хранилище); здесь синхронизируем чтение
  }, []);

  const [editId, setEditId] = useState(null);
  const [editDaily, setEditDaily] = useState('');

  function handleSaveDaily(id) {
    const d = Number(editDaily);
    if (!Number.isFinite(d) || d < 0) return;
    setDaily(id, d);
    setEditId(null);
  }

  return (
    <div className="container">
      <header>
        <h2>Мои поездки</h2>
        <Link to="/" style={{ marginLeft: 'auto' }}>← Новая поездка</Link>
      </header>

      {state.trips.length === 0 ? (
        <div className="card">Сохранённых поездок пока нет.</div>
      ) : (
        <ul className="list">
          {state.trips.map((t) => {
            const dates = tripDates(t.start, t.end);
            const days = dates ? dates.length : 0;
            const editing = editId === t.id;
            return (
              <li key={t.id}>
                <div>
                  <div style={{ fontWeight: 700 }}>
                    <Link to={`/trip?${tripLink(t)}`}>{t.country}</Link>
                  </div>
                  <div className="muted">
                    {t.start} → {t.end} &nbsp;·&nbsp; {days} дн. &nbsp;·&nbsp; {t.daily} в день
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {editing ? (
                    <>
                      <input value={editDaily} onChange={(e) => setEditDaily(e.target.value)} style={{ width: 110 }} />
                      <button type="button" onClick={() => handleSaveDaily(t.id)}>Сохранить</button>
                      <button type="button" className="ghost" onClick={() => setEditId(null)}>Отмена</button>
                    </>
                  ) : (
                    <>
                      <button type="button" className="secondary" onClick={() => { setEditId(t.id); setEditDaily(String(t.daily)); }}>Сумма</button>
                      <button type="button" className="secondary" onClick={() => navigator.clipboard.writeText(window.location.origin + tripLink(t)).then(() => alert('Ссылка скопирована'))}>Копировать ссылку</button>
                      <button type="button" className="ghost secondary" onClick={() => removeTrip(t.id)}>Удалить</button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
