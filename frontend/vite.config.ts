import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

// In sviluppo le chiamate /api vanno a nginx dentro la rete Docker: niente CORS.
const apiTarget = process.env.VITE_API_PROXY ?? 'http://nginx:80'
// Il WebSocket del tempo reale (/ws) va direttamente al servizio Reverb.
const realtimeTarget = process.env.VITE_REALTIME_PROXY ?? 'http://reverb:8080'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: false,
      devOptions: { enabled: false },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Alfabeti che l'app non usa: se un testo li contiene il browser scarica il font al momento.
        globIgnores: ['**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2'],
      },
      manifest: {
        name: 'Orbital',
        short_name: 'Orbital',
        description: 'Pull request, Dependabot, GitHub Actions e task di tutti i tuoi progetti.',
        lang: 'it',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#F5F6F8',
        theme_color: '#2346D6',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
      '/ws': { target: realtimeTarget, ws: true },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Librerie dell'avvio in un pacchetto separato: cache più lunga tra un rilascio e l'altro.
        // Quelle usate da una sola schermata si scaricano con lei.
        codeSplitting: { groups: [{ name: 'vendor', test: /node_modules/, tags: ['$initial'] }] },
      },
    },
  },
})
