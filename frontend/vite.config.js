
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

server: {
  proxy: {
    '/api/auth': {
      target: 'http://127.0.0.1:5003',
      changeOrigin: true,
    },
    '/api/admin': {
      target: 'http://127.0.0.1:5003',
      changeOrigin: true,
    },
    '/api/hr': {
      target: 'http://127.0.0.1:5003',
      changeOrigin: true,
    },
    '/api/analytics': {
      target: 'http://127.0.0.1:5003',
      changeOrigin: true,
    },
    '/api/jobs': {
      target: 'http://127.0.0.1:5003',
      changeOrigin: true,
    },
    '/api/notifications': {
      target: 'http://127.0.0.1:5003',
      changeOrigin: true,
    },
    '/api/settings': {
     target: 'http://127.0.0.1:5003',
     changeOrigin: true,
    },
    '/api/applications': {
      target: 'http://127.0.0.1:5003',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ''),
    },
  },
},


});
