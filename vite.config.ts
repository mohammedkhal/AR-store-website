import { reactRouter } from '@react-router/dev/vite';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import { assertProductionEnv } from './src/lib/build-guard';

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    assertProductionEnv({ ...process.env, ...loadEnv(mode, process.cwd(), 'VITE_') });
  }

  return {
    plugins: [reactRouter()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    define: {
      // Fixed "now" shared by the pre-render and the first client render, so
      // date-dependent output hydrates without a mismatch.
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
  };
});
