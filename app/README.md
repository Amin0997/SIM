# MegaTon (sim) — React-приложение

Сайт продажи номеров МегаФона + админ-панель. Один SPA: витрина, корзина, оформление,
управление каталогом. **Данные живут на сервере** (`../server`: Express 5 + TypeScript +
zod + JSON-хранилище), SPA общается с ним через REST API.

Стек: **React 19 · TypeScript · Vite 8 · Tailwind 4 · Redux Toolkit + RTK Query ·
React Router 7 · Radix UI · Framer Motion · React Hook Form + Zod · Sonner · Playwright**.

## Быстрый старт

Нужны **два процесса**: бэкенд и витрина.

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
npm run build                    # tsc -b && vite build
npm run test:e2e                 # Playwright (нужен запущенный сервер + dev-витрина)
node scripts/verify-api.mjs      # сквозная проверка API+админки в headless Chrome
```

## Маршруты

| Путь | Что это |
|---|---|
| `/` | Главная: подбор номера по последним 4 цифрам, как это работает, тизер тарифов |
| `/numbers` | Каталог номеров: поиск, категория, цена, скидки, сортировка |
| `/tariffs` | Тарифы (шаг 2): каталог, сравнение, подбор за 3 вопроса |
| `/how` | Как это работает, получение, гарантии |
| `/faq` | Вопросы и ответы, контакты, документы |
| `/checkout` | Оформление заказа (POST /api/orders, номер заказа присваивает сервер) |
| `/admin` | Админ-панель (вход по паролю, по умолчанию `admin`) |

Админка: `/admin` → Обзор, Номера, Тарифы, Заказы, Настройки.

## Как устроена интеграция с API

```
src/api/
  client.ts     fetch-обёртка: база /api, Bearer-токен из localStorage ('megaton:token'),
                разбор ошибок сервера { error: { code, message, details } }, ApiError
  apiSlice.ts   RTK Query: endpoints numbers/tariffs/orders/auth + tagTypes для инвалидации
  hooks.ts      useAllNumbers / useActiveNumbers / useAllTariffs / useActiveTariffs / useOrders
                (подписка на кэш + refetch/error state для скелетонов и «Повторить»)
  errors.ts     текст ошибки для toast/полей формы (queryErrorMessage/queryFieldError)
  types.ts      типы запросов/ответов (конверт { items, total } и т.д.)
```

Принципы:

- **Сервер — источник истины.** Каталог номеров/тарифов и заказы читаются и
  мутируются только через API; после мутации RTK Query инвалидирует теги
  `NumberList`/`TariffList`/`OrderList`, поэтому витрина сразу показывает изменения.
  Никакого localStorage-персиста каталога больше нет (`app/persistence.ts` хранит
  только корзину).
- **Сессия админа** — подписанный токен сервера в `localStorage['megaton:token']`.
  Восстановление после F5 — `GET /api/auth/me` (экран «Проверяем сессию…»),
  логаут — `POST /api/auth/logout` + очистка токена и кэша RTK Query. На 401 сессия
  автоматически закрывается с toast «Сессия истекла».
- **Заказ считает сервер.** В `POST /api/orders` уходят только позиции и контакты;
  цены, суммы и номер заказа (`MT-XXXX`) возвращает сервер. Экран успеха и
  `/admin/orders` показывают именно серверный снимок заказа.
- **Корзина** — клиентская (RTK + `localStorage['megaton:cart']`), товары в ней
  резолвятся в актуальный каталог из API.

## API (используемые эндпоинты)

| Метод | Эндпоинт | Доступ | Назначение |
|---|---|---|---|
| GET | `/api/health` | публично | живость сервера |
| GET | `/api/numbers?active=` | публично | каталог номеров (`{ items, total }`) |
| POST/PATCH/DELETE | `/api/numbers(/:id)` | Bearer | CRUD номеров |
| GET | `/api/tariffs?active=` | публично | линейка тарифов |
| POST/PATCH/DELETE | `/api/tariffs(/:id)` | Bearer | CRUD тарифов с пакетами |
| POST | `/api/orders` | публично | создание заказа, цены считает сервер |
| GET/DELETE | `/api/orders(/:id)` | Bearer | заказы в админке |
| POST | `/api/auth/login` | публично | `{ password }` → `{ token, expiresAt }` |
| GET | `/api/auth/me` | Bearer | проверка сессии после перезагрузки |
| POST | `/api/auth/logout` | Bearer | выход |
| POST | `/api/auth/change-password` | Bearer | смена пароля (старые токены отзываются) |

Модели: у `PhoneNumber` **нет поля `format`**, у `Tariff` — **нет `formats`**: любой
номер и тариф доступен и как eSIM, и в салоне, способ получения выбирает покупатель
при оформлении. Сортировки «по популярности» нет нигде: номера — по цене ↑/↓,
размеру скидки, новизне; тарифы — по цене ↑/↓ и новизне. `popular` у тарифа — это
только бейдж «Хит», а не сортировка.

## Структура

```
src/
  api/            интеграция с бэкендом (client, RTK Query, хуки, типы, ошибки)
  app/            store (RTK Query + корзина + сессия), persistence (корзина), роутер (App.tsx)
  components/
    ui/           UI-кит старого сайта (Button, Card, Dialog, Sheet, Select, Slider, ...)
    site/         блоки витрины (Section, Reveal, CtaBanner, EmptyState, ServerUnavailable, ...)
    brand/        <Brand/> — MegaTon + маленький «sim»
  data/           сиды (используются как демо-набор на сервере)
  features/
    numbers/ tariffs/ orders/   селекторы поверх кэша RTK Query
    cart/ session/ ui/          клиентские слайсы (корзина, сессия-проекция, UI)
    storefront/                 карточки, sheet'ы, подбор, квиз, сравнение, успешный заказ
    admin/                      схемы форм, компоненты и хелперы админки
  layouts/        SiteLayout, SiteHeader, MobileTabs, SiteFooter
  pages/          страницы витрины и admin/**
  lib/            utils, constants, storage
  types/
e2e/              Playwright-тесты (desktop + mobile), требуют запущенного API
scripts/          verify-api.mjs — сквозная проверка API и админки в headless Chrome
screenshots/audit/ снимки UI-аудита
```

## Админка

- **Обзор** — счётчики (номера, тарифы, заказы, сумма) и последние заказы.
- **Номера** — поиск, фильтры (статус/категория), сортировка (цена/скидка/новые),
  переключение активности, удаление. Редактор: номер, категория, базовая цена,
  скидка %, ручная цена (перекрывает скидку), теги, описание, активность.
  Поля «Формат получения» и блока «Оформление карточки» нет.
- **Тарифы** — карточки с пакетами, статус, удаление; редактор с пакетами
  (ГБ/минуты/безлимит/соцсети/доплата). Поля «Форматы получения» и превью нет.
- **Заказы** — заказы с витрины (снимок сервера), детали, удаление.
- **Настройки** — только смена пароля администратора (через API). Сброса демо-данных
  в UI больше нет: это делается на сервере командой `cd server && npm run seed`.

## Логотип и демо-данные

Замените `public/logo.svg` — шапка, футер, админка и фавикон подхватят файл автоматически.

Номера, тарифы и заказы — вымышленные, оплата не подключена. Сброс к сидам —
`cd server && npm run seed` (пароль администратора сохраняется).
