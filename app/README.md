# MegaTon (sim) — React-приложение

Сайт продажи номеров МегаФона + админ-панель. Один SPA: витрина, корзина, оформление,
управление каталогом. **Два режима данных, переключаемых переменными окружения:**

| Режим | Когда включается | Источник данных | Где используется |
|---|---|---|---|
| **REST** (по умолчанию) | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` не заданы | Express-сервер `../server` через `/api` | локальная разработка, e2e |
| **Supabase** | заданы обе переменные Supabase | Supabase (PostgREST + RPC + Supabase Auth) | production на GitHub Pages |

Стек: **React 19 · TypeScript strict · Vite 8 · Tailwind 4 · Redux Toolkit + RTK Query ·
React Router 7 · Radix UI · Framer Motion · React Hook Form + Zod · Sonner · Supabase JS ·
Playwright**.

## Быстрый старт (локально, REST-режим)

Нужны **два процесса**: бэкенд и витрина. Supabase-переменные при этом не задаются —
приложение автоматически работает с `../server`.

```bash
# терминал 1 — API на http://localhost:4001
cd server
npm install          # если node_modules ещё нет
npm run dev

# терминал 2 — сайт на http://localhost:5173
cd app
npm install
npm run dev
```

Vite проксирует `/api` на `http://localhost:4001` (см. `vite.config.ts`), поэтому
фронтенд всегда ходит на относительный `/api/...` — ни CORS в браузере, ни
хардкода адреса сервера в коде. Если бэкенд не запущен, витрина и админка
показывают понятное состояние «Сервер временно недоступен» с кнопкой «Повторить».

Сборка и проверки:

```bash
npx tsc --noEmit                 # типы
npm run build                    # tsc -b && vite build && node scripts/gen-404.mjs
VITE_BASE_PATH=/SIM/ npm run build   # проверка деплой-сборки (PowerShell: $env:VITE_BASE_PATH='/SIM/'; npm run build)
npm run preview                  # раздача dist (прокси /api как в dev)
npm run test:e2e                 # Playwright (нужен запущенный сервер + dev-витрина)
node scripts/verify-api.mjs      # сквозная проверка API+админки в headless Chrome
```

`npm run build:pages` — то же, что `build`, но сразу с `--base=/SIM/` (удобно локально
проверить GitHub Pages-сборку).

## Переменные окружения

Локально скопируйте `app/.env.example` → `app/.env.local` (файл в `.gitignore`).
В CI значения приходят из Secrets репозитория.

| Переменная | Обязательна | Назначение |
|---|---|---|
| `VITE_SUPABASE_URL` | для Supabase-режима | `https://<PROJECT_REF>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | для Supabase-режима | публичный anon-ключ (защита — RLS) |
| `VITE_ADMIN_EMAIL` | нет | email админа Supabase Auth, по умолчанию `admin@megaton.local` |
| `VITE_BASE_PATH` | нет | база сборки: `/SIM/` на GitHub Pages, локально `/` |

**Как переключается режим:** `src/api/config.ts` читает обе переменные Supabase при
сборке. Заданы обе → `DATA_MODE = 'supabase'`, иначе → `'rest'`. Других условий и
флагов нет. В production-сборке без Supabase-переменных поверх сайта показывается
закрываемое предупреждение «Supabase не настроен» (а не пустой экран).

## Архитектура слоя данных

```
src/api/
  config.ts          выбор режима (rest/supabase), база приложения, email админа
  session.ts         признак сессии админа: REST-токен / маркер Supabase-сессии
  dataSource/
    types.ts         интерфейс DataSource + RequestOptions (единственный контракт)
    rest.ts          реализация поверх ../server (fetch, как раньше)
    supabase.ts      реализация на @supabase/supabase-js (таблицы + RPC + Auth)
    index.ts         выбор реализации по DATA_MODE
  apiSlice.ts        RTK Query: endpoints через dataSource.queryFn, теги/хуки прежние
                     (номера, тарифы, заказы, сессия + карточка витрины)
  hooks.ts           useAllNumbers / useActiveNumbers / useAllTariffs / ... / useOrders
  errors.ts          текст ошибки для toast/полей формы
  client.ts          REST-транспорт (fetch + Bearer + ApiError) — только для rest.ts
  types.ts           API- и доменные типы запросов/ответов (camelCase)
