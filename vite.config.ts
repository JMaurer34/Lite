import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // own asset folder so /lite can be served under wakepe.com without colliding with the site's /assets
    assetsDir: 'lite-assets',
    rollupOptions: {
      // two pages: the site at / and the Wake Lite campaign page at /lite
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        lite: fileURLToPath(new URL('./lite/index.html', import.meta.url)),
        liteNext: fileURLToPath(new URL('./lite/next/index.html', import.meta.url)),
      },
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
