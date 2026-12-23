# Планировщик поездки · МП11 (Итоговая лабораторная работа, ITSTEP)

Многостраничное приложение на React + Vite, опубликованное на Vercel. Пользователь выбирает страну, даты и сумму расходов в день, а приложение собирает на одной странице всё, чтобы решить «ехать или нет»:
- можно ли добраться по суше и через сколько границ (граф + BFS, МП7),
- какая погода будет в столице с оценкой дня (МП8),
- какие праздники выпадают на поездку (МП10),
- сколько это стоит в тенге (МП3, курсы к KZT).

Поездки сохраняются в `localStorage` и ими можно поделиться ссылкой (`/trip?c=…&s=…&e=…&d=…`).

## Вариант
Номер в журнале = **11** → страна по умолчанию **Италия (ITA)**. Задача варианта (стр. 11 таблицы): *«Блок «Что вы пропустите дома»: праздники Казахстана на даты поездки»*.

## Контракты и тесты
- `src/lib/trip.js` — чистый контракт раздела 6 (`tripDates`, `currencyOf`, `toKzt`, `tripBudget`, `pickCapital`, `holidaysInTrip`, `splitByForecast`, `pluralRu`, `routeLabel`, `tripsReducer`, `encodeTrip`/`decodeTrip`).
- `src/lib/borders.js` — граф стран + `shortestPath` (перенесено из МП7).
- `src/lib/weekend.js` — `dayScore` / `weatherLabel` (перенесено из МП8).
- Тесты: `npx vitest` — 66 тестов зелёных (включая свои тесты на `trip.js`, `borders.js`, `weekend.js`).

## API (5 источников, каждый с своим кешем и отдельными ошибками)
1. Страны — `world-countries@5.1.0/countries.json` (1 раз за сессию)
2. Геокодинг столицы — `geocoding-api.open-meteo.com/v1/search`
3. Прогноз — `api.open-meteo.com/v1/forecast` (кеш 30 мин)
4. Праздники — `date.nager.at/api/v3/PublicHolidays/{year}/{cca2}` (кеш 24 ч)
5. Курсы к тенге — `@fawazahmed0/currency-api …/currencies/kzt.json` (кеш 24 ч)

Независимые запросы запускаются одновременно через `Promise.allSettled`; прогноз — цепочка после геокодинга. Недоступность одного API не ломает страницу.

## Журнал данных (страна варианта — Италия)

**(а) Валюта.** `currencyOf(Италия)` → `"EUR"`. Код, начинающийся с `IT`, среди валют нет, поэтому берётся первый по алфавиту из всех — EUR. Источник: `src/lib/fixtures/italy_country.json`.

**(б) Геокодинг.** Запрос на английское название столицы `Rome` вернул 2 результата: Рим (Италия, `PPLC`, 41.9028/12.4964) и Рим (США, `PPLA`). `pickCapital` выбрал первый с `country_code === "IT"` и `feature_code === "PPLC"` — Рим, Италия. Источник: `src/lib/fixtures/rome_geocoding.json`.

**(в) Праздники.** Для Италии (`IT`) в Nager.Date праздники есть (например, `2027-04-10` Пасха, `2027-04-25` День освобождения). Если бы API вернул 404 — блок показывал бы «нет данных о праздниках», а не ошибку страницы. Источник: `src/lib/fixtures/italy_holidays_2027.json`.

**(г) Курс валюты.** В `kzt.json` есть курс EUR: `kzt.eur = 0.0018` (1 ₸ = 0.0018 EUR). Бюджет считается: сумма в валюте ÷ курс → ₸. Если курса нет — бюджет не считается, пользователь видит причину. Источник: `src/lib/fixtures/kzt_rates.json`.

## Как запустить
```bash
npm install
npm run dev        # http://localhost:5173
npm run test       # vitest (все тесты)
npm run build      # сборка под Vercel
```

## Деплой
Сборка разворачивается на Vercel (`vercel.json` — SPA rewrite на `index.html`, чтобы `/trip?c=…` не давал 404 при обновлении).

Ссылка на репозиторий: https://github.com/S1lence926/trip_plan
Ссылка на сайт (Vercel): https://trip-plan-swart-delta.vercel.app

Production-ветка в Vercel: `main` (SPA rewrite из `vercel.json`).
