# MegaTon (sim) — React-приложение

Сайт продажи номеров МегаФона + админ-панель. Один SPA: витрина, корзина, оформление,
управление каталогом.

Стек: **React 19 · TypeScript · Vite 8 · Tailwind 4 · Redux Toolkit · React Router 7 ·
Radix UI · Framer Motion · React Hook Form + Zod · Sonner · Playwright**.

## Быстрый старт

```bash
cd app
npm install          # если node_modules ещё нет
npm run dev          # http://localhost:5173
```

Сборка и проверки:

```bash
npm run build        # tsc -b && vite build
npm run preview      # посмотреть собранную версию
npm run test:e2e     # Playwright (использует установленный Chrome, качать браузеры не нужно)
```

## Маршруты

| Путь | Что это |
|---|---|
| `/` | Главная: подбор номера по последним 4 цифрам, как это работает, тизер тарифов |
| `/numbers` | Каталог номеров: поиск, категория, формат, цена, скидки, сортировка |
| `/tariffs` | Тарифы (шаг 2): каталог, сравнение, подбор за 3 вопроса |
| `/how` | Как это работает, получение (eSIM/салон), гарантии |
| `/faq` | Вопросы и ответы, контакты, документы |
| `/checkout` | Оформление заказа |
| `/admin` | Админ-панель (вход по паролю, демо-пароль `admin`) |

Админка: `/admin` → Обзор, Номера, Тарифы, Заказы, Настройки.
Можно добавлять/редактировать номера (категория, формат, базовая цена, **скидка в процентах**
и **ручная цена**, теги, описание, активность), тарифы с пакетами (ГБ/минуты/соцсети/доплата),
смотреть заказы и менять пароль.

## Как хранятся данные

Бэкенда нет: Redux Toolkit + сохранение в `localStorage` (ключ `megaton:v1`).
Изменения из админки сразу видны на витрине и переживают перезагрузку.
Сброс: «Настройки → Сбросить демо-данные» или `localStorage.removeItem('megaton:v1')`.

## Структура

```
src/
  app/            store, persistence, роутер (App.tsx)
  components/
    ui/           UI-кит в стиле shadcn (Button, Card, Dialog, Sheet, Select, Slider, ...)
    site/         блоки витрины (Section, Reveal, CtaBanner, EmptyState, ...)
    brand/        <Brand/> — MegaTon + маленький «sim», логотип-плейсхолдер в public/logo.svg
  data/           сиды: 24 номера, 12 тарифов (замените public/logo.svg, чтобы поставить свой логотип)
  features/
    numbers/ tariffs/ cart/ orders/ session/ ui/   RTK-слайсы
    storefront/   карточки, sheet'ы, подбор, квиз, сравнение, успешный заказ
    admin/        схемы форм, компоненты и хелперы админки
  layouts/        SiteLayout, SiteHeader, MobileTabs (нижние табы 56px), SiteFooter
  pages/          страницы витрины и admin/**
  lib/            utils, constants, storage
  types/
e2e/              Playwright-тесты (desktop + mobile projects)
screenshots/audit/ снимки UI-аудита (1440/1024/768/390 + состояния)
```

## Логотип

Замените `public/logo.svg` — шапка, футер, админка и фавикон подхватят файл автоматически.

## Демо-данные

Номера и тарифы — вымышленные, оплата не подключена, заказ формируется только в браузере.
Не является публичной офертой.
