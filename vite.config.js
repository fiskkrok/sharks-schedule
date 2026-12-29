import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The NHL API sends no CORS headers, so the browser can't call it directly.
// Locally Vite forwards /api; in production the Cloudflare worker does the
// same job (see src/config.js). Both map /api/<path> to /v1/<path>.
const proxy = {
  '/api': {
    target: 'https://api-web.nhle.com',
    changeOrigin: true,
    followRedirects: true, // the /now endpoints answer with a 307
    rewrite: (path) => path.replace(/^\/api/, '/v1'),
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  preview: { proxy },
});
