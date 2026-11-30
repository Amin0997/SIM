import { useCallback } from 'react';
import { toast } from 'sonner';
import { useAppDispatch } from '@/app/hooks';
import type { CartItemKind, PhoneNumber, Tariff } from '@/types';
import { formatPrice } from '@/lib/utils';
import {
  addNumber as addNumberAction,
  addTariff as addTariffAction,
  clear as clearAction,
  remove as removeAction,
  setQty as setQtyAction,
} from '@/features/cart/cartSlice';
import type { CartLine } from '@/features/cart/cartSelectors';
import { useCartLines } from '@/api/hooks';
import { closeCart, openCart, selectIsCartOpen, toggleCart } from '@/features/ui/uiSlice';
import { useAppSelector } from '@/app/hooks';

export interface UseCartResult {
  lines: CartLine[];
  count: number;
  total: number;
  /** Каталог ещё грузится — строки корзины могут быть ещё не «разрешены». */
  isLoading: boolean;
  isOpen: boolean;
  addNumber: (number: PhoneNumber) => void;
  addTariff: (tariff: Tariff) => void;
  remove: (kind: CartItemKind, id: string) => void;
  setQty: (kind: CartItemKind, id: string, qty: number) => void;
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
}

/**
 * Удобный фасад корзины для витрины: действия + тосты + вычисленные строки/сумма.
 * Данные каталога берутся из API (`useCartLines`), поэтому корзина всегда показывает
 * актуальные названия и цены с сервера.
 * Пример: `const cart = useCart(); cart.addNumber(number);`
 */
export function useCart(): UseCartResult {
  const dispatch = useAppDispatch();
  const { lines, count, total, isLoading } = useCartLines();
  const isOpen = useAppSelector(selectIsCartOpen);

  const open = useCallback(() => dispatch(openCart()), [dispatch]);
  const close = useCallback(() => dispatch(closeCart()), [dispatch]);
  const toggle = useCallback(() => dispatch(toggleCart()), [dispatch]);

  const addNumber = useCallback(
    (number: PhoneNumber) => {
      dispatch(addNumberAction(number.id));
      toast.success('Номер добавлен в корзину', {
        description: number.number,
        action: { label: 'Открыть', onClick: () => dispatch(openCart()) },
      });
    },
    [dispatch],
  );

  const addTariff = useCallback(
    (tariff: Tariff) => {
      dispatch(addTariffAction({ id: tariff.id }));
      toast.success('Тариф добавлен в корзину', {
        description: `${tariff.name} · ${formatPrice(tariff.price)}/мес`,
        action: { label: 'Открыть', onClick: () => dispatch(openCart()) },
      });
    },
    [dispatch],
  );

  const remove = useCallback(
    (kind: CartItemKind, id: string) => {
      dispatch(removeAction({ kind, id }));
      toast.info('Удалено из корзины');
    },
    [dispatch],
  );

  const setQty = useCallback(
    (kind: CartItemKind, id: string, qty: number) => {
      dispatch(setQtyAction({ kind, id, qty }));
    },
    [dispatch],
  );

  const clear = useCallback(() => {
    dispatch(clearAction());
    toast.info('Корзина очищена');
  }, [dispatch]);

  return {
    lines,
    count,
    total,
    isLoading,
    isOpen,
    addNumber,
    addTariff,
    remove,
    setQty,
    clear,
    openCart: open,
    closeCart: close,
    toggleCart: toggle,
  };
}
