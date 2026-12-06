import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

/** Runs in Playwright's own Chromium (`npx playwright install chromium`), or in a browser already
 *  on the computer: PLAYWRIGHT_CHANNEL=chrome or msedge. */
const channel = process.env.PLAYWRIGHT_CHANNEL;

/**
 * End-to-end checks of the built site, served the way Cloudflare Pages serves it (redirects,
 * security headers, 404 page). Build first: `npm run build && npm run test:e2e`.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    ...(channel ? { channel } : {}),
  },
  webServer: {
    command: 'node scripts/serve-pages.ts',
    url: `http://localhost:${PORT}/ar`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    // Most visitors arrive from Instagram on a phone.
    {
      name: 'phone',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
});
