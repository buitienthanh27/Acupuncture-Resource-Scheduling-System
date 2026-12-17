import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  // Production builds must never read the backend .env.
  envPrefix: 'CLINICFLOW_PUBLIC_API_ORIGIN',
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  // Keep images and fonts on the app origin under the desktop CSP.
  build: { outDir: '../../dist/frontend', emptyOutDir: true, assetsInlineLimit: 0 },
})
