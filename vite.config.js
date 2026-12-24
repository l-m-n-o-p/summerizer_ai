import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { handleApiRequest } from './server/http.js'

function localApi(mode) {
  return {
    name: 'local-api',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '')
      if (!process.env.RAPID_API_ARTICLE_KEY && env.RAPID_API_ARTICLE_KEY) {
        process.env.RAPID_API_ARTICLE_KEY = env.RAPID_API_ARTICLE_KEY
      }
      server.middlewares.use((request, response, next) => {
        handleApiRequest(request, response).then((handled) => {
          if (!handled) next()
        }).catch(next)
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localApi(mode)],
}))
