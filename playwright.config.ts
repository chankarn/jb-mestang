import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;
const phone = { width: 390, height: 844 };

/** ทดสอบกับ production build เพราะ service worker มีเฉพาะที่นั่น */
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 2,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list']],
  outputDir: 'test-results',
  use: { baseURL: `http://localhost:${PORT}`, locale: 'th-TH', timezoneId: 'Asia/Bangkok', trace: 'retain-on-failure', actionTimeout: 10_000 },
  webServer: { command: `npm run preview -- --port ${PORT} --strictPort`, url: `http://localhost:${PORT}`, reuseExistingServer: !process.env.CI },
  // นาฬิกาจำลองทำให้อนิเมชันปิดหน้าต่างบน WebKit ใช้ราว 5 วินาที (นาฬิกาจริง 0.5 วินาที)
  expect: { timeout: 10_000 },
  projects: [
    { name: 'mac', use: { ...devices['Desktop Edge'], channel: 'msedge', viewport: { width: 1440, height: 900 } } },
    { name: 'iphone', use: { ...devices['iPhone 14'], viewport: phone } },
  ],
});
