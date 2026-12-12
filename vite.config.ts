import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/calisthenics-slop/',
  plugins: [react()],
  build: {
    // Build straight into the root-level folder that GitHub Pages serves at
    // stuffbyalex.net/calisthenics-slop/. Committed alongside this source.
    outDir: '../../calisthenics-slop',
    emptyOutDir: true,
  },
})
