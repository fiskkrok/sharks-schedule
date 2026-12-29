import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { homeScreen } from './tools/homeScreen.js';

// The NHL API sends no CORS headers, so the browser can't call it directly.
// On the site, api/ forwards the requests; locally Vite does the same.
const proxy = {
  '/api/nhl': {
    target: 'https://api-web.nhle.com',
    changeOrigin: true,
    followRedirects: true, // the /now endpoints answer with a 307
    rewrite: (path) => path.replace(/^\/api\/nhl/, '/v1'),
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), homeScreen()],
  server: { proxy },
  preview: { proxy },
});
