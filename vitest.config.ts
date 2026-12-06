import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

// Kept apart from vite.config.ts: unit tests don't need the React Router plugin.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  define: {
    __BUILD_TIME__: JSON.stringify('2026-12-06T09:00:00.000Z'),
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
