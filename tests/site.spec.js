import AxeBuilder from '@axe-core/playwright';
import { CONTACT } from '../src/config.js';
import { expect, open, PAGES, scrollThrough, test, waitsFor } from './setup.js';

const top = (locator) => locator.evaluate((e) => Math.round(e.getBoundingClientRect().top));
const atTop = (locator) => expect.poll(() => top(locator).then(Math.abs), { timeout: 8000 }).toBeLessThan(5);

// Observe from the first frame. Waiting only for hidden doors also passes if they never opened.
async function watchDoors(page) {
  await page.addInitScript(() => {
    window.entrance = { visible: false, separated: false };
    document.addEventListener('animationstart', (event) => {
      if (!event.target.matches('.doors')) return;
      const doors = event.target;
      const sample = () => {
        if (getComputedStyle(doors).visibility !== 'visible' || !doors.offsetWidth) return;
        const left = doors.firstElementChild.getBoundingClientRect();
        const right = doors.lastElementChild.getBoundingClientRect();
        if (left.right > 0 && right.left < innerWidth) {
          window.entrance.visible = true;
          if (left.right < innerWidth * 0.4 && right.left > innerWidth * 0.6) {
            window.entrance.separated = true;
            return;
          }
        }
        requestAnimationFrame(sample);
      };
      sample();
    });
  });
}

test('both doors appear, slide apart and clear the heading', async ({ page }) => {
  await watchDoors(page);
  await open(page);
  expect(await page.evaluate(() => window.entrance)).toEqual({ visible: true, separated: true });
  await expect(page.locator('.wall__name')).toBeInViewport();
});

test('the page loads and scrolls to the end without errors or sideways scrolling', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await scrollThrough(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('the logo wall builds once and phones skip desktop scrolling code', async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    window.tilesCreated = 0;
    new MutationObserver((records) => {
      for (const record of records) {
        if (record.target.classList?.contains('wall__tiles')) window.tilesCreated += record.addedNodes.length;
      }
    }).observe(document, { childList: true, subtree: true });
  });
  await open(page);
  await expect(page.locator('.tile.is-turned').first()).toBeAttached({ timeout: 8000 });
  expect(await page.evaluate(() => window.tilesCreated)).toBe(await page.locator('.tile').count());
  const smoothScroll = await page.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.includes('/assets/lenis-')));
  expect(smoothScroll).toBe(!isMobile);
});

