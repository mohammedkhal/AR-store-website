/**
 * Builds the site and publishes it to Cloudflare Pages from this computer, with wrangler:
 *
 *   npm run deploy               the live site
 *   npm run deploy -- preview    a preview address, to check everything before going live
 *
 * The live build stops without a valid VITE_BUSINESS_WHATSAPP (in .env), so reservations can
 * never go to an empty or wrong number. A preview shows "number not set" instead.
 */
import { spawnSync } from 'node:child_process';

const PROJECT = 'ar-store-website';
const preview = process.argv[2] === 'preview';

function run(command: string, env: NodeJS.ProcessEnv = process.env) {
  const result = spawnSync(command, { stdio: 'inherit', shell: true, env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('npm run build', { ...process.env, RELEASE_BUILD: preview ? '' : '1' });
run(
  `npx wrangler pages deploy build/client --project-name=${PROJECT} --branch=${preview ? 'preview' : 'main'}`,
);
