import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Brand } from '@/components/brand/Brand';
import { Separator } from '@/components/ui/separator';
import {
  BRAND_NAME,
  BRAND_SUFFIX,
  BRAND_TAGLINE,
  COMPANY,
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
  MAIN_NAV,
} from '@/lib/constants';

const CATALOG_LINKS = [
  { to: '/numbers', label: 'Номера МегаФона' },
  { to: '/tariffs', label: 'Тарифы' },
  { to: '/how', label: 'Как это работает' },
  { to: '/faq', label: 'Вопросы и ответы' },
] as const;

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-line bg-surface/70 pb-[calc(56px+env(safe-area-inset-bottom))] md:pb-0">
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div className="max-w-xs">
            <Brand />
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">{BRAND_TAGLINE}</p>
            <div className="mt-5 flex flex-col gap-2 text-sm text-ink-soft">
              <a
                href={`tel:${CONTACT_PHONE_TEL}`}
                className="inline-flex items-center gap-2 font-semibold hover:text-brand-700"
              >
                <Phone className="size-4 text-brand-500" aria-hidden />
                {CONTACT_PHONE_DISPLAY}
              </a>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-2 hover:text-brand-700"
              >
                <Mail className="size-4 text-brand-500" aria-hidden />
                {CONTACT_EMAIL}
              </a>
              <span className="inline-flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden />
                {COMPANY.address}
              </span>
            </div>
          </div>

          <nav aria-label="Каталог">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Каталог</p>
            <ul className="mt-4 flex flex-col gap-2.5">
              {CATALOG_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-ink-soft transition-colors hover:text-brand-700"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Сервис">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Сервис</p>
            <ul className="mt-4 flex flex-col gap-2.5">
              {MAIN_NAV.slice(0, 4).map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-sm text-ink-soft transition-colors hover:text-brand-700"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/admin"
                  className="hidden text-sm text-ink-soft transition-colors hover:text-brand-700 md:inline-flex"
                >
                  Админка
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Реквизиты</p>
            <ul className="mt-4 flex flex-col gap-2 text-sm text-ink-soft">
              <li>{COMPANY.legalName}</li>
              <li>ИНН {COMPANY.inn}</li>
              <li>ОГРН {COMPANY.ogrn}</li>
              <li>Оператор связи — МегаФон</li>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col justify-between gap-3 text-xs leading-relaxed text-ink-muted sm:flex-row">
          <p>
            © {year} {BRAND_NAME}
            {BRAND_SUFFIX}. Сервис подключения номеров МегаФона.
          </p>
          <p className="max-w-xl sm:text-right">
            Информация на сайте не является публичной офертой. Условия и стоимость уточняйте у
            оператора.
          </p>
        </div>
      </div>
    </footer>
  );
}
