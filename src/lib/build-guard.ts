// Imported by vite.config.ts (Node), so it must not use the `@/` alias.

const JORDAN_WHATSAPP = /^9627[789]\d{7}$/;

type Env = Record<string, string | undefined>;

/** A build for the live site: Cloudflare's own build of main, or `npm run deploy` from a computer. */
const isRelease = (env: Env) =>
  (env.CF_PAGES === '1' && env.CF_PAGES_BRANCH === 'main') || env.RELEASE_BUILD === '1';

/**
 * Stops a build for the live site that would ship without a valid reservation
 * WhatsApp number: buyers' reservations would go nowhere, or to a stranger. Local
 * and preview builds still work and show a "number not set" state.
 */
export function assertProductionEnv(env: Env): void {
  if (!isRelease(env)) return;

  const number = env.VITE_BUSINESS_WHATSAPP ?? '';
  if (!JORDAN_WHATSAPP.test(number)) {
    throw new Error(
      'VITE_BUSINESS_WHATSAPP must be set to a Jordanian mobile in international format ' +
        '(e.g. 962791234567) before deploying to production.',
    );
  }
}
