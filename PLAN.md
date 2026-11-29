# Travel Planner — план

## Архітектура
- **Клієнт без бекенду.** Vite + React 18 + TS strict. Усі публічні API віддають `Access-Control-Allow-Origin: *`, тому проксі не потрібен.
- **Стан:** Zustand з persist (тема, мова, валюта, історія, чекліст речей). Параметри поїздки живуть в URL (`?from=…&to=…`), тож план можна відкрити за посиланням.
- **Дані:** кожне джерело — адаптер у `src/providers/*` з єдиним інтерфейсом `Provider<In, Out>`. Відповіді проходять через zod (`lib/http.ts` → `fetchJson(url, schema, {timeout})`). Кешування — TanStack Query; геокодинг додатково кешується в localStorage.
- **Ланцюжки fallback:** `withFallback([a, b, c])` повертає результат першого провайдера, що відпрацював, і назву джерела.
  - Транспорт: Transitous (реальний розклад) → оцінка за відстанню; авто — OSRM → great-circle × 1.3.
  - Житло: Overpass (2 дзеркала, таймаут 8 с) → Photon `osm_tag=tourism:*`.
  - Погода: Open-Meteo forecast (≤16 днів) + Archive (кліматична норма за 3 минулі роки) з позначкою для кожного дня окремо.
  - Курси: Frankfurter (ECB) → open.er-api.com (там є UAH).
  - Пам'ятки: Wikipedia geosearch (uk → en) + опційно OpenTripMap.
  - Країна: локальний довідник `data/countries.ts`, бо RestCountries v3 вимкнено, а v5 вимагає ключ.
- **Ціни:** `src/pricing/` — чисті функції + `config.ts` з усіма коефіцієнтами. Скоринг ціна/якість: min-max нормалізація зважених критеріїв і текстове пояснення бейджа.
- **Відмовостійкість:** кожна секція має власний запит, skeleton і ErrorBoundary. Якщо одне API впало, решта сторінки працює.

## Структура
```
src/
  app/            App, провайдери, хедер, тема
  components/ui/  Card, Badge, Button, Skeleton, Tooltip, Section, EmptyState, ErrorBoundary
  features/
    search/       Hero, SearchForm, CityAutocomplete, Surprise, RecentSearches
    plan/         PlanPage, usePlan (оркестрація запитів)
    transport/    TransportSection
    lodging/      LodgingSection
    weather/      WeatherSection
    places/       PlacesSection, PlacesMap
    budget/       BudgetPanel (donut), MobileBudgetSheet
    extras/       Packing, Converter, CountryFacts, Phrases, Holidays, Daylight, Countdown
  providers/      geocoding, weather, transport, lodging, poi, rates, holidays, paid (stub)
  pricing/        config, transport, lodging, budget, score, deeplinks (+ тести)
  data/           countries, surprise-cities
  i18n/           uk, en
  lib/            http, cache, geo, dates, url
e2e/              plan.spec.ts, screenshots.spec.ts
```

## Етапи
1. Скелет, конфіги (lint/test/build зелені).
2. pricing + scoring + unit-тести.
3. Провайдери з zod і fallback.
4. UI: герой, форма, секції плану, сайдбар бюджету.
5. Фішки, i18n, теми, друк і поширення.
6. e2e (Київ → Краків, +14 днів), скріншоти, виправлення за ними.
7. README.
