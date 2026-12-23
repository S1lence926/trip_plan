/* src/components/useTrips.js — поездки через useReducer + localStorage (try/catch). */

import { useReducer, useEffect, useCallback } from 'react';
import { tripsReducer, initialTrips, encodeTrip } from '../lib/trip.js';

const STORAGE_KEY = 'trip-planner:trips';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.trips)) return { trips: parsed.trips };
    }
  } catch (e) {
    // игнорируем ошибки чтения localStorage
  }
  return initialTrips;
}

export function useTrips() {
  const [state, dispatch] = useReducer(tripsReducer, null, loadFromStorage);

  // сохраняем в localStorage при каждом изменении (try/catch)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // игнорируем ошибки записи
    }
  }, [state]);

  const addTrip = useCallback((trip) => dispatch({ type: 'ADD', trip }), []);
  const removeTrip = useCallback((id) => dispatch({ type: 'REMOVE', id }), []);
  const setDaily = useCallback((id, daily) => dispatch({ type: 'SET_DAILY', id, daily }), []);
  const tripLink = useCallback((trip) => encodeTrip(trip), []);

  return { state, dispatch, addTrip, removeTrip, setDaily, tripLink };
}
