import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'boomerang-canonical-preview',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const [pathname, query] = (req.url || '').split('?');
        if (pathname !== '/apps/boomerang') return next();
        res.writeHead(301, { Location: '/apps/boomerang/' + (query ? '?' + query : '') });
        res.end();
      });
    }
  }],
  build: {
    rollupOptions: {
      input: {
        portfolio: 'index.html',
        investments: 'investments/2.1/index.html',
        skyspace: "apps/overture/skyspace/index.html",
      }
    }
  },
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
