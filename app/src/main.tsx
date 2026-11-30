import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from '@/app/store';
import { App } from '@/app/App';
import { ROUTER_BASENAME } from '@/api/config';
import './index.css';

/**
 * basename берётся из базы сборки: локально '/', на GitHub Pages '/SIM'.
 * Так все ссылки (`/numbers`, `/admin`, ...) автоматически получают префикс
 * подпапки, а прямые ссылки вроде /SIM/numbers работают после 404-fallback.
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter basename={ROUTER_BASENAME}>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);
