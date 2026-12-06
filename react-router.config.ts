import type { Config } from '@react-router/dev/config';
import { prerenderPaths } from './src/app/prerender-paths';

export default {
  appDirectory: 'src/app',
  // Static hosting on Cloudflare Pages: no server. Every known page is
  // pre-rendered to HTML (own title, meta and Open Graph tags), then hydrates
  // into the full React app.
  ssr: false,
  prerender: prerenderPaths,
} satisfies Config;
