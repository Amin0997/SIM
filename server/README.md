# MegaTon API (server/)

Бэкенд сервиса **MegaTon**: Express 5 + TypeScript (ESM) + Zod, хранилище — **JSON-файл**
(`data/db.json`), без ORM и без native-модулей (никакого better-sqlite3).
Тесты — **node:test + supertest** на временной папке данных.

## Запуск

```bash
cd server
npm install
npm run dev          # http://127.0.0.1:4001 — tsx watch
npm run build        # tsc -> dist/
npm start            # node dist/index.js (прод-запуск собранного)
npm test             # 56 тестов (~190 проверок): API, auth, заказы, persistence
npm run seed         # сброс демо-данных (остановите dev-сервер)
npm run seed -- --reset-password   # + вернуть пароль 'admin'
```

Скрипты диагностики (запускать при живом сервере):
`node scripts/smoke.mjs` — сквозной curl-подобный тест всех эндпоинтов;
`node scripts/restart-check.mjs create|verify <file>` — проверка персистентности после
перезапуска процесса.

## Настройки (env, необязательны)

| Переменная | По умолчанию | Смысл |
|---|---|---|
| `PORT` | `4001` | порт HTTP |
| `HOST` | `127.0.0.1` | интерфейс (`0.0.0.0` — по сети) |
| `DATA_DIR` | `./data` | каталог с `db.json` и `.secret` |
| `CORS_ORIGIN` | dev-список (`localhost:5173/5174/5180...`) | через запятую; `*` — разрешить всё |
| `TOKEN_SECRET` | генерируется в `data/.secret` | секрет HMAC-подписи токенов |
| `TOKEN_TTL_HOURS` | `12` | срок жизни токена |
| `ADMIN_PASSWORD` | `admin` | пароль при **первом** создании базы |

`server/.env` подхватывается автоматически (см. `.env.example`).

## Модель данных

`format`/`formats` **удалены**: любой номер и любой тариф доступны и как eSIM, и в салоне.
Способ получения — свойство заказа (`customer.delivery`), а не товара.

```ts
PhoneNumber { id, number, digits, suffix, basePrice, discountPercent(0..90),
              manualPrice|null, category /* название из categories */,
              tags[], description?, popular, active, createdAt }
Category    { id, name /* уникальное, на него ссылается number.category */, createdAt }
StorefrontCard { id, sortOrder, number, digits, tariffName, tariffPrice|null,
              internetGb, internetUnlimited, minutes, minutesUnlimited,
              sms, smsUnlimited, socialUnlimited, active, updatedAt }
Tariff      { id, name, price, oldPrice|null, description, popular /* бейдж «хит» */,
              packages[{ id, title, internetGb|'Безлимит', minutes|'Безлимит',
                         sms|'Безлимит', socialUnlimited, priceAddon? }], active, createdAt }
Order       { id 'MT-XXXX', createdAt, items[{ kind, id, qty, title, unitPrice, lineTotal }],
              total, customer { name, phone, email, delivery, city } }
```

У номера `popular` — тумблер «Популярные номера этой недели» (бейдж на главной),
сортировки по нему нет. У тарифа `popular` — только бейдж «хит».
В ответах номера дополнительно приходит вычисляемое `finalPrice` = `manualPrice ?? round(basePrice*(1-discount/100))`.

## Эндпоинты

Все ответы — JSON. Мутирующие админ-эндпоинты и `GET /api/orders` требуют
`Authorization: Bearer <token>`.

### Health

```
GET /api/health -> 200
{ "status":"ok", "name":"megaton-api", "version":1, "uptimeSec":12, "port":4001,
  "storage": { "driver":"json-file", "file":"...\\data\\db.json", "ready":true },
  "counts": { "numbers":0, "numbersActive":0, "tariffs":0, "tariffsActive":0, "orders":0 } }
```

### Авторизация

