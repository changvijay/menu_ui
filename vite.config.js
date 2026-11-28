import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // React + router change rarely: a separate chunk stays cached across app deploys.
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://menu-card-api-yvzycdnaqq-el.a.run.app',
        changeOrigin: true,
        secure: false,
        ws: true,
      },
      '/auth/login': {
        target: 'https://menu-card-api-yvzycdnaqq-el.a.run.app',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
