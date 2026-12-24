import './app/globals.css';
import './app.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { FeedbackHost } from '@/components/feedback';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ErrorBoundary } from '@/features/shared/ErrorBoundary';
import { BRAND_CSS } from '@/lib/brand';
import { I18nProvider } from '@/lib/i18n/client';
import { registerServiceWorker } from '@/platform/update';
import App from './App';

const brand = document.createElement('style');
brand.id = 'brand';
brand.textContent = BRAND_CSS;
document.head.append(brand);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <I18nProvider lang="th">
        <ThemeProvider>
          <ErrorBoundary>
            <App />
          </ErrorBoundary>
          <FeedbackHost />
        </ThemeProvider>
      </I18nProvider>
    </BrowserRouter>
  </StrictMode>,
);

void registerServiceWorker();
