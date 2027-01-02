import { CONTACT } from '../src/config.js';
import { expect, open, scrollThrough, test } from './setup.js';

const WHATSAPP = `https://wa.me/${CONTACT.whatsappNumber}`;
// Every link that leaves the site, in page order, and what a tap on it must count as.
// Links are found by where they go, not by the data attributes the counting relies on,
// so a button that loses its attribute or its destination fails here.
const EXPECTED = [
  [WHATSAPP, 'whatsapp', 'menu'],
  [CONTACT.phoneHref, 'call', 'find_us'],
  [CONTACT.directionsUrl, 'directions', 'find_us'],
  [WHATSAPP, 'whatsapp', 'find_us'],
  [WHATSAPP, 'whatsapp_builder', 'join'],
  [CONTACT.phoneHref, 'call', 'join'],
  [CONTACT.instagramUrl, 'instagram', 'footer'],
  [CONTACT.mapsUrl, 'google_maps', 'footer'],
  [WHATSAPP, 'whatsapp', 'floating'],
  [CONTACT.phoneHref, 'call', 'floating'],
];

test('each contact button counts once, and says nothing about the visitor', async ({ page, outside }) => {
  await open(page, '/?utm_source=sample&visitor=test');
  await page.evaluate(() => {
    window.events = [];
    window.addEventListener('gym:action', (e) => window.events.push(e.detail));
    // the links must not really open
    window.addEventListener('click', (e) => e.target.closest('a') && e.preventDefault());
  });
  await page.locator('input[value="train for HYROX"]').check({ force: true });

  const counted = await page.locator('a').evaluateAll((links) =>
    links
      .filter((a) => a.origin !== location.origin)
      .map((a) => {
        const before = window.events.length;
        (a.querySelector('svg, span') ?? a).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        const href = a.getAttribute('href') ?? 'no destination';
        // the WhatsApp draft is checked in site.spec.js
        return { to: href.startsWith('https://wa.me/') ? href.split('?')[0] : href, events: window.events.slice(before) };
      })
  );
  // an exact match, so an event can't carry anything besides the action and the place
  expect(counted).toEqual(EXPECTED.map(([to, action, place]) => ({ to, events: [{ action, place }] })));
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
