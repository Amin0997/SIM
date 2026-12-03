import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppToaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ConfigNotice } from '@/components/common/ConfigNotice';
import { PageLoader } from '@/components/common/PageLoader';
import { ScrollToTop } from '@/components/common/ScrollToTop';
import { SiteLayout } from '@/layouts/SiteLayout';

const HomePage = lazy(() => import('@/pages/HomePage'));
const NumbersPage = lazy(() => import('@/pages/NumbersPage'));
const TariffsPage = lazy(() => import('@/pages/TariffsPage'));
const HowPage = lazy(() => import('@/pages/HowPage'));
const FaqPage = lazy(() => import('@/pages/FaqPage'));
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

// Админка (/admin/*): вход, лэйаут и вложенные разделы.
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'));
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const AdminStorefrontPage = lazy(() => import('@/pages/admin/AdminStorefrontPage'));
const AdminNumbersPage = lazy(() => import('@/pages/admin/AdminNumbersPage'));
const AdminCategoriesPage = lazy(() => import('@/pages/admin/AdminCategoriesPage'));
const AdminNumberEditorPage = lazy(() => import('@/pages/admin/AdminNumberEditorPage'));
const AdminTariffsPage = lazy(() => import('@/pages/admin/AdminTariffsPage'));
const AdminTariffEditorPage = lazy(() => import('@/pages/admin/AdminTariffEditorPage'));
const AdminOrdersPage = lazy(() => import('@/pages/admin/AdminOrdersPage'));
const AdminHistoryPage = lazy(() => import('@/pages/admin/AdminHistoryPage'));
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'));

/**
 * Корневой роутер MegaTon.
 * Витрина живёт в SiteLayout; админка — отдельным деревом (/admin/*).
 */
export function App() {
  return (
    <TooltipProvider delayDuration={200}>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="numbers" element={<NumbersPage />} />
            <Route path="tariffs" element={<TariffsPage />} />
            <Route path="how" element={<HowPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path="admin" element={<AdminPage />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="storefront" element={<AdminStorefrontPage />} />
            <Route path="numbers" element={<AdminNumbersPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="numbers/new" element={<AdminNumberEditorPage />} />
            <Route path="numbers/:id" element={<AdminNumberEditorPage />} />
            <Route path="tariffs" element={<AdminTariffsPage />} />
            <Route path="tariffs/new" element={<AdminTariffEditorPage />} />
            <Route path="tariffs/:id" element={<AdminTariffEditorPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="history" element={<AdminHistoryPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Routes>
      </Suspense>
      <ConfigNotice />
      <AppToaster />
    </TooltipProvider>
  );
}
