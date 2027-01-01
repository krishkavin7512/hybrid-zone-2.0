// Checks on the built files and the server's answers. They don't depend on the screen size, so they run once.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, PAGES, test, waitsFor } from './setup.js';

test.beforeEach(({ isMobile }) => test.skip(isMobile, 'same result at every screen size'));

// Compressed sizes in kB (1 kB = 1000 bytes), about 10% above the build when this was written.
// Lower them when the site gets lighter. Raise one only on purpose, and say why in the pull request.
const BUDGET = { js: 65, css: 9.3, fonts: 38 };

test('the first download stays within its size budget', () => {
  const size = (match, zip) =>
    readdirSync('dist/assets')
      .filter((f) => match.test(f))
      .reduce((sum, f) => sum + (zip ? gzipSync(readFileSync(`dist/assets/${f}`), { level: 9 }) : readFileSync(`dist/assets/${f}`)).length, 0) / 1000;
  const now = { js: size(/\.js$/, true), css: size(/\.css$/, true), fonts: size(/\.woff2$/, false) };
  for (const [kind, limit] of Object.entries(BUDGET)) {
    expect(now[kind], `${kind} is ${now[kind].toFixed(1)} kB and the limit is ${limit} kB. Run "npm run build" to see which file grew.`).toBeLessThanOrEqual(limit);
  }
});

test('public pages answer 200 and made-up ones answer 404', async ({ request }) => {
  for (const url of PAGES) expect((await request.get(url)).status(), url).toBe(200);
  for (const url of ['/nope', '/images/nope.webp']) expect((await request.get(url)).status(), url).toBe(404);
});

test('every picture the page asks for exists', async ({ request }) => {
  const html = await (await request.get('/')).text();
  const files = new Set([...html.matchAll(/\/images\/[\w.-]+/g)].map(([f]) => f));
  expect(files.size).toBeGreaterThan(20);
  const missing = [];
  for (const f of files) if ((await request.get(f)).status() !== 200) missing.push(f);
  expect(missing).toEqual([]);
});

test('each page names one canonical address and old addresses redirect to it', async ({ request }) => {
  waitsFor('#4 canonical URLs');
  for (const url of PAGES) {
    const html = await (await request.get(url)).text();
    const found = [...html.matchAll(/<link[^>]+rel="canonical"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
    expect(found, url).toHaveLength(1);
    expect(new URL(found[0]).pathname).toBe(url);
    expect(new URL(found[0]).protocol).toBe('https:');
    const old = await request.get(url === '/' ? '/index.html' : `${url}.html`, { maxRedirects: 0 });
    expect(old.status()).toBe(308);
    expect(old.headers().location).toBe(url);
  }
});

test('robots.txt and the sitemap list only public pages', async ({ request }) => {
  waitsFor('#5 robots and sitemap');
  waitsFor('#4 canonical URLs');
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toMatch(/^Sitemap: https:\/\/\S+\/sitemap\.xml$/m);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const listed = [...sitemap.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(listed.sort()).toEqual([...PAGES].sort());
});

test('the structured data describes one gym', async ({ request }) => {
  waitsFor('#6 structured data');
  const html = await (await request.get('/')).text();
  const blocks = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  expect(blocks).toHaveLength(1);
  expect(blocks[0]['@type']).toBe('ExerciseGym');
  expect(blocks[0].telephone.replace(/\D/g, '')).toBe('918870380109');
});

test('the security headers are on every page and pictures stay cached', async ({ request }) => {
  waitsFor('#9 security headers');
  for (const url of [...PAGES, '/nope']) {
    const h = (await request.get(url)).headers();
    expect(h['x-content-type-options'], url).toBe('nosniff');
    expect(h['x-frame-options'], url).toBe('DENY');
    for (const f of ['camera', 'microphone', 'geolocation']) expect(h['permissions-policy'], url).toContain(`${f}=()`);
  }
  expect((await request.get('/images/roof-turf-540.webp')).headers()['cache-control']).toContain('max-age=604800');
});
