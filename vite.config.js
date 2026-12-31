import { defineConfig } from 'vite';
import { CONTACT, SITE_URL } from './src/config.js';

const origin = SITE_URL.replace(/\/+$/, '');

function canonicalPath(path = '/') {
  const raw = path.split(/[?#]/)[0] || '/';
  const clean = raw.startsWith('/') ? raw : `/${raw}`;
  if (clean === '/' || clean === '/index.html') return '/';
  if (clean.endsWith('/index.html')) return clean.slice(0, -'/index.html'.length) || '/';
  if (clean.endsWith('.html')) return clean.slice(0, -'.html'.length) || '/';
  return clean;
}

const canonicalPlugin = {
  name: 'canonical-url',
  transformIndexHtml(html, ctx) {
    if (/rel=["']canonical["']/i.test(html)) return html;
    return [
      {
        tag: 'link',
        attrs: {
          rel: 'canonical',
          href: `${origin}${canonicalPath(ctx.path)}`,
        },
        injectTo: 'head',
      },
    ];
  },
};

// Fills {{phoneDisplay}} and the like in the HTML from CONTACT in src/config.js, so they show without JavaScript
const contactPlugin = {
  name: 'contact-details',
  transformIndexHtml: (html) =>
    html.replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (typeof CONTACT[key] !== 'string') throw new Error(`No "${key}" in CONTACT (src/config.js)`);
      return CONTACT[key];
    }),
};

export default defineConfig({
  plugins: [canonicalPlugin, contactPlugin],
  // every public page is listed here
  build: { rollupOptions: { input: ['index.html', 'privacy.html'] } },
});
