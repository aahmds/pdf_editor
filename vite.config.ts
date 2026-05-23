import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'

// Base path is per-deploy:
//   - GitHub Pages build sets VITE_BASE_PATH=/pdf_editor/
//   - Custom domain (pdf.tutoriel.be) leaves it unset → serves at root
export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  plugins: [
    react(),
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
