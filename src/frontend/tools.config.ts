import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  base: './',
  envPrefix: 'CLINICFLOW_PUBLIC_API_ORIGIN',
  build: {
    outDir: '../../dist/tools',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    rolldownOptions: { input: fileURLToPath(new URL('./tools.html', import.meta.url)) }
  }
})
