import { defineConfig } from 'vite'

export default defineConfig({
  // Relative asset paths let the built game load from file:// inside Electron
  // while still working when the same build is served over HTTP.
  base: './',
  server: { port: 5178, strictPort: true },
  build: { outDir: 'dist/client', chunkSizeWarningLimit: 800 },
})
