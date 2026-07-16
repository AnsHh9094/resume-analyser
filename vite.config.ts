import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Local dev only: proxy /api to `vercel dev --listen 3000` so the same
    // serverless functions used in production also serve local requests.
    // In production, Vercel routes /api/* to the functions in /api directly.
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});

