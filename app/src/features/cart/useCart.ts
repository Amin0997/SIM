import { useCallback } from 'react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import type { CartItemKind, PhoneNumber, Tariff } from '@/types';
import { formatPrice } from '@/lib/utils';
import {
  addNumber as addNumberAction,
  addTariff as addTariffAction,
  clear as clearAction,
  remove as removeAction,
  setQty as setQtyAction,
} from '@/features/cart/cartSlice';
import {
  selectCartLines,
  selectCartTotal,
  selectCartTotalItems,
  type CartLine,
} from '@/features/cart/cartSelectors';
import { closeCart, openCart, toggleCart } from '@/features/ui/uiSlice';
import { selectIsCartOpen } from '@/features/ui/uiSlice';

export interface UseCartResult {
  lines: CartLine[];
  count: number;
  total: number;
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
 * Пример: `const cart = useCart(); cart.addNumber(number);`
 */
export function useCart(): UseCartResult {
  const dispatch = useAppDispatch();
  const lines = useAppSelector(selectCartLines);
  const count = useAppSelector(selectCartTotalItems);
  const total = useAppSelector(selectCartTotal);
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
