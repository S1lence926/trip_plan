/* src/lib/weekend.js — перенесено из МП8.
Оценка комфорта погоды за день: чистая функция от полей прогноза Open-Meteo.
*/

export function dayScore(day) {
  const d = day || {};
  const temp = Number(d.temp);
  const precip = Number(d.precipProbability);
  const sun = Number(d.sunshineHours);
  const wind = Number(d.windSpeed);

  let score = 0;

  if (!Number.isNaN(temp)) {
    if (temp >= 18 && temp <= 26) score += 3;
    else if (temp >= 10 && temp < 18) score += 2;
    else if (temp >= 0 && temp < 10) score += 1;
  }

  if (!Number.isNaN(precip)) {
    if (precip < 10) score += 2;
    else if (precip < 50) score += 1;
  }

  if (!Number.isNaN(sun)) {
    if (sun >= 8) score += 2;
    else if (sun >= 4) score += 1;
  }

  if (!Number.isNaN(wind)) {
    if (wind < 10) score += 1;
    else if (wind >= 20) score -= 1;
  }

  return score;
}

export function weatherLabel(score) {
  if (score >= 7) return 'Отличная';
  if (score >= 5) return 'Хорошая';
  if (score >= 3) return 'Прохладная';
  return 'Неблагоприятная';
}
