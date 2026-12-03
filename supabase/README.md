# MegaTon — Supabase backend

Production-бэкенд витрины номеров и тарифов МегаФона: **Postgres + PostgREST + Supabase Auth + RLS**
вместо собственного Express-сервера. Фронтенд (React/Vite, GitHub Pages) обращается к Supabase
напрямую с публичным `anon`-ключом; всё, что нельзя отдавать публично, защищено RLS и RPC.

```
app/ (GitHub Pages)  ──supabase-js──►  Supabase Cloud
                                        ├─ PostgREST: numbers / tariffs / tariff_packages (read active)
                                        ├─ RPC: create_order(payload)  — публичный checkout
                                        ├─ RPC: complete_order(order_id) — только админ
                                        ├─ RLS: заказы/админы/запись каталогов — только is_admin()
                                        └─ Auth: единственный админ (email + пароль)
```

> **Важно:** поля `format` / `formats` нигде нет — каждый номер и каждый тариф доступен
> и как eSIM, и в салоне МегаФона.

---

## 1. Состав папки

| Файл | Назначение |
|---|---|
| `supabase/config.toml` | Конфиг Supabase CLI v3.x (project_id `megaton`); нужен для `link`/`db push`. Без Docker. |
| `supabase/migrations/20261130090000_initial_schema.sql` | Таблицы, `final_price`, индексы, триггер `updated_at`, `is_admin()`, `generate_order_id()`. |
| `supabase/migrations/20261130090100_rls_policies.sql` | GRANT/REVOKE, `ENABLE ROW LEVEL SECURITY`, все политики. |
| `supabase/migrations/20261130090200_rpc_create_order.sql` | Публичный RPC `create_order(payload jsonb)` — единственный способ создать заказ. |
| `supabase/migrations/20261130090300_rpc_complete_order_and_view.sql` | Админский RPC `complete_order(order_id)` + view `orders_with_items`. |
| `supabase/seed.sql` | Намеренно пустой: каталог наполняется из админки (демо-данных в боевой базе нет). |
| `supabase/import-numbers.sql` | Импорт каталога из таблицы заказчика: 312 номеров, категории «Серебро»/«Бронза», 34 популярных. Идемпотентно (upsert по digits). |
| `supabase/verify.sql` | Read-only проверки после деплоя (кол-во строк, цены, RLS, политики, функции). |
| `supabase/.gitignore` | Игнорирует `.temp`, `.branches`, `.env`. |

Секретов в репозитории нет: `service_role` key, DB password и JWT-секреты живут только
в Supabase Dashboard / GitHub Secrets.

---

## 2. Требования

