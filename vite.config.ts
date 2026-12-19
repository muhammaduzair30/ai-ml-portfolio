import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  envPrefix: 'PUBLIC_',
  plugins: [react(), {
    name: 'portfolio-chat',
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, '')
      process.env.GROQ_API_KEY ||= env.GROQ_API_KEY || env.VITE_GROQ_API_KEY || ''
      for (const route of ['/api/chat','/api/send-email']) server.middlewares.use(route, async (req, res) => {
        if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) {
          res.writeHead(405).end()
          return
        }
        try {
          let body = ''
          req.setEncoding('utf8')
          for await (const chunk of req) {
            body += chunk
            if (body.length > 32000) {
              res.writeHead(413).end()
              return
            }
          }
          const handler = await server.ssrLoadModule(route+'.ts')
          const response: Response = await handler.default(new Request('http://localhost'+route, {
            method: 'POST', body, headers: {'Content-Type':'application/json'}
          }))
          res.writeHead(response.status, Object.fromEntries(response.headers))
          const reader = response.body?.getReader()
          while (reader) {
            const {done, value} = await reader.read()
            if (done) break
            res.write(value)
          }
          res.end()
        } catch {
          if (!res.headersSent) res.writeHead(502)
          res.end()
        }
      })
    }
  }],
})
