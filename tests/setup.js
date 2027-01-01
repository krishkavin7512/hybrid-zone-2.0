import { existsSync, readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';

const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
const html = read('dist/index.html');
const vercel = JSON.parse(read('vercel.json'));
const header = (name) => vercel.headers.flatMap((h) => h.headers).find((h) => h.key === name)?.value;

// What has been merged so far. A check for unfinished work skips itself, and starts running once that work is in.
export const ready = {
  '#1 loading screen': !html.includes('is-loading'),
  '#2 contact links without JavaScript': [...html.matchAll(/<a\b[^>]*>/g)].every(([a]) => /\shref=/.test(a)),
  '#4 canonical URLs': Boolean(vercel.cleanUrls),
  '#5 robots and sitemap': existsSync('dist/robots.txt') && existsSync('dist/sitemap.xml'),
  '#6 structured data': html.includes('application/ld+json'),
  '#8 security policy': Boolean(header('Content-Security-Policy')),
  '#9 security headers': Boolean(header('X-Frame-Options')),
  '#10 map referrer': !html.includes('no-referrer-when-downgrade'),
  '#12 privacy page': existsSync('dist/privacy.html'),
  '#16 click counting': existsSync('src/lib/analytics.js'),
};
export const waitsFor = (work) => {
  if (!(work in ready)) throw new Error(`Unknown work: ${work}`);
  base.skip(!ready[work], `waits for ${work}`);
};

export const PAGES = ready['#12 privacy page'] ? ['/', '/privacy'] : ['/'];

// Every test runs offline: nothing reaches Google, WhatsApp or an analytics service.
// `problems` collects script errors and must stay empty.
export const test = base.extend({
  outside: async ({}, use) => use([]),
  problems: async ({}, use) => use([]),
  page: async ({ page, outside, problems }, use) => {
    await page.route(
      (url) => url.hostname !== '127.0.0.1',
      (route) => {
        outside.push(route.request());
        return route.fulfill({ contentType: 'text/html', body: 'blocked in tests' });
      }
    );
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && problems.push(m.text()));
    await use(page);
    expect(problems, 'errors in the browser console').toEqual([]);
  },
});

export { expect };

// Opens a page and waits for the opening animation to finish
export async function open(page, url = '/') {
  await page.goto(url);
  await expect(page.locator('.doors')).toBeHidden();
}

export async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.6) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
}
