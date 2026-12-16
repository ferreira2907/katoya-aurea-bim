import { defineConfig } from 'vite';
export default defineConfig({
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, assetsInlineLimit: 0, rollupOptions: { input: { main: 'index.html', lab: 'seq-lab.html' } } },
  server: { port: 4180 },
});
