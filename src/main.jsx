import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { initialMode } from './hooks/useMode';
import { readStore } from './lib/store';
import { applyTheme } from './lib/theme';

// Paint in last visit's team colours straight away. App corrects it if he has
// been traded since.
applyTheme({ ...readStore('sweater'), mode: initialMode() });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
