import { useDispatch, useSelector, useStore } from 'react-redux';
import type { AppDispatch, AppStore, RootState } from '@/app/store';

/** Типизированный dispatch. */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();

/** Типизированный useSelector. */
export const useAppSelector = useSelector.withTypes<RootState>();

/** Типизированный store (для getState внутри обработчиков). */
export const useAppStore = useStore.withTypes<AppStore>();