```
POST /api/auth/login  { "password": "admin" }
  -> 200 { "token":"v1.<payload>.<hmac>", "expiresAt":"2026-12-01T...", "admin": {"login":"admin"} }
  -> 400 VALIDATION_ERROR (пустой пароль) | 401 INVALID_CREDENTIALS (неверный пароль)

GET  /api/auth/me      (Bearer) -> 200 { "admin": {"login":"admin"}, "expiresAt": "..." }
POST /api/auth/logout  (Bearer) -> 200 { "ok": true }      // клиент стирает токен
POST /api/auth/change-password (Bearer) { "currentPassword?": "...", "newPassword": ">=4 симв." }
  -> 200 { "ok": true, "token": "<новый>", "expiresAt": "..." }
  // старый токен немедленно отзывается (в токене зашит отпечаток хэша пароля)
```

Пароль хранится как `scrypt$<salt>$<hash>`; токен — HMAC-SHA256, живёт `TOKEN_TTL_HOURS`.

### Номера

```
GET /api/numbers?active=true&category=серебро&q=777&sort=price-asc
  -> 200 { "items": [PhoneNumber & {finalPrice}], "total": N }
  active: true|false (без параметра — все); category; q — поиск по цифрам;
  sort: price-asc | price-desc | newest | oldest | discount-desc (по умолчанию — по цене ↓)

GET /api/numbers/:id -> 200 PhoneNumber | 404 NOT_FOUND

POST /api/numbers (Bearer)
  { "number": "+7 925 999-99-99", "basePrice": 17900, "discountPercent": 0,
    "manualPrice": null, "category": "серебро", "tags": ["девятки"],
    "description": "...", "popular": true, "active": true }
  -> 201 PhoneNumber (digits/suffix/number вычисляются из number; id — slug)
  -> 400 VALIDATION_ERROR (в т.ч. категории нет в справочнике) | 401
  -> 409 CONFLICT (номер уже в каталоге)
  // Категория должна существовать: сначала POST /api/categories.

PATCH /api/numbers/:id (Bearer) — любое подмножество полей; пустое тело -> 400.
  manualPrice: null снимает ручную цену; непереданные поля не меняются.
DELETE /api/numbers/:id (Bearer) -> 200 { "ok": true, "id": "..." }
```

### Тарифы

```
GET /api/tariffs?active=true&popular=true&q=опт&sort=cheap
  -> 200 { "items": [Tariff], "total": N }
  popular — фильтр по бейджу «хит» (это не сортировка);
  sort: cheap | expensive | newest | oldest (по умолчанию хиты первыми, затем по цене ↑)

GET /api/tariffs/:id -> 200 Tariff | 404

POST /api/tariffs (Bearer)
  { "name": "МегаФон Оптимум", "price": 599, "oldPrice": null, "description": "...",
    "packages": [{ "title":"Основной", "internetGb":30, "minutes":600, "sms":300,
                   "socialUnlimited":true, "priceAddon":150 }], "popular": true, "active": true }
  -> 201 Tariff (id пакетов генерируются) | 400 (нет пакетов и т.п.) | 401

PATCH /api/tariffs/:id (Bearer) — частичный; DELETE -> 200 { "ok": true, "id": "..." }
```

### Категории

```
GET    /api/categories      -> 200 { "items": [Category], "total": N }
POST   /api/categories (Bearer) { "name": "серебро" }
  -> 201 Category | 400 (короче 2 символов) | 401 | 409 CONFLICT (дубликат без учёта регистра)
DELETE /api/categories/:id (Bearer)
  -> 200 { "ok": true, "id": "..." } | 401 | 404 | 409 (в категории есть номера)
```

### Карточки-витрины (карусель на главной)

```
GET    /api/storefront-cards -> 200 { "items": [StorefrontCard], "total": N } // отсортированы по sortOrder
POST   /api/storefront-cards (Bearer) { number, tariffName, tariffPrice, internetGb,
         internetUnlimited, minutes, minutesUnlimited, sms, smsUnlimited,
         socialUnlimited, active, sortOrder? } -> 201
PUT    /api/storefront-cards/:id (Bearer) — полная замена полей -> 200 | 404
DELETE /api/storefront-cards/:id (Bearer) -> 200 | 404
```

