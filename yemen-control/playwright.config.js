import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export default defineConfig({
  testDir: './tests/browser',
  timeout: 60000,
  workers: 1,
  reporter: 'list',
  use: {
    headless: true,
    viewport: { width: 1440, height: 1000 },
    screenshot: 'only-on-failure',
    launchOptions: {
      ...(process.platform === 'win32' && existsSync(chrome) ? { executablePath: chrome } : {}),
      args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
  },
  webServer: [
    { command: 'node scripts/serve.mjs', url: 'http://127.0.0.1:4173/', reuseExistingServer: !process.env.CI, timeout: 15000 },
    { command: 'node scripts/serve.mjs', url: 'http://127.0.0.1:4174/crisis-maps/yemen-control/', env: { PORT: '4174', PREVIEW_BASE: '/crisis-maps/yemen-control/' }, reuseExistingServer: !process.env.CI, timeout: 15000 },
  ],
  projects: [
    { name: 'root', use: { baseURL: 'http://127.0.0.1:4173/' } },
    { name: 'repository-subpath', use: { baseURL: 'http://127.0.0.1:4174/crisis-maps/yemen-control/' } },
  ],
});
