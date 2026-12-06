import { describe, expect, it } from 'vitest';
import { assertProductionEnv } from './build-guard';

const VALID = '962791234567';

describe('assertProductionEnv', () => {
  it('lets local and preview builds through without a number', () => {
    expect(() => assertProductionEnv({})).not.toThrow();
    expect(() =>
      assertProductionEnv({ CF_PAGES: '1', CF_PAGES_BRANCH: 'redesign-jarrebha' }),
    ).not.toThrow();
  });

  it("stops Cloudflare's build of main without a valid number", () => {
    expect(() => assertProductionEnv({ CF_PAGES: '1', CF_PAGES_BRANCH: 'main' })).toThrow();
  });

  it('stops a release build from a computer without a valid number', () => {
    expect(() => assertProductionEnv({ RELEASE_BUILD: '1' })).toThrow();
    expect(() =>
      assertProductionEnv({ RELEASE_BUILD: '1', VITE_BUSINESS_WHATSAPP: '0791234567' }),
    ).toThrow();
  });

  it('lets a release through with a Jordanian mobile in international format', () => {
    expect(() =>
      assertProductionEnv({ RELEASE_BUILD: '1', VITE_BUSINESS_WHATSAPP: VALID }),
    ).not.toThrow();
  });
});
