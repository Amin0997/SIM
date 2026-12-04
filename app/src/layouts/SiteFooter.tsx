import { Link } from 'react-router-dom';
import { Info, Mail, MapPin, Phone } from 'lucide-react';
import { Brand } from '@/components/brand/Brand';
import { MessengerLinks } from '@/components/site/MessengerLinks';
import {
  BRAND_NAME,
  BRAND_SUFFIX,
  BRAND_TAGLINE,
  COMPANY,
  CONTACT_EMAIL,
  CONTACT_HOURS,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_TEL,
  MAIN_NAV,
  SECOND_PHONE_DISPLAY,
  SECOND_PHONE_TEL,
} from '@/lib/constants';

const CATALOG_LINKS = [
  { to: '/numbers', label: 'Номера МегаФона' },
  { to: '/tariffs', label: 'Тарифы' },
  { to: '/how', label: 'Как это работает' },
  { to: '/faq', label: 'Вопросы и ответы' },
] as const;

/** Футер старого сайта: тёмный (#0B1710), 4 колонки, крупный телефон, светлые ссылки. */
export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-10 bg-ink-deep pb-[calc(56px+env(safe-area-inset-bottom))] pt-[clamp(44px,5vw,72px)] text-footer-text md:pb-0">
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-8 pb-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_1fr] lg:gap-[clamp(24px,3vw,48px)]">
          <div className="max-w-[36ch] sm:col-span-2 lg:col-span-1">
            <Brand inverse />
            <p className="mt-4 text-[15.5px] leading-relaxed text-footer-muted">{BRAND_TAGLINE}</p>
            <a
              href={`tel:${CONTACT_PHONE_TEL}`}
              className="mt-[18px] inline-flex min-h-11 items-center text-[24px] font-extrabold text-mint-ink transition-colors duration-150 hover:text-footer-link-hover"
            >
              {CONTACT_PHONE_DISPLAY}
            </a>
            <p className="mt-0.5 flex items-center gap-2 text-sm font-semibold text-footer-dim">
              <Phone className="size-4 shrink-0" aria-hidden />
              {CONTACT_HOURS}
            </p>
            <a
              href={`tel:${SECOND_PHONE_TEL}`}
              className="mt-1.5 inline-flex min-h-10 items-center gap-2 text-[16.5px] font-bold text-footer-text transition-colors duration-150 hover:text-footer-link-hover"
              aria-label={`Второй телефон: ${SECOND_PHONE_DISPLAY}`}
            >
              <Phone className="size-[15px] shrink-0 text-brand-400" aria-hidden />
              {SECOND_PHONE_DISPLAY}
              <span className="text-[12.5px] font-semibold text-footer-dim">городской</span>
            </a>
            <div className="mt-3 flex flex-col gap-1 text-[15px] text-footer-muted">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex min-h-11 items-center gap-2 hover:text-footer-link-hover"
              >
                <Mail className="size-4 shrink-0 text-brand-400" aria-hidden />
                {CONTACT_EMAIL}
              </a>
              <span className="inline-flex items-center gap-2">
                <MapPin className="size-4 shrink-0 text-brand-400" aria-hidden />
                {COMPANY.address}
              </span>
            </div>
            <MessengerLinks className="mt-6" />
          </div>

          <nav aria-label="Каталог">
            <h3 className="mb-3.5 text-[15px] font-extrabold uppercase tracking-[0.08em] !text-footer-dim">
              Каталог
            </h3>
            <ul className="flex flex-col gap-0.5">
              {CATALOG_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="inline-flex min-h-11 items-center border-b-[1.5px] border-transparent text-base font-semibold text-footer-text transition-colors duration-150 hover:border-accent-dark hover:text-footer-link-hover"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Сервис">
            <h3 className="mb-3.5 text-[15px] font-extrabold uppercase tracking-[0.08em] !text-footer-dim">
              Сервис
            </h3>
            <ul className="flex flex-col gap-0.5">
              {MAIN_NAV.slice(0, 4).map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-11 items-center border-b-[1.5px] border-transparent text-base font-semibold text-footer-text transition-colors duration-150 hover:border-accent-dark hover:text-footer-link-hover"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/admin"
                  className="hidden min-h-11 items-center border-b-[1.5px] border-transparent text-base font-semibold text-footer-text transition-colors duration-150 hover:border-accent-dark hover:text-footer-link-hover md:inline-flex"
                >
                  Админка
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <h3 className="mb-3.5 text-[15px] font-extrabold uppercase tracking-[0.08em] !text-footer-dim">
              Реквизиты
            </h3>
            <ul className="flex flex-col gap-1 text-[15px] leading-relaxed text-footer-muted">
              <li>{COMPANY.legalName}</li>
              <li>ИНН {COMPANY.inn}</li>
              <li>ОГРНИП {COMPANY.ogrnip}</li>
              <li>Оператор связи — МегаФон</li>
            </ul>
            <p className="mt-[18px] flex gap-2.5 text-sm leading-snug text-footer-dim">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              Цены на сайте не являются публичной офертой.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-1 border-t border-footer-line py-[22px]">
          <p className="text-sm leading-relaxed text-footer-dim">
            © {year} <strong className="font-bold text-[#D6EADF]">{BRAND_NAME}</strong>
            {BRAND_SUFFIX}. Сервис подключения номеров МегаФона.
          </p>
          <p className="text-sm leading-relaxed text-footer-dim">
            Информация на сайте не является публичной офертой. Условия и стоимость уточняйте у
            оператора.
          </p>
        </div>
      </div>
    </footer>
  );
}
