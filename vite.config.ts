/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// All public APIs used here send `Access-Control-Allow-Origin: *`, so no dev proxy is
// required — the built app calls them directly from the browser.
export default defineConfig(({ mode }) => ({
  // GitHub Pages serves the site from /travell-planner/ (`vite build --mode pages`, see `npm run deploy`).
  // Locally (dev, preview, e2e) the app stays at the root.
  base: mode === 'pages' ? '/travell-planner/' : '/',
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, strictPort: true },
  // Entry chunk = React + framer-motion + TanStack Query + zod (~165 kB gzip); the plan page,
  // Recharts and Leaflet are lazy-loaded chunks.
  build: { chunkSizeWarningLimit: 600 },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
}));
