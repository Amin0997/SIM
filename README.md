# MegaTon (sim) — продажа номеров МегаФона

Сайт сервиса **MegaTon**: свободные номера МегаФона (любой номер и любой тариф доступны и как
**eSIM**, и **в салоне**), подбор по последним цифрам, корзина и оформление, тарифы — вторым шагом.
Плюс **админ-панель**, где добавляются номера (со скидками) и тарифы с пакетами, и **бэкенд** с
настоящим API и JSON-хранилищем.

Фронтенд: **React 19 + TypeScript + Vite + Tailwind CSS + Redux Toolkit + React Router +
Radix UI + Framer Motion + React Hook Form/Zod**, e2e на **Playwright**.
Бэкенд: **Node.js (ESM) + Express 5 + TypeScript + Zod**, хранилище — JSON-файл (без ORM и без
native-модулей), тесты на **node:test + supertest**.

## Запуск

Нужны два процесса: API (порт **4001**) и витрина (Vite, порт **5173**).

**Вариант 1 — два терминала:**

```bash
# терминал 1 — API
cd server
npm install
npm run dev          # http://localhost:4001 (tsx watch, перезапуск на изменения)

# терминал 2 — сайт
cd app
npm install
npm run dev          # http://localhost:5173
```

**Вариант 2 — одной командой из `app/`:**

```bash
cd app && npm install
npm run dev:all      # concurrently поднимает server (4001) + vite (5173)
```

Сайт ходит на относительный `/api/...`, Vite проксирует его на `http://localhost:4001`
(см. `app/vite.config.ts`). Переопределить адрес API можно переменной
`MEGATON_API_URL` перед `npm run dev`.

- Витрина: `/` · `/numbers` · `/tariffs` · `/how` · `/faq` · `/checkout`
- Админка: `/admin` — пароль по умолчанию **`admin`**
- API health-check: <http://localhost:4001/api/health>

### База данных и демо-данные

- База — JSON-файл **`server/data/db.json`** (создаётся автоматически при первом старте,
  атомарная запись «tmp + rename»). Секрет для подписи токенов — `server/data/.secret`.
- Сбросить данные (каталог и заказы очищаются, карточки-витрины — к трём заглушкам, пароль сохраняется):

  ```bash
  cd server
  npm run seed                    # очистка каталога/заказов, пароль остаётся прежним
  npm run seed -- --reset-password # плюс сброс пароля администратора на 'admin'
  ```

  Остановите `npm run dev` перед сбросом: запущенный сервер держит свою копию данных в памяти
  и перезапишет файл. Альтернатива без остановки — `POST /api/reset` с Bearer-токеном
  (кнопки в админке нет — по требованию заказчика блок сброса убран).
- Пароль администратора хранится **только как scrypt-хэш** в `db.json`.
- JSON-хранилище рассчитано на **один процесс-владелец** (dev-сервер). Не запускайте два сервера
  на одну папку `data/`.

### Тесты и сборка

```bash
cd server && npm test        # 56 тестов / ~190 проверок: API, авторизация, заказы, persistence
cd server && npm run build   # tsc -> server/dist, затем `npm start`
cd app && npm run build
cd app && npm run test:e2e   # Playwright, desktop + mobile
```

## API (кратко)

Все ответы — JSON. Ошибки единого формата:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Проверьте поля запроса",
             "details": [{ "path": "number", "message": "Номер должен содержать 10 цифр..." }] } }