```

Принципы:

- **UI не знает про бэкенд.** Страницы/корзина/админка используют хуки RTK Query;
  теги (`NumberList`/`TariffList`/`OrderList`/`Session`), типы и формы ответов
  (`ApiNumber`/`ApiTariff`/`ApiOrder`) не менялись при переходе на Supabase.
- **Оба источника отдают camelCase.** Supabase-реализация маппит snake_case
  (`base_price`, `final_price`, `old_price`, `tariff_packages`) в доменные типы,
  поэтому разметка и e2e-селекторы одинаковы в обоих режимах.
- **`final_price` в Supabase — GENERATED-колонка**, клиент её не пишет: цены считает БД.
- **Инвалидация тегов** после мутаций сохранена: после создания/правки/удаления
  номера или тарифа витрина и админка перечитывают данные.
- **Корзина** — клиентская (RTK + `localStorage['megaton:cart']`), товары в ней
  резолвятся в актуальный каталог из выбранного источника.

### Сессия администратора

| | REST-режим | Supabase-режим |
|---|---|---|
| Вход | `POST /api/auth/login` с паролем | `signInWithPassword({ email: VITE_ADMIN_EMAIL, password })` |
| Хранение | подписанный токен в `localStorage['megaton:token']` | сессия Supabase persит supabase-js (`persistSession`), в localStorage — маркер `megaton:supabase-session` |
| Восстановление после F5 | `GET /api/auth/me` | `auth.getSession()` + `rpc('is_admin')` |
| Проверка прав | сервер валидирует Bearer | RPC `is_admin()` (uid должен быть в `admin_users`) |
| Выход | очистка токена + `api.resetApiState()` | `signOut()` + очистка маркера |
| Смена пароля | `POST /api/auth/change-password` | `auth.updateUser({ password })` (текущий пароль проверяется повторным входом) |

UI входа не менялся: в форме только пароль. В Supabase-режиме подсказка «запустите
API» и блок демо-пароля скрыты.

### Заказ

- **REST:** `POST /api/orders` — цены/итог/номер `MT-XXXX` считает и выдаёт сервер.
- **Supabase:** `rpc('create_order', { payload: { customer, items } })` — то же
  поведение и формат ответа, цены считает БД; ошибки RPC (`number_inactive`,
  `duplicate_number`, ...) маппятся в понятные русские тексты и HTTP-коды
  (400/404/409), как в REST.
- Завершение заказа: `PATCH /api/orders/:id/complete` ↔ `rpc('complete_order', { order_id })`.

## Маршруты

| Путь | Что это |
|---|---|
| `/` | Главная: подбор номера по последним 4 цифрам, как это работает, тизер тарифов |
| `/numbers` | Каталог номеров: поиск, категория, цена, скидки, сортировка |
| `/tariffs` | Тарифы (шаг 2): каталог, сравнение, подбор за 3 вопроса |
| `/how` | Как это работает, получение, гарантии |
| `/faq` | Вопросы и ответы, контакты, документы |
| `/checkout` | Оформление заказа (номер заказа присваивает бэкенд) |
| `/admin` | Админ-панель (вход по паролю; по умолчанию REST — `admin`) |
| `/admin/storefront` | «Витрина»: карточки-карусель на главной (номер, тариф, СМС, безлимиты) |
| `/admin/categories` | «Категории»: справочник категорий номеров |

На GitHub Pages сайт живёт в подпапке `/SIM/`: `BrowserRouter basename` берётся из
`VITE_BASE_PATH` (`/SIM`), а прямые ссылки (`/SIM/numbers`) работают через SPA-fallback
(см. ниже).

## Деплой на GitHub Pages

### Сборка

- `vite.config.ts` читает `VITE_BASE_PATH` (из env процесса и `.env*`) и подставляет
  в `base`; Vite сам префиксует `/SIM/` все ссылки на ассеты и `%BASE_URL%logo.svg`.
- `src/api/config.ts` берёт `import.meta.env.BASE_URL` и отдаёт `ROUTER_BASENAME`
  (`/SIM`) в `BrowserRouter` (`src/main.tsx`).
- **SPA-роутинг (404 fallback):** после `vite build` скрипт `scripts/gen-404.mjs`
  создаёт `dist/404.html` — копию `index.html` с редиректом
  [spa-github-pages](https://github.com/rafgraph/spa-github-pages): прямой URL
  `/SIM/numbers` превращается в `/SIM/?/numbers`, GitHub отдаёт `index.html`, а
  маленький скрипт в `index.html` восстанавливает путь до старта React Router.
  Query и hash сохраняются.
- CI собирает с `VITE_BASE_PATH=/SIM/`, поэтому ассеты и роутер согласованы.

### Workflow

`.github/workflows/deploy-pages.yml` (в корне репозитория):

- триггеры: `push` в `main` + `workflow_dispatch`;
- `npm ci` и `npm run build` в `app/` с env из Secrets;
- если секреты не заданы — сборка падает с понятной ошибкой (а не деплоит пустую
  витрину);
- `actions/configure-pages` → `actions/upload-pages-artifact` (`app/dist`) →
  `actions/deploy-pages`; permissions `contents: read`, `pages: write`,
  `id-token: write`; concurrency group `pages`.

### Что нужно сделать один раз

1. **Включить Pages:** Settings → **Pages** → Build and deployment → **Source =
   GitHub Actions**.
2. **Задать секреты** (Settings → Secrets and variables → Actions → New repository
   secret), те же имена, что в `.env.example`:

   ```bash
   gh secret set VITE_SUPABASE_URL      --body "https://<PROJECT_REF>.supabase.co"
   gh secret set VITE_SUPABASE_ANON_KEY --body "<anon-public-key>"
   gh secret set VITE_ADMIN_EMAIL       --body "admin@megaton.local"
   ```

   `VITE_BASE_PATH=/SIM/` не секрет — он прописан в workflow (это имя репозитория).
3. **Supabase:** миграции/seed и админский пользователь — см. `../supabase/README.md`
   (там же Site URL = `https://<user>.github.io/SIM/`).
