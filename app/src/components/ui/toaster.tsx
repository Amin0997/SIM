import { Toaster } from 'sonner';

/** Единый тостер приложения (sonner): тёмная pill-плашка старого сайта. Монтируется в корне App. */
export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      theme="light"
      richColors={false}
      closeButton
      offset={84}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: 'dark-toast font-sans',
          title: 'dark-toast-title',
          description: 'dark-toast-description',
          actionButton: 'dark-toast-action',
          closeButton: 'dark-toast-close',
        },
      }}
    />
  );
}