test('data saving keeps the logos and skips wall photos and smooth scrolling', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  const optional = [];
  page.on('request', (r) => {
    if (/\/(images\/wall-|assets\/lenis-)/.test(r.url())) optional.push(r.url());
  });
  await open(page);
  await expect(page.locator('.tile').first()).toBeVisible();
  await expect(page.locator('#programs')).toHaveClass(/is-sequenced/);
  await scrollThrough(page);
  expect(optional).toEqual([]);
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

test('scroll reveals one programme at a time, holds the last and reverses', async ({ page }) => {
  await open(page, '/#programs');
  const section = page.locator('#programs');
  const stage = section.locator('.programs__stage');
  const names = ['HYROX', 'Strength', 'CrossFit', 'Calisthenics', 'Cardio', 'Sports and rehab', 'Boxing and bootcamp'];
  await expect(section.locator('.panel__name')).toHaveText(names);
  await atTop(section);

  const scrollToStep = (step) => section.evaluate((el, [position, count]) => {
    const distance = el.offsetHeight - el.querySelector('.programs__stage').offsetHeight;
    window.scrollTo(0, scrollY + el.getBoundingClientRect().top + distance * position / count);
  }, [step, names.length]);

  const kids = page.locator('#kids');
  for (const i of [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0]) {
    await scrollToStep(i + 0.5);
    await expect(section.locator('.is-active .panel__name')).toHaveText(names[i]);
    await expect(section.locator('.is-active .panel__body')).toBeInViewport({ ratio: 1 });
    await expect(section.locator('.is-active img')).toBeInViewport();
    await expect(kids).not.toBeInViewport();
    await atTop(stage);
    if (i === 6) {
      await scrollToStep(6.95);
      await atTop(stage);
      await expect(kids).not.toBeInViewport();
      await expect(section.locator('.is-active .panel__body')).toHaveCSS('opacity', '1');
      await scrollToStep(7.6);
      await expect(kids).toBeInViewport();
      await expect(section.locator('.is-active .panel__name')).toHaveText(names[6]);
    }
  }
});

test('rotating the phone or resizing the window keeps the selected programme', async ({ page, isMobile }) => {
  await open(page, '/#programs');
  const selected = page.locator('.panel__btn').nth(5);
  await selected.click();
  await expect(selected).toHaveAttribute('aria-expanded', 'true');
  await page.setViewportSize(isMobile ? { width: 844, height: 390 } : { width: 1180, height: 672 });
  await atTop(page.locator('.programs__stage'));
  await expect(page.locator('.is-active .panel__name')).toHaveText('Sports and rehab');
  await expect(page.locator('.is-active .panel__body')).toBeInViewport({ ratio: 1 });
});

test('programme controls and direct Kids links work independently of scrolling', async ({ page, isMobile }) => {
  await open(page, '/#programs');
  const buttons = page.locator('.panel__btn');
  if (isMobile) await buttons.last().tap();
  else await buttons.last().click();
  await expect(buttons.last()).toHaveAttribute('aria-expanded', 'true');
  await buttons.nth(1).press('Enter');
  await expect(buttons.nth(1)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.panel__btn[aria-expanded="true"]')).toHaveCount(1);
  await page.goto('/#kids');
  await atTop(page.locator('#kids'));
  await page.reload();
  await atTop(page.locator('#kids'));
});

async function expectStaticPrograms(page) {
  await expect(page.locator('.panel__btn:visible')).toHaveCount(0);
  const descriptions = page.locator('.panel__body p');
  await expect(descriptions).toHaveCount(7);
  for (const text of await descriptions.all()) {
    await expect(text).toBeVisible();
    await expect(text).toHaveText(/\w{4,}/);
  }
}

for (const [width, height] of [[320, 568], [390, 844]]) {
  test(`the last programme and menu fit at ${width}px with normal and enlarged text`, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone layout');
    await page.setViewportSize({ width, height });
    // Change Chrome's default font size so rem-based media queries also respond.
    const session = await page.context().newCDPSession(page);
    for (const standard of [16, 24, 32]) {
      await session.send('Page.setFontSizes', { fontSizes: { standard } });
      await open(page);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('html')).toHaveCSS('font-size', `${standard}px`);
      expect(await page.evaluate(() => window.innerWidth)).toBe(width);
      await page.locator('[data-menu-toggle]').tap();
      await page.locator('#menu a[href="#programs"]').tap();
      const last = page.locator('.panel').last();
      if (standard === 16) {
        await last.locator('button').tap();
        await expect(last).toHaveClass(/is-active/);
      } else {
        await expectStaticPrograms(page);
        await last.locator('h3').evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await expect(page.locator('.dock')).toBeHidden();
      }
      const title = last.locator('h3');
      await expect(title).toHaveText('Boxing and bootcamp');
      await expect(title).toBeInViewport({ ratio: 1 });
      expect(await title.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });
}

test('the floating WhatsApp link has a name and visible keyboard focus', async ({ page }) => {
  await open(page, '/#programs');
  const link = page.locator('.dock').getByRole('link', { name: 'Join on WhatsApp', exact: true });
  await expect(link).toBeInViewport();
  await page.keyboard.press('Tab');
  await link.focus();
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS('outline-style', 'solid');
  await expect(link).not.toHaveCSS('outline-width', '0px');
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
  await watchDoors(page);
  const effects = [];
  page.on('request', (r) => {
    if (/\/(images\/wall-|assets\/(lenis|motion)-)/.test(r.url())) effects.push(r.url());
  });
  await open(page);
  await expectStaticPrograms(page);
  await scrollThrough(page);
  const hidden = await page.locator('h2, .panel__body, .floor__text, .faq__list summary').evaluateAll((els) => els.filter((e) => Number(getComputedStyle(e).opacity) < 1).map((e) => e.textContent.trim()));
  expect(hidden, 'text left invisible').toEqual([]);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(page.locator('.doors')).toBeHidden();
  expect(await page.evaluate(() => window.entrance.visible)).toBe(false);
  expect(effects).toEqual([]);
});

test('the page stays readable when the script cannot load', async ({ page }) => {
  waitsFor('#1 loading screen');
  await page.route('**/assets/*.js', (r) => r.abort());
  await page.goto('/');
  await expect(page.locator('.doors')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(page.locator('.faq__list summary').first()).toBeVisible();
  await expectStaticPrograms(page);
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
      .flatMap((v) => v.nodes.map((n) => `${v.id} ${n.target} (${v.help})`));
    expect(found).toEqual([]);
  });
}
