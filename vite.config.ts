import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    // Keep the browser's Host header so the API's same-origin check matches (ADR-0005).
    proxy: { '/api': { target: 'http://127.0.0.1:8787', changeOrigin: false } },
  },
  build: {
    rollupOptions: {
      input: { main: 'index.html', admin: 'admin.html' },
    },
  },
});
