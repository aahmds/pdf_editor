import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Base path is per-deploy:
//   - GitHub Pages build sets VITE_BASE_PATH=/pdf_editor/
//   - Custom domain (pdf.tutoriel.be) leaves it unset → serves at root
export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
  },
})
