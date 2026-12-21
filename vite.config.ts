import path from "path"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    // three.js alone is ~500 kB minified (one library, loaded on its own).
    chunkSizeWarningLimit: 560,
    rollupOptions: {
      output: {
        // Big libraries in their own files: they change less often than the
        // site's code, so browsers keep them cached between deploys.
        manualChunks: {
          three: ['three'],
          motion: ['framer-motion'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
