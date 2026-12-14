import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // 저장소 이름과 상관없이 하위 경로(GitHub Pages)에서 동작하도록 상대 경로를 사용한다.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: '오늘의 사자성어 · 속담',
        short_name: '사자성어속담',
        description: '초등학교 4학년, 중학교 1학년을 위한 오늘의 사자성어 · 속담 학습 앱',
        theme_color: '#4f46e5',
        background_color: '#f5f6fb',
        display: 'standalone',
        start_url: '.',
        icons: [
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json}'],
        // 한자 학습 데이터가 포함된 번들도 오프라인에서 쓸 수 있도록 캐시 한도를 늘린다.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
})
