import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { homeScreen } from './tools/homeScreen.js';
import { localApi } from './tools/localApi.js';

export default defineConfig({
  plugins: [react(), tailwindcss(), homeScreen(), localApi()],
});