4. Запушить в `main` (или вручную Run workflow) — сайт появится на
   `https://<user>.github.io/SIM/`.

> Секретов в репозитории нет: `.env`, `.env.local` и прочие `.env.*` в
> `app/.gitignore`, в git попадает только `.env.example`. `service_role`-ключ
> Supabase в браузер/GitHub Pages не попадает никогда — фронтенду нужен только
> публичный anon-ключ (RLS ограничивает доступ).

### Проверка деплой-сборки локально

```bash
cd app
$env:VITE_BASE_PATH='/SIM/'   # PowerShell (bash: VITE_BASE_PATH=/SIM/)
npm run build
# dist/index.html   — ассеты начинаются с /SIM/assets/...
# dist/404.html     — содержит редирект с segmentCount=1
npm run preview                   # http://localhost:4173/SIM/
```

## API (REST-режим, локальная разработка)

| Метод | Эндпоинт | Доступ | Назначение |
|---|---|---|---|
| GET | `/api/health` | публично | живость сервера |
| GET | `/api/numbers?active=` | публично | каталог номеров (`{ items, total }`) |
| POST/PATCH/DELETE | `/api/numbers(/:id)` | Bearer | CRUD номеров |
| GET | `/api/tariffs?active=` | публично | линейка тарифов |
| POST/PATCH/DELETE | `/api/tariffs(/:id)` | Bearer | CRUD тарифов с пакетами |
| POST | `/api/orders` | публично | создание заказа, цены считает сервер |
| GET/DELETE | `/api/orders(/:id)` | Bearer | заказы в админке |
| GET | `/api/categories` | публично | справочник категорий номеров |
| POST/DELETE | `/api/categories(/:id)` | Bearer | добавить/удалить категорию |
| GET | `/api/storefront-cards` | публично | карточки-витрины на главной |
| POST/PUT/DELETE | `/api/storefront-cards(/:id)` | Bearer | управление карточками |
| POST | `/api/auth/login` | публично | `{ password }` → `{ token, expiresAt }` |
| GET | `/api/auth/me` | Bearer | проверка сессии после перезагрузки |
| POST | `/api/auth/logout` | Bearer | выход |
| POST | `/api/auth/change-password` | Bearer | смена пароля (старые токены отзываются) |

Supabase-режим использует те же сущности через `@supabase/supabase-js`:
`numbers`/`tariffs`/`tariff_packages` (select), `orders`/`orders_with_items` (select,
только админ), RPC `create_order(payload)`, `complete_order(order_id)`, `is_admin()`,
Supabase Auth. Схема, RLS и RPC описаны в `../supabase/README.md`.