```

Коды: `400` плохой запрос/валидация, `401` нет или протух токен, `404` не найдено,
`409` конфликт (дубликат номера, товар снят с продажи).

| Метод и путь | Доступ | Описание |
|---|---|---|
| `GET /api/health` | публично | статус, пути к базе, счётчики |
| `POST /api/auth/login` | публично | `{password}` -> `{token, expiresAt, admin}` |
| `GET /api/auth/me` | Bearer | проверка сессии |
| `POST /api/auth/logout` | Bearer | выход |
| `POST /api/auth/change-password` | Bearer | `{currentPassword?, newPassword}` -> новый токен (старый отзывается) |
| `GET /api/numbers?active=&category=&q=&sort=` | публично | каталог активных номеров |
| `GET /api/numbers/:id` | публично | карточка номера |
| `POST /api/numbers` | Bearer | создать номер (digits/suffix считаются из номера) |
| `PATCH /api/numbers/:id` | Bearer | частичное обновление, `manualPrice: null` снимает ручную цену |
| `DELETE /api/numbers/:id` | Bearer | удалить |
| `GET /api/categories` | публично | справочник категорий номеров |
| `POST /api/categories` | Bearer | добавить категорию |
| `DELETE /api/categories/:id` | Bearer | удалить категорию (если в ней нет номеров) |
| `GET /api/storefront-cards` | публично | карточки-витрины на главной (карусель) |
| `POST /api/storefront-cards` | Bearer | добавить карточку |
| `PUT /api/storefront-cards/:id` | Bearer | заменить карточку |
| `DELETE /api/storefront-cards/:id` | Bearer | удалить карточку |
| `GET /api/tariffs?active=&popular=&q=&sort=` | публично | каталог тарифов |
| `GET /api/tariffs/:id` | публично | карточка тарифа |
| `POST/PATCH/DELETE /api/tariffs[/:id]` | Bearer | CRUD тарифов с пакетами |
| `POST /api/orders` | публично | заказ: `{customer, items:[{kind,id,qty}]}`, итог считает сервер |
| `GET /api/orders?q=&limit=` | Bearer | заказы + `totalSum` |
| `DELETE /api/orders/:id` | Bearer | удалить заказ |
| `POST /api/reset` | Bearer | сброс демо-данных (аналог `npm run seed`) |

Формат получения (eSIM/салон) **не является свойством товара** и в API не передаётся: он
выбирается в заказе (`customer.delivery`: `"eSIM"` или `"салон"`). `popular` у номера —
тумблер «Популярные номера этой недели», у тарифа — бейдж «хит»; сортировки по популярности нет.
Подробная документация — [server/README.md](server/README.md), фронтенд — [app/README.md](app/README.md).

## Что внутри

- **Номера — основной продукт:** каталог из таблицы заказчика — 312 номеров в категориях
  «Серебро» (77, по 1500 ₽) и «Бронза» (235, по 700/900 ₽), 34 из них — «Популярные этой недели».
  Подбор по последним 4 цифрам
  с подсветкой совпадений, фильтры по категориям/цене/скидкам, детальная карточка.
  Скидка — в процентах или ручная цена; итог считает API.
- **Категории:** справочник в админке (добавление/удаление), категории сразу появляются
  в фильтрах витрины и в бейджах карточек номеров. Номер без категории добавить нельзя.
- **Тарифы — шаг 2:** каталог тарифов с пакетами, сравнение, подбор за 3 вопроса («Подобрать тариф»).
- **Корзина и заказ:** drawer, номер + тариф, оформление с валидацией, экран успеха с номером заказа,
  заказ сохраняется на сервере.
- **Админ-панель:** вход по паролю (Bearer-токен), CRUD номеров (скидка в процентах или ручная цена,
  теги, активность), CRUD тарифов с пакетами, заказы, смена пароля.
- **Витрина (админка):** коллекция карточек справа на главной (до 12) — номер, название и
  цена тарифа, интернет/минуты/СМС, безлимиты и отдельный тогл «Безлимит на соцсети».
  На главной карточки лежат стопкой из трёх и листаются стрелками.
- **Мобильный UX:** короткие нижние табы 56 px, крупные тап-таргеты, плавные анимации
  (framer-motion, `prefers-reduced-motion`), скелетоны, пустые состояния.
- **Данные:** серверный API + JSON-файл `server/data/db.json`; правки из админки сразу видны на витрине.
- **Бренд:** «MegaTon» + маленький «sim»; логотип-плейсхолдер — `app/public/logo.svg`.
- Только МегаФон как оператор; бейджей «свободные номера» и блока «Популярные номера» нет.

## Структура репозитория

```
server/              API: Express 5 + TypeScript + JSON-хранилище
  src/               config, db (json store), routes, schemas (zod), seed, index.ts
  data/              db.json и .secret (создаются автоматически, в git не попадают)
  test/              node:test + supertest
app/                 React-приложение (витрина + админка + e2e)
  src/               исходники
  e2e/               Playwright-тесты
  screenshots/audit/ скриншоты UI-аудита
README.md            этот файл
```

## Важно

Демонстрационный проект: номера, тарифы, отзывы и заказы — вымышленные, оплата не подключена.
Не является публичной офертой.



## Прод-деплой (Supabase Cloud + GitHub Pages) — уже опубликовано

**Живой сайт:** https://amin0997.github.io/SIM/ · **Supabase-проект:** `SIM` (ref `evhktkrumvthuywxosvs`, West EU Ireland)

Как устроено:
- фронтенд — статическая сборка `app/dist` (base `/SIM/`), лежит в ветке `gh-pages`, Pages раздаёт её как «Deploy from a branch»;
- данные — Supabase Postgres: `numbers`, `tariffs`, `tariff_packages`, `orders`, `order_items`, RLS, RPC `create_order`/`complete_order`;
- админка — Supabase Auth (`admin@megaton.local`, пароль `megaton`);
- запросы фронта идут в `https://evhktkrumvthuywxosvs.supabase.co` (см. `app/src/api/config.ts`).

Что уже применено в Supabase (миграции в `supabase/migrations/`, записаны в `schema_migrations`):
схема + generated `final_price`, 27 RLS-политик, RPC, справочник категорий и 3 карточки-витрины.
Админ-пользователь создан в Auth и добавлен в `admin_users`.

### Как обновить прод
1. Собрать: `cd app && VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... VITE_ADMIN_EMAIL=admin@megaton.local VITE_BASE_PATH=/SIM/ npm run build`
2. Опубликовать: содержимое `app/dist` (+ `.nojekyll`) — в ветку `gh-pages` (`git push --force`), Pages пересоберёт автоматически.

### Автодеплой (CI)
Готовый workflow лежит в `.github/workflows.disabled/deploy-pages.yml` — GitHub не даёт
пушить в `.github/workflows/**` токеном без scope `workflow`. Как включить — см.
`.github/workflows.disabled/README.md` (1 минута через веб-интерфейс GitHub).
Секреты Actions уже заданы: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ADMIN_EMAIL`.

### Изменения в Supabase
```bash
cd supabase && supabase link --project-ref evhktkrumvthuywxosvs
supabase db push --remote --include-seed   # при наличии DB-пароля; иначе см. supabase/README.md
```
