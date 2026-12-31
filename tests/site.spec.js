import AxeBuilder from '@axe-core/playwright';
import { CONTACT } from '../src/config.js';
import { expect, open, PAGES, scrollThrough, test, waitsFor } from './setup.js';

const top = (locator) => locator.evaluate((e) => Math.round(e.getBoundingClientRect().top));
// Accessibility problems that already have an issue. Delete a line together with the fix.
const KNOWN = [
  'link-name .dock', // the floating WhatsApp button has no name on wide screens (#15)
];
const atTop = (locator) => expect.poll(() => top(locator).then(Math.abs), { timeout: 8000 }).toBeLessThan(5);

test('the page loads and scrolls to the end without errors or sideways scrolling', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await scrollThrough(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('every contact link goes to the gym', async ({ page }) => {
  await open(page);
  const links = await page.locator('a').evaluateAll((as) => as.map((a) => ({ text: a.textContent.trim() || a.getAttribute('aria-label'), href: a.getAttribute('href') })));
  for (const { text, href } of links) {
    expect(href, `link "${text}" has no destination`).toBeTruthy();
    if (href.startsWith('#')) await expect(page.locator(href), `link "${text}" points at a missing section`).toHaveCount(1);
  }
  const hrefs = links.map((l) => l.href);
  const count = (start) => hrefs.filter((h) => h.startsWith(start)).length;
  expect(count(`https://wa.me/${CONTACT.whatsappNumber}?text=`), 'WhatsApp links').toBeGreaterThan(2);
  expect(count(CONTACT.phoneHref), 'phone links').toBeGreaterThan(1);
  for (const url of [CONTACT.directionsUrl, CONTACT.mapsUrl, CONTACT.instagramUrl]) expect(hrefs).toContain(url);
  expect(hrefs.filter((h) => /^tel:/.test(h) && h !== CONTACT.phoneHref), 'wrong phone numbers').toEqual([]);
});

test('the message builder writes the draft without sending it', async ({ page, outside }) => {
  await open(page);
  await page.locator('input[value="train for HYROX"]').check({ force: true });
  await page.locator('input[value="in the evening"]').check({ force: true });
  const draft = 'Hi Hybrid Zone 2.0! I want to train for HYROX. I can come in the evening. How do I join?';
  await expect(page.locator('[data-bubble]')).toHaveText(draft);
  expect(new URL(await page.locator('[data-builder-send]').getAttribute('href')).searchParams.get('text')).toBe(draft);
  expect(outside.filter((r) => r.url().includes('wa.me'))).toEqual([]);
});

test('the menu goes to a section', async ({ page, isMobile }) => {
  await open(page);
  if (isMobile) {
    const button = page.getByRole('button', { name: 'Menu' });
    await button.tap();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await page.locator('#menu a[href="#programs"]').tap();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  } else {
    await page.locator('.nav a[href="#programs"]').click();
  }
  await atTop(page.locator('#programs'));
});

test('Escape closes the phone menu', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await open(page);
  await page.getByRole('button', { name: 'Menu' }).tap();
  await expect(page.locator('body')).toHaveClass(/menu-open/);
  await page.keyboard.press('Escape');
  await expect(page.locator('body')).not.toHaveClass(/menu-open/);
});

test('all seven programmes are there, in order, and open one at a time', async ({ page }) => {
  await open(page);
  const buttons = page.locator('.panel__btn');
  await expect(buttons).toHaveText(['HYROX', 'Strength', 'CrossFit', 'Calisthenics', 'Cardio', 'Sports and rehab', 'Boxing and bootcamp']);
  for (let i = 0; i < 7; i++) {
    await buttons.nth(i).evaluate((b) => b.click());
    await expect(page.locator('.panel__btn[aria-expanded="true"]')).toHaveCount(1);
    await expect(buttons.nth(i)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.panel__body').nth(i)).toContainText(/\w{4,}/);
  }
});

test('the floating buttons stay off the front page and the contact section', async ({ page }) => {
  await open(page);
  const dock = page.locator('[data-dock]');
  const goTo = (s) => page.locator(s).evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight / 2 + Math.min(e.offsetHeight, innerHeight) / 2));
  await expect(dock).not.toHaveClass(/is-on/);
  await goTo('.reviews');
  await expect(dock).toHaveClass(/is-on/);
  await goTo('.visit__ctas');
  await expect(dock).not.toHaveClass(/is-on/);
});

test('with reduced motion the page is never covered and stays readable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await scrollThrough(page);
  const hidden = await page.locator('h2, .panel__body, .floor__text, .faq__list summary').evaluateAll((els) => els.filter((e) => Number(getComputedStyle(e).opacity) < 1 && e.closest('.panel') === null).map((e) => e.textContent.trim()));
  expect(hidden, 'text left invisible').toEqual([]);
});

test('the page stays readable when the script cannot load', async ({ page }) => {
  waitsFor('#1 loading screen');
  await page.route('**/assets/*.js', (r) => r.abort());
  await page.goto('/');
  await expect(page.locator('.doors')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(page.locator('.faq__list summary').first()).toBeVisible();
});

test('contact links work without JavaScript', async ({ browser, baseURL }) => {
  waitsFor('#2 contact links without JavaScript');
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto('/');
  const hrefs = await page.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs.filter((h) => !h)).toEqual([]);
  expect(hrefs).toContain(CONTACT.phoneHref);
  await page.close();
});

test('the map only learns which site it is on, not the full address', async ({ page, outside }) => {
  waitsFor('#10 map referrer');
  await open(page, '/?utm_source=sample&visitor=test');
  await page.locator('.visit__map').scrollIntoViewIfNeeded();
  await expect.poll(() => outside.filter((r) => r.url().includes('/maps')).length).toBeGreaterThan(0);
  const { referer = '' } = await outside.find((r) => r.url().includes('/maps')).allHeaders();
  expect(referer).not.toContain('?');
  expect(['', new URL(page.url()).origin + '/']).toContain(referer);
});

test('nothing on the page breaks the security policy', async ({ page }) => {
  waitsFor('#8 security policy');
  waitsFor('#1 loading screen');
  await page.addInitScript(() => {
    window.blocked = [];
    document.addEventListener('securitypolicyviolation', (e) => window.blocked.push(`${e.effectiveDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}`));
  });
  for (const url of PAGES) {
    await page.goto(url);
    await scrollThrough(page);
    expect(await page.evaluate(() => window.blocked), `blocked on ${url}`).toEqual([]);
  }
});

for (const url of PAGES) {
  test(`accessibility scan of ${url}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, url);
    await scrollThrough(page);
    const { violations } = await new AxeBuilder({ page }).exclude('[data-map]').analyze();
    const found = violations
      .filter((v) => ['serious', 'critical'].includes(v.impact))
      .flatMap((v) => v.nodes.map((n) => `${v.id} ${n.target} (${v.help})`))
      .filter((line) => !KNOWN.some((known) => line.startsWith(known)));
    expect(found).toEqual([]);
  });
}
