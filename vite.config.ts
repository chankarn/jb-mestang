import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // 'prompt' ไม่ใช่ 'autoUpdate': ห้ามโหลดหน้าใหม่เองขณะกรอกฟอร์ม (US-18 AC3)
      registerType: 'prompt',
      injectRegister: null,
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg}'], navigateFallback: '/index.html' },
      manifest: {
        name: 'มีตังค์: จดรายรับรายจ่าย',
        short_name: 'มีตังค์',
        description: 'จดรายรับ รายจ่าย รายได้เสริม และเป้าออม เก็บข้อมูลในเครื่อง',
        lang: 'th',
        start_url: '/',
        display: 'standalone',
        background_color: '#F5F5F7',
        theme_color: '#4F46E5',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: {
    alias: [
      // jb-components เขียนไว้สำหรับ Next.js: ดู docs/pipeline/KIT_NOTES.md
      { find: 'next/link', replacement: at('./src/shims/next-link.tsx') },
      { find: 'next/navigation', replacement: at('./src/shims/next-navigation.ts') },
      { find: /^@\//, replacement: at('./src') + '/' },
    ],
  },
  test: { include: ['tests/{domain,data}/**/*.test.ts'], setupFiles: ['tests/setup.ts'] },
});
