import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Theme } from '@astryxdesign/core';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import App from './App.jsx';
import { AuthProvider } from './hooks/useAuth.jsx';
import './styles/global.css';
import './styles/shadcn.css';
import './styles/components.css';
import './styles/dashboard.css';
import './styles/cohort-directory.css';
import './styles/micro-interactions.css';
import { initElasticOverscroll } from './utils/elasticOverscroll.js';
import { initEditorialSelects } from './utils/editorialSelects.js';

initElasticOverscroll();
initEditorialSelects();

function readDocumentMode() {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  return root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark'
    ? 'dark'
    : 'light';
}

// eslint-disable-next-line react-refresh/only-export-components
function SyncedAstryxTheme({ children }) {
  const [mode, setMode] = useState(readDocumentMode);

  useEffect(() => {
    const syncFromDom = () => {
      const nextMode = readDocumentMode();
      setMode((prev) => (prev === nextMode ? prev : nextMode));
    };

    const observer = new MutationObserver(syncFromDom);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme']
    });

    const handleStorage = (event) => {
      if (event.key && event.key !== 'menty_theme') return;
      if (event.newValue === 'dark' || event.newValue === 'light') {
        document.documentElement.setAttribute('data-theme', event.newValue);
        document.documentElement.classList.toggle('dark', event.newValue === 'dark');
        setMode((prev) => (prev === event.newValue ? prev : event.newValue));
      } else {
        syncFromDom();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      observer.disconnect();
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return (
    <Theme theme={neutralTheme} mode={mode}>
      {children}
    </Theme>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <SyncedAstryxTheme>
        <AuthProvider>
          <App />
        </AuthProvider>
      </SyncedAstryxTheme>
    </BrowserRouter>
  </StrictMode>
);
