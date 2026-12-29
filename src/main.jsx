import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { initialMode } from './hooks/useMode';
import { readStore } from './lib/store';
import { applyTheme } from './lib/theme';
import { TextProvider } from './text';

// Paint in last visit's team colours straight away. App corrects it if he has
// been traded since.
applyTheme({ ...readStore('sweater'), mode: initialMode() });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <TextProvider>
      <App />
    </TextProvider>
  </StrictMode>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}