* Проект в [Supabase](https://supabase.com/dashboard) (Free/Pro), регион — ближе к пользователям
  (для РФ обычно `eu-central-1` / `eu-west-1`).
* [Supabase CLI](https://supabase.com/docs/guides/cli) v2.x/v3.x (`npm i -g supabase`).
  Проверено на **v3.0.0**, формат `config.toml` соответствует именно ей.
* Node.js 20+ (для фронтенда), GitHub-репозиторий (для деплоя Pages).
* Docker **не требуется**: проект облачный, локальный стек не поднимается.

---

## 3. Схема базы

Все таблицы — в schema `public`. Время — `timestamptz`, деньги — целые рубли (`integer`).

### 3.1 `admin_users` — администраторы

| Колонка | Тип | Ограничения |
|---|---|---|
| `id` | `uuid` | PK, `references auth.users(id) on delete cascade` |
| `email` | `text` | not null |
| `created_at` | `timestamptz` | not null, default `now()` |

Админ — это пользователь Supabase Auth, чей `uid` добавлен сюда. `is_admin()` — `SECURITY DEFINER`
функция: `exists(select 1 from admin_users where id = auth.uid())`.

### 3.2 `numbers` — каталог номеров

| Колонка | Тип | Ограничения / смысл |
|---|---|---|
| `id` | `text` | PK, стабильный slug: `megafon-9999999` |
| `number` | `text` | not null, **unique**: `+7 925 999-99-99` |
| `digits` | `text` | not null, **unique**: `9259999999` (10 цифр, защита от дублей) |
| `suffix` | `text` | not null: последние 4 цифры `9999` |
| `base_price` | `integer` | not null, `>= 0` |
| `discount_percent` | `integer` | not null default `0`, `0..90` |
| `manual_price` | `integer` | null, `>= 0` — перекрывает базу и скидку |
| `final_price` | `integer` | **GENERATED ALWAYS AS** `coalesce(manual_price, round(base_price*(1-discount_percent/100.0)))` **STORED** |
| `category` | `text` | not null, **FK → `categories(name)`** (on delete restrict) |
| `tags` | `text[]` | not null default `'{}'` |
| `description` | `text` | null |
| `active` | `boolean` | not null default `true` |
| `created_at` / `updated_at` | `timestamptz` | not null default `now()`; `updated_at` — триггер |

### 3.3 `tariffs` — каталог тарифов

| Колонка | Тип | Ограничения / смысл |
|---|---|---|
| `id` | `text` | PK: `mf-optimum` |
| `name` | `text` | not null |
| `price` | `integer` | not null, `>= 0`, ₽/мес |
| `old_price` | `integer` | null, `>= 0` — «было» для зачёркивания |
| `description` | `text` | not null default `''` |
| `popular` | `boolean` | not null default `false` — бейдж «хит» (не сортировка) |
| `active` | `boolean` | not null default `true` |
| `created_at` / `updated_at` | `timestamptz` | как у numbers |

### 3.4 `tariff_packages` — пакеты тарифа

| Колонка | Тип | Ограничения / смысл |
|---|---|---|
| `id` | `text` | PK: `mf-optimum-main` |
| `tariff_id` | `text` | not null, FK → `tariffs(id)` **on delete cascade** |
| `title` | `text` | not null: «Основной пакет» |
| `internet_gb` | `integer` | null, `>= 0`; **null = «Безлимит»** |
| `minutes` | `integer` | null, `>= 0`; **null = «Безлимит»** |
| `sms` | `integer` | null, `>= 0`, default `0`; **null = «Безлимит»** |
| `social_unlimited` | `boolean` | not null default `false` |
| `price_addon` | `integer` | not null default `0`, `>= 0` — доплата за пакет |
| `sort_order` | `integer` | not null default `0` — порядок вывода |

PostgREST вкладывает пакеты одним запросом: `tariffs?select=*,tariff_packages(*)`.

### 3.5 `orders` — заказы

| Колонка | Тип | Ограничения / смысл |
|---|---|---|
| `id` | `text` | PK, default `generate_order_id()` → `MT-AB12` |
| `created_at` | `timestamptz` | not null default `now()` |
| `status` | `text` | not null default `'new'`, `check in ('new','completed')` |
| `completed_at` | `timestamptz` | null; заполняется RPC `complete_order` |
| `customer` | `jsonb` | not null; `{name, phone, email, city, delivery: 'eSIM'\|'салон', preferredContact: 'whatsapp'\|'telegram'\|'max'\|'call'}` |
| `total` | `integer` | not null default `0`, `>= 0` — считает БД |

CHECK-констрейнты: `customer` — объект с обязательными ключами и валидными `delivery`/`preferredContact`;
`completed_at` заполнен ⇔ `status = 'completed'`.

### 3.6 `order_items` — позиции заказа (снимок цен)

| Колонка | Тип | Ограничения / смысл |
|---|---|---|
| `id` | `bigint` | PK, `generated always as identity` |
| `order_id` | `text` | not null, FK → `orders(id)` **on delete cascade** |
| `kind` | `text` | not null, `check in ('number','tariff')` |
| `ref_id` | `text` | not null — id номера/тарифа |
| `title` | `text` | not null — снимок названия: `+7 925 777-77-77` / `МегаФон Оптимум` |
| `subtitle` | `text` | null (зарезервировано) |
| `qty` | `integer` | not null, `1..10` |
| `unit_price` | `integer` | not null, `>= 0` |
| `line_total` | `integer` | not null, `>= 0` |

### 3.7 View `orders_with_items`

`select * from public.orders_with_items` → `id, created_at, status, completed_at, total, customer, items jsonb[]`.
Создана с `security_invoker = true`, поэтому RLS таблиц действует на вызывающую роль
(т.е. view доступна только админу). Удобна для админки; альтернатива — вложенный select
`orders?select=*,order_items(*)`.

### 3.8 `storefront_card` — карточки-карусель на главной

| Колонка | Тип | Ограничения / смысл |
|---|---|---|
| `id` | `text` | PK, у каждой карточки свой id |
| `sort_order` | `integer` | not null default `0` — порядок в стопке |
| `number` | `text` | not null: номер на плашке `+7 912 345-67-89` |
| `tariff_name` | `text` | not null default `''` — название тарифа |
| `tariff_price` | `integer` | null, `>= 0`; **null = цену не показывать** |
| `internet_gb` | `integer` | not null default `30`, `>= 0` |
| `internet_unlimited` | `boolean` | not null default `false` — плитка «∞ интернет» |
| `minutes` | `integer` | not null default `600`, `>= 0` |
| `minutes_unlimited` | `boolean` | not null default `false` — плитка «∞ минуты» |
| `sms` | `integer` | not null default `0`, `>= 0` — СМС в пакете |
| `sms_unlimited` | `boolean` | not null default `false` — плитка «∞ СМС» |
| `social_unlimited` | `boolean` | not null default `true` — отдельная иконка соцсетей |
| `active` | `boolean` | not null default `true`; false — на главной заглушка |
| `updated_at` | `timestamptz` | not null default `now()`, триггер |

Заполняется в админке в разделе «Витрина» (несколько строк, до 12). Это рекламные
плашки, а не товары каталога. Миграции `20261202120000_storefront_card.sql` и
`20261203153000_categories_and_multi_cards.sql` вставляют три заглушки, чтобы
карусель из трёх карточек работала сразу после деплоя.

### 3.9 `categories` — справочник категорий номеров

| Колонка | Тип | Ограничения / смысл |
|---|---|---|
| `id` | `text` | PK, slug/случайный id |
| `name` | `text` | not null **unique** — название, на него ссылается `numbers.category` |
| `created_at` | `timestamptz` | not null default `now()` |

Категории добавляются/удаляются в админке. Каталог после миграции пустой:
старые категории «красивые/зеркальные/простые» и все демо-номера/тарифы удалены.

### 3.10 Индексы

`numbers(active, category)`, `numbers(suffix)`, GIN-trigram `numbers(digits)` и `numbers(number)`
(если в проекте включён `pg_trgm`; иначе индексы пропускаются), `tariffs(active, popular)`,
`tariff_packages(tariff_id)`, `order_items(order_id)`, `orders(status, created_at desc)`,
`orders(created_at desc)`, а также уникальные индексы `numbers(number)` / `numbers(digits)`.

---

## 4. RLS: матрица доступа

`anon` — неавторизованный посетитель витрины, `authenticated` — вошедший пользователь
(админ), `service_role` — служебный ключ (обходит RLS, **никогда не в браузере**).

| Таблица | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `numbers` | `anon`+`authenticated`: только `active = true` или `is_admin()` | только `is_admin()` | только `is_admin()` | только `is_admin()` |
| `tariffs` | `anon`+`authenticated`: только `active = true` или `is_admin()` | только `is_admin()` | только `is_admin()` | только `is_admin()` |
| `tariff_packages` | `anon`+`authenticated`: пакеты активных тарифов или `is_admin()` | только `is_admin()` | только `is_admin()` | только `is_admin()` |
| `orders` | только `is_admin()` | **политики нет** → прямой insert запрещён (создаёт RPC) | **политики нет** → только RPC `complete_order` | только `is_admin()` |
| `order_items` | только `is_admin()` | **политики нет** → только RPC `create_order` | нет | нет (каскад от `orders`) |
| `admin_users` | только `is_admin()` | только `is_admin()` | только `is_admin()` | только `is_admin()` |
| `storefront_card` | `anon`+`authenticated`: только `active = true` или `is_admin()` | только `is_admin()` | только `is_admin()` | только `is_admin()` |
| `categories` | `anon`+`authenticated`: все категории | только `is_admin()` | только `is_admin()` | только `is_admin()` (но FK не даст удалить непустую) |

Интерпретация:

* витрина без логина видит **только активные** номера/тарифы/пакеты;
* админ (после `signInWithPassword`) видит всё, включая снятое с продажи и все заказы;
* публичного insert в заказы нет вообще — даже админ не может вставить заказ напрямую,
  только через `create_order()`, которая сама считает цены;
* `is_admin()` — `SECURITY DEFINER` + фиксированный `search_path`, поэтому корректно работает
  в политиках, не раскрывая `admin_users`;
* `service_role` обходит RLS — его ключ нельзя отдавать в браузер/GitHub Pages.

---

## 5. RPC-контракты

### 5.1 `create_order(payload jsonb)` → `jsonb`

Публичный (доступен `anon`) — оформление заказа с витрины. **Цены и итог клиент не присылает**:
БД берёт `numbers.final_price` и `tariffs.price` на момент оформления и сохраняет снимок в `order_items`.

**Вход** (`{ payload: ... }` в вызове `supabase.rpc('create_order', { payload })`):

```jsonc
{
  "customer": {
    "name": "Иван Петров",
    "phone": "+7 999 123-45-67",          // нормализуется до 10 цифр: "9991234567"
    "email": "ivan@example.com",
    "city": "Москва",
    "delivery": "eSIM",                    // "eSIM" | "салон"
    "preferredContact": "telegram"         // опционально, default "call";
                                           // "whatsapp" | "telegram" | "max" | "call"
  },
  "items": [
    { "kind": "number", "id": "megafon-9999999", "qty": 1 },
    { "kind": "tariff", "id": "mf-optimum",      "qty": 2 }
  ]
}
```

Правила: `qty` номера всегда `1`; дубли номера в заказе запрещены; `qty` тарифа `1..10`;
заказ максимум из 30 позиций; неактивные товары — ошибка `*_inactive`.

**Выход** — объект заказа (snake_case, `supabase-js` вернёт его в `data`):

```jsonc
{
  "id": "MT-AB12",
  "created_at": "2026-11-30T20:00:00.123+00:00",
  "status": "new",
  "completed_at": null,
  "total": 18499,
  "customer": {
    "name": "Иван Петров", "phone": "9991234567", "email": "ivan@example.com",
    "city": "Москва", "delivery": "eSIM", "preferredContact": "telegram"
  },
  "items": [
    { "id": 1, "kind": "number", "ref_id": "megafon-9999999",
      "title": "+7 925 999-99-99", "subtitle": null, "qty": 1,
      "unit_price": 17900, "line_total": 17900 },
    { "id": 2, "kind": "tariff", "ref_id": "mf-optimum",
      "title": "МегаФон Оптимум", "subtitle": null, "qty": 2,
      "unit_price": 599, "line_total": 1198 }
  ]
}
```

**Ошибки:** `error.message` — машинный код, `error.details` уточняет поле/id:

| Код | Причина | Аналог в REST |
|---|---|---|
| `invalid_payload` | payload не JSON-объект | 400 |
| `invalid_customer` | нет/пустое поле, плохой телефон/email/город/delivery/preferredContact | 400 |
| `invalid_items`, `empty_cart`, `too_many_items` | items не массив / пуст / > 30 | 400 |
| `invalid_item`, `invalid_item_kind`, `invalid_item_id`, `invalid_qty` | битая позиция | 400 |
| `number_qty_invalid`, `duplicate_number` | qty номера ≠ 1 / номер дважды | 400 |
| `number_not_found`, `tariff_not_found` | позиции нет в каталоге | 404 |
| `number_inactive`, `tariff_inactive` | снято с продажи | 409 |

Заказ создаётся в одной транзакции: при любой ошибке не остаётся «частичного» заказа.

### 5.2 `complete_order(order_id text)` → `jsonb`

Только админ (`auth.uid()` из `admin_users`). Переводит `new → completed`,
ставит `completed_at = now()`.

```js
const { data, error } = await supabase.rpc('complete_order', { order_id: 'MT-AB12' });
```

**Выход** — тот же объект заказа, что у `create_order`, но `status: "completed"` и заполненный
`completed_at`.

**Ошибки:** `not_authenticated` (нет сессии), `not_admin` (нет uid в `admin_users`),
`order_not_found` (404), `already_completed` (**409** — повторное завершение).

### 5.3 `is_admin()` → `boolean`

Проверка «текущий пользователь — админ». Используется фронтендом после логина:

```js
const { data: isAdmin } = await supabase.rpc('is_admin');
```

Если `false` — сессия есть, но доступа к админке нет (uid не добавлен в `admin_users`) —
фронтенд должен выполнить `signOut()` и показать ошибку.

### 5.4 Чтение данных (PostgREST)

```js
// витрина: только активные номера, итоговая цена уже в final_price
supabase.from('numbers').select('*').eq('active', true);

// витрина: тарифы с пакетами (пакеты отсортировать на клиенте по sort_order)
supabase.from('tariffs').select('*, tariff_packages(*)').eq('active', true);

// админка: заказы + позиции (RLS пропустит только админа)
supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false });
// или: supabase.from('orders_with_items').select('*');
```

---

## 6. Деплой на Supabase Cloud (пошагово)

Ниже `<PROJECT_REF>` — ref проекта (20 символов из URL `https://<PROJECT_REF>.supabase.co`),
`<DB_PASSWORD>` — пароль базы, заданный при создании проекта.

### Шаг 0. Создать проект

Dashboard → **New project**: имя (например `megaton`), пароль базы (сохранить!), регион,
версия Postgres (по умолчанию 17; миграции совместимы и с 15+).

### Шаг 1. Войти в CLI

```bash
supabase login
# либо без интерактивности:
export SUPABASE_ACCESS_TOKEN=sbp_...      # PowerShell: $env:SUPABASE_ACCESS_TOKEN="sbp_..."
```

### Шаг 2. Привязать локальную папку к проекту

Из корня репозитория (`A:\VS-Projects\SIM`, там где лежит `supabase/`):

```bash
supabase link --project-ref <PROJECT_REF>
# Если CLI запросит Database password — введите пароль из шага 0.
# У `link` нет флага --password: для полностью неинтерактивного деплоя пароль
# передаётся уже на шаге 3 через `supabase db push --remote --password ...`.
```

### Шаг 3. Накатить миграции

```bash
# Первый деплой: миграции + demo-seed одной командой
supabase db push --remote --include-seed

# Неинтерактивно (CI):
supabase db push --remote --include-seed --password "$SUPABASE_DB_PASSWORD" --yes
```

* `--remote` в CLI v3 обязателен — иначе команда пойдёт в локальную (несуществующую) БД.
* `--include-seed` применяет `supabase/seed.sql` после миграций. Сейчас сид **пустой**
  (каталог наполняется из админки), поэтому команда безопасна и ничего не перезаписывает.
* Если `--include-seed` недоступен/не сработал, примените сид отдельно (см. шаг 3.1).
* **Если `db push` падает с `effect/sql/SqlError: Connection error`:** у новых проектов прямой
  host `db.<ref>.supabase.co` бывает IPv6-only, а CLI без DB-пароля пытается идти именно к нему.
  Передайте пароль БД — тогда CLI подключается через IPv4-pooler:
  `supabase db push --remote --include-seed --password "<DB_PASSWORD>"` (или задайте
  `SUPABASE_DB_PASSWORD` в окружении). Проверить сеть: `nslookup db.<ref>.supabase.co`
  (только AAAA) и доступность `aws-1-<region>.pooler.supabase.com:5432`.

Проверить, что миграции записались:

```bash
supabase migration list --remote
```

### Шаг 3.1. Применить seed отдельно (альтернатива)

```bash
# CLI v3: выполнить SQL-файл на удалённой БД
supabase db query --remote --file supabase/seed.sql

# либо Dashboard → SQL Editor → вставить содержимое supabase/seed.sql → Run
```

После этого `supabase/verify.sql` должен показать 0 номеров, 0 тарифов, 0 пакетов и 3 карточки-витрины.

### Шаг 3.2. Проверить базу

```bash
# read-only проверки: counts, final_price, RLS, политики, функции, admin_users
supabase db query --remote --read-only --file supabase/verify.sql
```

Или Dashboard → SQL Editor → вставить `supabase/verify.sql`.

Ожидаемо: `numbers = 0`, `tariffs = 0`, `tariff_packages = 0`, `categories = 0`,
`storefront_cards = 3`, 27 политик, RLS включён на 8 таблицах.
`admin_users` пока пуст — заполним на шаге 4.

### Шаг 4. Создать админ-пользователя

Dashboard → **Authentication → Users → Add user**:

* Email: `admin@megaton.local` (должен совпадать с `VITE_ADMIN_EMAIL` фронтенда);
* Password: надёжный (мин. 8 символов; это единственный пароль админки);
* ✅ **Auto Confirm User** (иначе логин не пустит без письма).

Скопировать **UID** созданного пользователя.

Альтернатива через Admin API (service_role key):

```bash
curl -sS -X POST "$SUPABASE_URL/auth/v1/admin/users" \
  -H "apikey: $SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@megaton.local","password":"<strong-password>","email_confirm":true}'
```

### Шаг 5. Выдать пользователю права админа

Dashboard → SQL Editor:

```sql
-- <UID> — uid из шага 4
insert into public.admin_users (id, email)
values ('<UID>', 'admin@megaton.local')
on conflict (id) do update set email = excluded.email;

select * from public.admin_users;
```

Проверка «настоящего» админа (SQL Editor работает без JWT, поэтому `is_admin()` там всегда false —
это нормально). Проверяйте через API после логина (шаг 8).

> Почему не автоматически: `admin_users` защищена RLS, а до первого админа `is_admin()` = false.
> Владелец проекта добавляет себя вручную через SQL Editor (он работает от `postgres`, RLS обходится).
> Публичной self-service регистрации админов нет намеренно.

### Шаг 6. Настроить Auth

Dashboard → **Authentication**:

1. **Sign In / Providers → Email**: включён; **Allow new users to sign up — выключить**
   (в проекте только один админ, созданный вручную).
2. **URL Configuration**: Site URL = `https://<github-username>.github.io/SIM/`,
   Redirect URLs = тот же адрес (для GitHub Pages-подпапки).
3. (Опционально) JWT expiry оставить 3600 c; SMTP не нужен — письма не отправляются.

### Шаг 7. Взять URL и anon key

Dashboard → **Project Settings → API** (или Data API / API Keys):

| Что | Где взять | Куда |
|---|---|---|
| Project URL `https://<ref>.supabase.co` | Project Settings → API | `VITE_SUPABASE_URL`, GitHub secret |
| `anon` public key | Project Settings → API | `VITE_SUPABASE_ANON_KEY`, GitHub secret |
| `service_role` secret key | Project Settings → API | **никогда в браузер**; только для Admin API/CI при необходимости |

Фронтенд (`app/`) использует (см. `app/.env.example`):

```dotenv
VITE_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
VITE_ADMIN_EMAIL=admin@megaton.local
```

GitHub Actions secrets (Settings → Secrets and variables → Actions):

```bash
gh secret set VITE_SUPABASE_URL      --body "https://<PROJECT_REF>.supabase.co"
gh secret set VITE_SUPABASE_ANON_KEY --body "<anon-key>"
gh secret set VITE_ADMIN_EMAIL       --body "admin@megaton.local"
```

### Шаг 8. Проверить RLS и RPC (curl)

Переменные:

```bash
SUPABASE_URL="https://<PROJECT_REF>.supabase.co"
ANON="<anon-key>"
ADMIN_EMAIL="admin@megaton.local"
ADMIN_PASSWORD="<strong-password>"
```

**8.1. anon читает только активные номера (24 шт.):**

```bash
curl -sS "$SUPABASE_URL/rest/v1/numbers?select=id,number,final_price" \
  -H "apikey: $ANON" -H "Authorization: Bearer $ANON"
```

**8.2. anon НЕ читает заказы** (RLS/нет прав — пустой массив или 401/403):

```bash
curl -sS "$SUPABASE_URL/rest/v1/orders?select=id" \
  -H "apikey: $ANON" -H "Authorization: Bearer $ANON"
```

**8.3. anon НЕ может писать в каталог** (401/403 `permission denied`):

```bash
curl -sS -X POST "$SUPABASE_URL/rest/v1/numbers" \
  -H "apikey: $ANON" -H "Authorization: Bearer $ANON" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d '{"id":"hack","number":"+7 900 000-00-01","digits":"9000000001","suffix":"0001","base_price":1,"category":"простые"}'
```

**8.4. anon создаёт заказ через RPC** (цены считает БД; ответ — заказ с `total = 18499`):

```bash
curl -sS -X POST "$SUPABASE_URL/rest/v1/rpc/create_order" \
  -H "apikey: $ANON" -H "Authorization: Bearer $ANON" \
  -H "Content-Type: application/json" \
  -d '{"payload":{"customer":{"name":"Тест","phone":"+7 999 123-45-67","email":"test@example.com","city":"Москва","delivery":"eSIM","preferredContact":"telegram"},"items":[{"kind":"number","id":"megafon-9999999","qty":1},{"kind":"tariff","id":"mf-optimum","qty":1}]}}'
```

**8.5. админ логинится и видит заказы:**

```bash
ADMIN_TOKEN=$(curl -sS -X POST "$SUPABASE_URL/auth/v1/token?grant_type=password" \
  -H "apikey: $ANON" -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}" \
  | python -c "import sys,json;print(json.load(sys.stdin)['access_token'])")

# is_admin → true (иначе uid не добавлен в admin_users — см. шаг 5)
curl -sS -X POST "$SUPABASE_URL/rest/v1/rpc/is_admin" \
  -H "apikey: $ANON" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" -d '{}'

# список заказов с позициями
curl -sS "$SUPABASE_URL/rest/v1/orders?select=*,order_items(*)&order=created_at.desc" \
  -H "apikey: $ANON" -H "Authorization: Bearer $ADMIN_TOKEN"
```

**8.6. админ завершает заказ** (`<ORDER_ID>` из 8.4):

```bash
curl -sS -X POST "$SUPABASE_URL/rest/v1/rpc/complete_order" \
  -H "apikey: $ANON" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"order_id":"<ORDER_ID>"}'
# повторный вызов → {"code":"P0001","message":"already_completed",...} — это 409 на фронте
```

**8.7. Проверить политики в SQL Editor:**

```sql
select tablename, policyname, cmd, roles
  from pg_policies
 where schemaname = 'public'
 order by tablename, policyname;   -- ожидается 27 строк
```

**8.8. Тест «снят с продажи»:** в SQL Editor `update public.numbers set active = false where id = 'megafon-9999999';`
— anon-запрос из 8.1 больше не отдаёт этот номер, а `create_order` с ним возвращает
`number_inactive`. Верните `active = true` после теста.

> Если ключи/пароль пришлось засветить — перевыпустите `anon`/`service_role` keys в Project Settings → API.
> Пароль админа меняется в Dashboard → Authentication → Users.

### Шаг 9. Обновления схемы

1. Новая миграция: `supabase migration new add_something` → отредактировать SQL → проверить локально/в ветке.
2. `supabase db push --remote` (можно с `--dry-run` для предпросмотра).
3. **Не редактировать уже применённые миграции** — Supabase хранит их хэши в
   `supabase_migrations.schema_migrations`; изменения применяются только из новых файлов.
4. Откат: пишется новая миграция с обратными изменениями (down-миграций CLI не поддерживает).

---

## 7. Локальная разработка (опционально)

Docker не нужен для облака. Если хочется поднять локальный стек:

```bash
supabase start          # требует Docker
supabase db reset       # миграции + seed.sql
supabase stop
```

Проверки через `supabase db lint`/`supabase test db` тоже требуют локального стека/Docker.
В нашем окружении Docker отсутствует, поэтому SQL проверен так:

* миграции и `seed.sql` прогнаны на локальном **PostgreSQL 17** с эмуляцией Supabase-окружения
  (`auth.users`, `auth.uid()`, роли `anon`/`authenticated`/`service_role`, схема `extensions`);
* проверены RLS-матрица (anon/админ/non-admin), оба RPC, ошибки, generated `final_price`,
  идемпотентность повторного прогона миграций и seed;
* окончательная валидация на облаке выполняется в момент `supabase db push` (Postgres 17.12).

---

## 8. Безопасность (коротко)

* RLS включён на всех таблицах `public`; секреты и `service_role` — только на сервере/в CI.
* Заказы нельзя создать/изменить напрямую: только `create_order()` / `complete_order()`.
* Все `SECURITY DEFINER` функции имеют фиксированный `search_path = public, pg_temp`.
* Цены и итог считает БД; `final_price` — generated, клиент не может её прислать/подменить.
* Публичная регистрация Supabase Auth выключена; админ добавляется вручную в `admin_users`.
* `create_order` доступен `anon` — это ожидаемо (checkout без логина). При спаме заказами
  включите rate limiting на уровне CDN/Cloudflare или перенесите checkout в Edge Function
  с капчей/лимитом по IP.

## 9. Troubleshooting

| Симптом | Решение |
|---|---|
| `supabase db push` идёт в local и падает без Docker | добавьте `--remote` (CLI v3) |
| Просит пароль БД / `password authentication failed` | `--password <DB_PASSWORD>` или `supabase link` заново; пароль — из шага 0 |
| `column "format" does not exist` в старом фронте | фронтенд должен быть переключён на новую модель (без format/formats) |
| Админ логинится, но `is_admin()` = false | uid пользователя не добавлен в `admin_users` (шаг 5) |
| `new row violates check constraint "orders_customer_shape_check"` | прямой insert в `orders` запрещён по контракту — используйте RPC `create_order` |
| Seed применён дважды | безопасно: текущий `seed.sql` пустой и каталог не трогает |
| `supabase db push --include-seed` повторно сбросил правки каталога | не используйте `--include-seed` после первого деплоя |
| `effect/sql/SqlError: Connection error` при `db push` | CLI без DB-пароля стучится в IPv6-only direct host `db.<ref>.supabase.co`. Передайте пароль: `supabase db push --remote --include-seed --password "$SUPABASE_DB_PASSWORD"` — CLI пойдёт через IPv4-pooler (см. шаг 3). |
| RLS «не работает» в SQL Editor | SQL Editor работает от `postgres` и обходит RLS — проверяйте через REST/curl с anon/authenticated ключом |

---

## 10. Чек-лист приёмки (что должно быть сделано при появлении доступа)

- [ ] `supabase login` + `supabase link --project-ref <ref>`
- [ ] `supabase db push --remote --include-seed` — 4 миграции + seed;
- [ ] `supabase/verify.sql` — 0/0/0 в каталоге, 3 карточки-витрины, RLS on, 27 политик;
- [ ] создан auth-пользователь `admin@megaton.local`, его uid добавлен в `admin_users`;
- [ ] публичная регистрация выключена, Site URL = GitHub Pages;
- [ ] в GitHub Secrets заданы `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ADMIN_EMAIL`;
- [ ] curl-проверки из шага 8: anon читает каталог, не читает заказы, создаёт заказ;
  админ видит заказы и завершает их (`already_completed` при повторе);
- [ ] demo-заказ удалён/завершён после проверки, каталог возвращён в active-состояние.
