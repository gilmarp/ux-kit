import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Build do pacote: só o kit, sem o app de exemplo.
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
      // Os componentes usam hooks, então no Next eles precisam rodar no navegador.
      output: { banner: "'use client';", assetFileNames: (a) => (a.name?.endsWith('.css') ? 'style.css' : '[name][extname]') },
    },
  },
})
