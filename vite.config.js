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

const escapeXml = (s) =>
  String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

const seoFilesPlugin = {
  name: 'seo-files',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const pages = Object.values(bundle)
      .filter((item) => item.type === 'asset' && item.fileName.endsWith('.html'))
      .filter((item) => !/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(String(item.source)))
      .map((item) => canonicalPath(item.fileName))
      .sort();

    const uniquePages = [...new Set(pages)];
    const urls = uniquePages
      .map((p) => `  <url>\n    <loc>${escapeXml(`${origin}${p}`)}</loc>\n  </url>`)
      .join('\n');

    this.emitFile({
      type: 'asset',
      fileName: 'robots.txt',
      source: `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
    });

    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    });
  },
};

export default defineConfig({
  plugins: [canonicalPlugin, seoFilesPlugin],
});
