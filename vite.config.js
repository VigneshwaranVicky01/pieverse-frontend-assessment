import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 3000, host: true, open: 'index.html' },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './test/App.test.jsx',
  },
});
