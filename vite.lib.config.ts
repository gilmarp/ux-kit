import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Build of the package: only the kit, without the example app.
export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: {
    outDir: 'lib',
    emptyOutDir: true,
    sourcemap: true,
    cssCodeSplit: false,
    lib: { entry: 'src/kit/index.ts', formats: ['es'], fileName: 'index' },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react', /^konva/, /^three/],
      // The components use hooks, so in Next they need to run in the browser.
      output: { banner: "'use client';", assetFileNames: (a) => (a.name?.endsWith('.css') ? 'style.css' : '[name][extname]') },
    },
  },
})
