import { Toaster } from 'sonner';

/** Единый тостер приложения (sonner). Монтируется в корне App. */
export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      theme="light"
      richColors
      closeButton
      offset={76}
      toastOptions={{
        classNames: {
          toast: 'font-sans rounded-xl border-line',
          title: 'font-semibold',
        },
      }}
    />
  );
}
