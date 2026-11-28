import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Link previews (og:image) need absolute URLs. At build time this fills in __SITE_URL__ from
 * SITE_URL, or from Vercel's production domain when deployed there. Left empty, the paths
 * stay relative, which still works for the page itself.
 */
function siteUrl(): Plugin {
  const raw =
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
  const base = raw.replace(/\/+$/, '');
  return {
    name: 'site-url',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', base),
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), siteUrl()],
});
