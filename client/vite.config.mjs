import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const publicUrl = process.env.PUBLIC_URL || '/';
const base = publicUrl.endsWith('/') ? publicUrl : `${publicUrl}/`;

export default defineConfig({
  base,
  plugins: [
    react({jsxRuntime: 'classic'}),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'service-worker.js',
      injectRegister: null,
      manifest: false,
      injectManifest: {globPatterns: ['**/*.{js,css,html,ico,png,svg}']}
    })
  ],
  build: {outDir: 'build'},
  server: {
    host: process.env.HOST || '0.0.0.0',
    port: Number(process.env.PORT) || 3000,
    proxy: {'/api': 'http://localhost:3001'}
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.js']
  }
});