### Заказы

```
POST /api/orders   (публично)
  { "customer": { "name":"Иван", "phone":"+7 916 111-22-33", "email":"i@example.com",
                  "delivery":"eSIM" | "салон", "city":"Москва" },
    "items": [ { "kind":"number", "id":"megafon-3333333", "qty":1 },
               { "kind":"tariff", "id":"mf-optimum", "qty":2 } ] }
  -> 201 Order  // ЦЕНЫ И ИТОГ СЧИТАЕТ СЕРВЕР по актуальным данным, клиент их не передаёт
  -> 400 VALIDATION_ERROR (телефон/e-mail/пустая корзина/qty номера > 1)
  -> 404 NOT_FOUND (товара нет) | 409 CONFLICT (товар снят с продажи, active=false)

GET    /api/orders?q=&limit=   (Bearer) -> { "items":[Order], "total":N, "totalSum":N }
GET    /api/orders/:id          (Bearer) -> Order
DELETE /api/orders/:id          (Bearer) -> { "ok": true, "id": "MT-XXXX" }
```

### Сброс демо-данных

```
POST /api/reset (Bearer) -> { "ok": true, "numbers": 0, "tariffs": 0, "keepPassword": true }
// Очищает каталог и заказы, возвращает 3 карточки-витрины-заглушки, пароль сохраняет.
```

## Ошибки

Единый формат для всех 4xx/5xx:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Проверьте поля запроса",
             "details": [{ "path": "customer.phone", "message": "Телефон: формат +7 999 123-45-67" }] } }
```

| Код | HTTP | Когда |
|---|---|---|
| `VALIDATION_ERROR` | 400 | zod не пропустил тело/query (`details[]` — путь и текст) |
| `BAD_REQUEST` | 400 | пустой PATCH, некорректный JSON, битый телефон и т.п. |
| `UNAUTHORIZED` | 401 | нет `Authorization: Bearer` |
| `INVALID_TOKEN` | 401 | токен битый, истёк или отозван сменой пароля |
| `INVALID_CREDENTIALS` | 401 | неверный пароль при логине / смене |
| `FORBIDDEN` | 403 | запрещено политикой |
| `NOT_FOUND` | 404 | сущности/маршрута нет |
| `CONFLICT` | 409 | дубликат номера, товар снят с продажи |
| `INTERNAL` | 500 | непредвиденная ошибка (в логах — стек) |

Неизвестные поля в теле запроса отклоняются (400): это ловит старый клиент, который
ещё присылает `format`/`formats`.

## Хранилище

- `data/db.json` — весь документ `{ version, createdAt, updatedAt, numbers, tariffs, categories, orders, storefrontCards, settings }`.
- Атомарная запись: временный файл в том же каталоге + `rename` поверх `db.json` (на Windows —
  с ретраями на EPERM/EBUSY, которые иногда даёт антивирус). Читатель никогда не видит полфайла.
- При первом старте каталог пустой: номера/тарифы/категории добавляются из админки;
  создаются только 3 карточки-витрины-заглушки.
- Демо-каталог (24 номера/12 тарифов/3 категории) включается опцией `seedDemo` — её
  используют только тесты (`SEED_DEMO=1` в конфиге), в бою он не применяется.
- Битый файл уезжает в `db.json.corrupt-<ts>`, база пересоздаётся по тем же правилам.
- Старый файл с `format`/`formats` автоматически мигрируется — поля вырезаются.
- Мутации транзакционны: если обработчик бросил ошибку после частичных изменений, состояние
  откатывается к снимку.
- **Один процесс-владелец**: внутри процесса все клиенты `JsonDb` делят состояние и очередь
  записи, но два отдельных процесса на одну `data/` конфликтуют (см. «Сброс демо-данных» в README).
