import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  base: mode === 'preview' ? './' : '/',
  build: { outDir: mode === 'preview' ? 'dist-preview' : 'dist', assetsInlineLimit: 0 },
  plugins: [react(), mode === 'preview' && { name: 'preview-page', transformIndexHtml: (h: string) => h.replace('</title>', '</title>\n<meta name="claude:search" content="Tara, Nihongo! is a Japanese study app for Minna no Nihongo Lesson 1. The learner sorts and memorizes 40 words, takes a quiz, studies six grammar points, reads a passage, answers listening questions and earns a station stamp. A kanji notebook checks each stroke. Illustrated like a train journey across Japan with a tarsier conductor.">') }, VitePWA({
    disable: mode === 'preview', registerType: 'prompt',
    workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3}'], maximumFileSizeToCacheInBytes: 4_000_000, navigateFallback: '/index.html', cleanupOutdatedCaches: true },
    manifest: { id: '/', name: 'Tara, Nihongo!', short_name: 'Tara', description: 'Private Japanese study app', start_url: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#23407a',
      icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }
  })],
  test: { include: ['tests/**/*.test.ts'] }
}))
