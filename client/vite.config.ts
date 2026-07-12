import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        // Critical for SSE: disable response buffering so chunks flow through immediately
        configure: (proxy) => {
          proxy.on('proxyReq', (_proxyReq, req) => {
            // Log proxy requests in dev
            console.log('[Proxy]', req.method, req.url);
          });
        },
      },
    },
  },
});
