import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      // The browser only talks to Vite, which passes /api requests on to
      // Express. To the browser it is all one site, so the cookie just works.
      proxy: { '/api': env.API_PROXY_TARGET || 'http://localhost:4000' },
    },
  }
})
