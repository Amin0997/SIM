import { Check, Minus, Nfc, Store } from 'lucide-react';
import type { Tariff } from '@/types';
import { formatPrice } from '@/lib/utils';
import {
  extraPackages,
  formatGb,
  formatMinutes,
  tariffHasSocial,
  tariffInternet,
  tariffMinutes,
} from '@/features/storefront/tariff-utils';

/** Адаптивная таблица сравнения тарифов (на мобильном — горизонтальный скролл). */
export function TariffCompare({ tariffs }: { tariffs: Tariff[] }) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-soft">
      <div className="overflow-x-auto [contain:paint]">
        <table className="w-full min-w-[780px] border-collapse text-sm">
          <caption className="sr-only">Сравнение тарифов МегаФона по пакетам и цене</caption>
          <thead>
            <tr className="border-b border-line bg-canvas/70 text-left text-[11px] uppercase tracking-[0.08em] text-ink-muted">
              <th scope="col" className="sticky left-0 z-10 bg-canvas px-4 py-3 font-bold">
                Тариф
              </th>
              <th scope="col" className="px-4 py-3 font-bold">
                Цена / мес
              </th>
              <th scope="col" className="px-4 py-3 font-bold">
                Интернет
              </th>
              <th scope="col" className="px-4 py-3 font-bold">
                Минуты
              </th>
              <th scope="col" className="px-4 py-3 font-bold">
                Соцсети
              </th>
              <th scope="col" className="px-4 py-3 font-bold">
                Формат
              </th>
              <th scope="col" className="px-4 py-3 font-bold">
                Доп. пакеты
              </th>
            </tr>
          </thead>
          <tbody>
            {tariffs.map((tariff) => {
              const extras = extraPackages(tariff);
              return (
                <tr
                  key={tariff.id}
                  className="border-b border-line/70 bg-surface transition-colors last:border-0 hover:bg-brand-50/50"
                >
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-inherit px-4 py-3 text-left font-bold text-ink"
                  >
                    <span className="flex items-center gap-2">
                      {tariff.name}
                      {tariff.popular ? (
                        <span className="rounded-pill bg-brand-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">
                          Хит
                        </span>
                      ) : null}
                    </span>
                  </th>
                  <td className="whitespace-nowrap px-4 py-3 font-extrabold text-ink tabular-nums">
                    {formatPrice(tariff.price)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                    {formatGb(tariffInternet(tariff))}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                    {formatMinutes(tariffMinutes(tariff))}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {tariffHasSocial(tariff) ? (
                      <span className="inline-flex items-center gap-1 text-brand-700">
                        <Check className="size-4" aria-hidden />
                        <span className="sr-only">Безлимит</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-ink-muted">
                        <Minus className="size-4" aria-hidden />
                        <span className="sr-only">Нет</span>
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold">
                      {tariff.formats.includes('eSIM') ? (
                        <span className="inline-flex items-center gap-1">
                          <Nfc className="size-3.5 text-brand-600" aria-hidden />
                          eSIM
                        </span>
                      ) : null}
                      {tariff.formats.includes('салон') ? (
                        <span className="inline-flex items-center gap-1">
                          <Store className="size-3.5 text-brand-600" aria-hidden />
                          Салон
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">
                    {extras.length > 0
                      ? extras.map((pack) => (
                          <span key={pack.id} className="block">
                            {pack.title}
                            {pack.priceAddon ? ` · +${formatPrice(pack.priceAddon)}` : ''}
                          </span>
                        ))
                      : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line bg-canvas/50 px-4 py-2.5 text-xs text-ink-muted">
        Прокручивайте таблицу по горизонтали, чтобы увидеть все условия.
      </p>
    </div>
  );
}
