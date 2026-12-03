import { Check, Minus } from 'lucide-react';
import type { Tariff } from '@/types';
import { formatPrice } from '@/lib/utils';
import {
  extraPackages,
  formatGb,
  formatMinutes,
  formatSms,
  tariffHasSocial,
  tariffInternet,
  tariffMinutes,
  tariffSms,
} from '@/features/storefront/tariff-utils';

/**
 * Таблица сравнения старого сайта (`table-card` + `compare-table`):
 * белая карточка с 1.5px рамкой, крупный радиус, шапка на canvas-alt,
 * фиолетовые «быстро»-метки, зелёный «да» / серый «нет».
 */
export function TariffCompare({ tariffs }: { tariffs: Tariff[] }) {
  return (
    <div className="overflow-hidden rounded-xl border-[1.5px] border-line bg-surface shadow-soft">
      <div className="overflow-x-auto overscroll-x-contain [contain:paint]">
        <table className="w-full min-w-[860px] border-collapse text-base">
          <caption className="sr-only">Сравнение тарифов МегаФона по пакетам и цене</caption>
          <thead>
            <tr className="border-b-[1.5px] border-line-strong bg-canvas-alt text-left text-[13.5px] uppercase tracking-[0.05em] text-ink-muted">
              <th scope="col" className="sticky left-0 z-10 bg-canvas-alt px-[18px] py-3.5 font-extrabold">
                Тариф
              </th>
              <th scope="col" className="px-[18px] py-3.5 font-extrabold">
                Цена / мес
              </th>
              <th scope="col" className="px-[18px] py-3.5 font-extrabold">
                Интернет
              </th>
              <th scope="col" className="px-[18px] py-3.5 font-extrabold">
                Минуты
              </th>
              <th scope="col" className="px-[18px] py-3.5 font-extrabold">
                СМС
              </th>
              <th scope="col" className="px-[18px] py-3.5 font-extrabold">
                Соцсети
              </th>
              <th scope="col" className="px-[18px] py-3.5 font-extrabold">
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
                  className="border-b border-line bg-surface transition-colors duration-150 last:border-0 hover:bg-[#F1FAF4]"
                >
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-inherit px-[18px] py-3.5 text-left font-bold text-ink"
                  >
                    <span className="flex flex-col gap-0.5">
                      <span className="flex items-center gap-2">
                        {tariff.name}
                        {tariff.popular ? (
                          <span className="rounded-pill bg-accent-tint px-2 py-[2px] text-[10.5px] font-extrabold uppercase tracking-[0.05em] text-accent-deeper">
                            Хит
                          </span>
                        ) : null}
                      </span>
                      <span className="text-[13.5px] font-semibold text-ink-muted">
                        eSIM или SIM в салоне
                      </span>
                    </span>
                  </th>
                  <td className="whitespace-nowrap px-[18px] py-3.5 text-[17px] font-extrabold text-ink tabular-nums">
                    {formatPrice(tariff.price)}
                  </td>
                  <td className="whitespace-nowrap px-[18px] py-3.5 font-semibold text-ink-soft">
                    {formatGb(tariffInternet(tariff))}
                  </td>
                  <td className="whitespace-nowrap px-[18px] py-3.5 font-semibold text-ink-soft">
                    {formatMinutes(tariffMinutes(tariff))}
                  </td>
                  <td className="whitespace-nowrap px-[18px] py-3.5 font-semibold text-ink-soft">
                    {formatSms(tariffSms(tariff))}
                  </td>
                  <td className="px-[18px] py-3.5">
                    {tariffHasSocial(tariff) ? (
                      <span className="inline-flex items-center gap-1.5 font-bold text-good">
                        <Check className="size-4" strokeWidth={3} aria-hidden />
                        Да
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-ink-muted">
                        <Minus className="size-4" aria-hidden />
                        Нет
                      </span>
                    )}
                  </td>
                  <td className="px-[18px] py-3.5 text-[13.5px] font-semibold text-ink-muted">
                    {extras.length > 0
                      ? extras.map((pack) => (
                          <span key={pack.id} className="block">
                            {pack.title}
                            {pack.priceAddon ? (
                              <span className="font-bold text-secondary">
                                {' '}
                                · +{formatPrice(pack.priceAddon)}
                              </span>
                            ) : (
                              ''
                            )}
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
      <p className="border-t border-line bg-canvas-alt px-4 py-2.5 text-[13.5px] font-semibold text-ink-muted">
        Прокручивайте таблицу по горизонтали, чтобы увидеть все условия.
      </p>
    </div>
  );
}
