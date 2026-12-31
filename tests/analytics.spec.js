import { expect, open, scrollThrough, test } from './setup.js';

const BUTTONS = 'a[data-builder-send], a[data-wa], a[data-tel], a[data-tel-link], a[data-directions], a[data-maps], a[data-instagram]';

test('each contact button counts once, and says nothing about the visitor', async ({ page, outside }) => {
  await open(page, '/?utm_source=sample&visitor=test');
  await page.evaluate(() => {
    window.events = [];
    window.addEventListener('gym:action', (e) => window.events.push(e.detail));
    // the links must not really open
    window.addEventListener('click', (e) => e.target.closest('a') && e.preventDefault());
  });
  await page.locator('input[value="train for HYROX"]').check({ force: true });

  const total = await page.locator(BUTTONS).count();
  expect(total).toBeGreaterThan(8);
  const events = await page.locator(BUTTONS).evaluateAll((links) =>
    links.map((a) => {
      const before = window.events.length;
      (a.querySelector('svg, span') ?? a).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return window.events.slice(before);
    })
  );
  for (const e of events) expect(e).toHaveLength(1);

  const seen = events.flat();
  for (const e of seen) {
    expect(Object.keys(e)).toEqual(['action', 'place']);
    expect(['whatsapp_builder', 'whatsapp', 'call', 'directions', 'google_maps', 'instagram']).toContain(e.action);
    expect(['menu', 'find_us', 'join', 'floating', 'footer']).toContain(e.place);
  }
  expect(new Set(seen.map((e) => e.action)).size, 'every kind of button is counted').toBe(6);
  expect(seen.filter((e) => e.action === 'whatsapp_builder')).toEqual([{ action: 'whatsapp_builder', place: 'join' }]);
  expect(outside.filter((r) => r.url().includes('umami'))).toEqual([]);
});

test('other links and buttons are not counted, and nothing is sent while counting is off', async ({ page, outside }) => {
  await open(page);
  await page.evaluate(() => {
    window.events = [];
    window.addEventListener('gym:action', (e) => window.events.push(e.detail));
  });
  await page.locator('.footer .logo').click();
  await page.locator('.panel__btn').nth(2).evaluate((b) => b.click());
  await scrollThrough(page);
  expect(await page.evaluate(() => window.events)).toEqual([]);
  // the only outside request the page makes by itself is the map
  expect(outside.map((r) => new URL(r.url()).hostname).filter((h) => h !== 'www.google.com')).toEqual([]);
});
