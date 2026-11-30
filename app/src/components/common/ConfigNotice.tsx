import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { CONFIG_MISSING_MESSAGE, IS_CONFIG_MISSING } from '@/api/config';

const DISMISS_STORAGE_KEY = 'megaton:config-notice-dismissed';

/**
 * Предупреждение о production-сборке без Supabase.
 *
 * Если сайт собран без `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`, витрина и
 * админка пытаются ходить в REST `/api`, которого на GitHub Pages нет. Вместо
 * «белого экрана» и непонятных ошибок показываем одну закрываемую плашку с
 * объяснением, чего не хватает. В локальной сборке/деве и в Supabase-режиме
 * ничего не рендерится.
 */
export function ConfigNotice() {
  const [visible, setVisible] = useState(() => {
    if (!IS_CONFIG_MISSING) return false;
    try {
      return window.localStorage.getItem(DISMISS_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  if (!visible) return null;

  function dismiss() {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Приватный режим — просто скрываем до перезагрузки.
    }
  }

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex max-w-sm items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 pr-9 text-xs font-medium leading-relaxed text-amber-900 shadow-lift"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>
        <p className="font-bold">Supabase не настроен</p>
        <p>{CONFIG_MISSING_MESSAGE}</p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Скрыть предупреждение о конфигурации"
        className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-lg text-amber-800 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