Категория номера — строка-название из справочника `/api/categories` (в Supabase —
таблица `categories`, FK `numbers.category`). Старых фиксированных категорий
«красивые/зеркальные/простые» больше нет: справочник пустой и наполняется в админке.
Карточки-витрины — отдельная коллекция `storefront_card` (до 12), на главной показываются
стопкой из трёх с каруселью.

Пакет тарифа содержит `internetGb`, `minutes` и `sms` (число или «Безлимит»),
плюс `socialUnlimited` и доплату `priceAddon`.

Модели: у `PhoneNumber` **нет поля `format`**, у `Tariff` — **нет `formats`**: любой
номер и тариф доступен и как eSIM, и в салоне, способ получения выбирает покупатель
при оформлении. Сортировки «по популярности» нет нигде: номера — по цене ↑/↓,
размеру скидки, новизне; тарифы — по цене ↑/↓ и новизне. `popular` у номера — тумблер
«Популярные номера этой недели», у тарифа —
только бейдж «Хит», а не сортировка.

## Структура

```
src/
  api/            интеграция с бэкендом (config, dataSource, RTK Query, хуки, типы, ошибки)
  app/            store (RTK Query + корзина + сессия), persistence (корзина), роутер (App.tsx)
  components/
    ui/           UI-кит старого сайта (Button, Card, Dialog, Sheet, Select, Slider, ...)
    site/         блоки витрины (Section, Reveal, CtaBanner, EmptyState, ServerUnavailable, ...)
    common/       PageLoader, ScrollToTop, ConfigNotice (нет Supabase в prod-сборке)
    brand/        <Brand/> — MegaTon + маленький «sim»
  data/           сиды (используются как демо-набор на сервере)
  features/
    numbers/ tariffs/ orders/   селекторы поверх кэша RTK Query
    cart/ session/ ui/          клиентские слайсы (корзина, сессия-проекция, UI)
    storefront/                 карточки, sheet'ы, подбор, квиз, сравнение, успешный заказ
    admin/                      схемы форм, компоненты и хелперы админки
  layouts/        SiteLayout, SiteHeader, MobileTabs, SiteFooter
  pages/          страницы витрины и admin/**
  lib/            utils (в т.ч. formatPhoneDigits/digitsFromPhone), constants, storage
  types/
e2e/              Playwright-тесты (desktop + mobile), требуют запущенного REST API
scripts/          verify-api.mjs (сквозная проверка API+админки), gen-404.mjs (SPA fallback)
screenshots/audit/ снимки UI-аудита
```

## Админка

- **Обзор** — счётчики (номера, тарифы, заказы, сумма) и последние заказы.
- **Витрина** — коллекция карточек для карусели на главной: номер, название/цена тарифа,
  интернет, минуты и СМС, отдельные тоглы «Безлимит» и «Безлимит на соцсети», флаг
  «Показывать в карусели». Справа — живой предпросмотр; на сайте карточки лежат стопкой
  из трёх и листаются стрелками (REST: `/api/storefront-cards`, Supabase: `storefront_card`).
- **Категории** — справочник: добавление/удаление, количество номеров в категории.
  Категория сразу видна в фильтрах витрины; удалить категорию с номерами нельзя,
  а при добавлении номера без категорий показывается алерт со ссылкой на раздел.
- **Номера** — поиск, фильтры (статус/категория), сортировка (цена/скидка/новые),
  переключение активности, удаление. Редактор: номер, категория, базовая цена,
  скидка %, ручная цена (перекрывает скидку), теги, описание, активность.
- **Тарифы** — карточки с пакетами, статус, удаление; редактор с пакетами
  (ГБ/минуты/безлимит/соцсети/доплата).
- **Заказы** — новые заказы с витрины (снимок сервера), детали, удаление, завершение
  с переносом в «Историю».
- **Настройки** — только смена пароля администратора (в Supabase-режиме — пароль
  учётной записи Supabase Auth).

## Логотип и демо-данные

Замените `public/logo.svg` — шапка, футер, админка и фавикон подхватят файл автоматически.

Номера, тарифы и заказы — вымышленные, оплата не подключена. Сброс к сидам в
REST-режиме — `cd server && npm run seed`; в Supabase — `supabase/seed.sql`
(см. `../supabase/README.md`).
