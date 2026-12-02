import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // The service worker is only needed for real builds, not for unit tests.
    mode !== 'test' &&
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        // The manifest lives in public/manifest.webmanifest and is linked from index.html.
        manifest: false,
        includeAssets: ['icons/*.png', 'icons/*.svg', 'manifest.webmanifest'],
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        },
      }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
}))
