import { defineConfig, loadEnv, type Plugin } from 'vite'
import { handleGenerate } from './server/generate.ts'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

/** Serves POST /api/generate during `npm run dev`, mirroring the Vercel function in api/generate.ts. */
function devApiPlugin(): Plugin {
  return {
    name: 'makeen-dev-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '')
      server.middlewares.use('/api/generate', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end()
          return
        }
        let raw = ''
        req.on('data', (chunk) => (raw += chunk))
        req.on('end', async () => {
          let body: unknown
          try {
            body = JSON.parse(raw || '{}')
          } catch {
            body = undefined
          }
          const { status, body: payload } = await handleGenerate(body, env, 'dev')
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(payload))
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    devApiPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === 'document' || request.destination === 'script' || request.destination === 'style',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'assets-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 Days
              },
            },
          },
        ],
      },
      manifest: {
        name: 'مَكِين - رفيقك الدراسي الذكي',
        short_name: 'مَكِين',
        lang: 'ar',
        dir: 'rtl',
        description: 'رفيقك الدراسي المدعوم بالذكاء الاصطناعي والتكرار المتباعد',
        theme_color: '#0040a1',
        background_color: '#fcf9f8',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ]
      }
    })
  ],
})
