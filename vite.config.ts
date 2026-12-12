import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'

// Version de l'appli (package.json), injectée dans le code via __APP_VERSION__
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string }

// Base path is per-deploy:
//   - GitHub Pages build sets VITE_BASE_PATH=/pdf_editor/
//   - Custom domain (pdf.tutoriel.be) leaves it unset → serves at root
export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    // PWA only when deploying to a domain root (custom domain). On GitHub
    // Pages we live under /pdf_editor/, where scope/start_url would clash
    // with other projects on the same github.io subdomain.
    !process.env.VITE_BASE_PATH && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'pwa-source.svg'],
      manifest: {
        name: 'PDF Editor Pro',
        short_name: 'PDF Editor',
        description: 'Éditeur PDF privacy-first : annotation, signature, OCR, fusion, conversion — 100% dans votre navigateur.',
        theme_color: '#DC2626',
        background_color: '#FFFFFF',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        lang: 'fr',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache the SPA shell + assets. pdf.worker (1 MB) is included so
        // the editor stays fully functional offline once the app has been
        // visited at least once (only OCR needs the network for CDN models).
        globPatterns: ['**/*.{js,mjs,css,html,ico,png,svg,wasm,woff2}'],
        // The pdf.worker chunk exceeds the default 2 MB cache limit only
        // marginally on some builds — raise to keep precache happy.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // SPA fallback: any navigation request goes back to index.html.
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
    // Generates dist/stats.html — open it locally to inspect chunks.
    // Enabled only when ANALYZE=1 to keep normal builds clean.
    process.env.ANALYZE === '1' &&
      visualizer({
        filename: 'dist/stats.html',
        template: 'treemap',
        gzipSize: true,
        brotliSize: true,
        open: false,
      }),
  ],
  // Strip dev-only console.log/debug/info/warn from production bundles.
  // `pure` only takes effect once esbuild minifies (i.e. in `vite build`),
  // so dev runs keep them. console.error is preserved for ErrorBoundary
  // and intentional error reporting.
  esbuild: {
    pure: ['console.log', 'console.debug', 'console.info', 'console.warn'],
  },
  build: {
    rollupOptions: {
      output: {
        // Isolate heavy vendor libs into stable chunks so they stay in the
        // browser cache across deploys (the app chunk changes far more often
        // than pdf-lib / pdfjs-dist / react itself).
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-pdf-lib': ['pdf-lib'],
          'vendor-pdfjs': ['pdfjs-dist'],
        },
      },
    },
    // Slightly relax the warning — the pdfjs vendor chunk is ~400 KB by
    // nature; the meaningful budget is the app chunk + initial JS gzip total.
    chunkSizeWarningLimit: 800,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
  },
})
