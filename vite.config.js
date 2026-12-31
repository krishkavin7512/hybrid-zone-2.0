import { defineConfig } from 'vite';
import { SITE_URL } from './src/config.js';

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

export default defineConfig({
  plugins: [canonicalPlugin],
});
