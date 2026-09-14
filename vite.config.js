import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/earthmc': {
        target: 'https://api.earthmc.net',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/earthmc/, '')
      }
    }
  }
})
