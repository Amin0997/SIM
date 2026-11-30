import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CartSheet } from '@/features/cart/CartSheet';
import { PageLoader } from '@/components/common/PageLoader';
import { SiteFooter } from '@/layouts/SiteFooter';
import { SiteHeader } from '@/layouts/SiteHeader';
import { MobileTabs } from '@/layouts/MobileTabs';

/**
 * Каркас витрины: шапка, контент с короткой анимацией перехода (200 мс),
 * футер, мобильные табы и корзина.
 * Высота нижних табов учитывается в padding-bottom основной области.
 */
export function SiteLayout() {
  const location = useLocation();

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-canvas">
      <SiteHeader />
      <main className="flex-1 pb-[calc(56px+env(safe-area-inset-bottom))] md:pb-0">
        <Suspense fallback={<PageLoader />}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 0.8, 0.3, 1] }}
          >
            <Outlet />
          </motion.div>
        </Suspense>
      </main>
      <SiteFooter />
      <MobileTabs />
      <CartSheet />
    </div>
  );
}
