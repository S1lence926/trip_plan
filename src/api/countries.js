/* Набор стран — 1 раз за сессию. */

const URL = 'https://cdn.jsdelivr.net/npm/world-countries@5.1.0/countries.json';
let promise = null;

export async function loadCountries() {
  if (!promise) {
    promise = fetch(URL).then(async (r) => {
      if (!r.ok) throw new Error(`Страны не загружены (${r.status})`);
      return r.json();
    });
  }
  return promise;
}
