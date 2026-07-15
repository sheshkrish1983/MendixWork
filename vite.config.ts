import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/mendix-deploy': {
        target: 'https://deploy.mendix.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/mendix-deploy/, '')
      },
      '/mendix-platform': {
        target: 'https://platform.mendix.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/mendix-platform/, '')
      },
      '/mendix-repo': {
        target: 'https://repository.api.mendix.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/mendix-repo/, '')
      },
      '/mendix-cloud': {
        target: 'https://cloud.home.mendix.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/mendix-cloud/, '')
      }
    }
  }
})
