import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  build: {
    lib: {
      entry: path.resolve(__dirname, 'electron/main.tsx'),
      formats: ['es']
    },
    outDir: 'dist',
    rollupOptions: {
      external: ['electron']
    }
  }
})
