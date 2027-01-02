import { defineConfig } from 'vite';
import {
  BUSINESS,
  CONTACT,
  FEATURED_REVIEW,
  HOURS,
  RATING,
  REVIEWS,
  SITE_URL,
  WHATSAPP_DEFAULT_MESSAGE,
  fmtTime,
  fmtTimeShort,
  formatHoursSummary,
  groupHours,
  waLink,
} from './src/config.js';

const origin = SITE_URL.replace(/\/+$/, '');

const escapeHtml = (s) =>
  String(s).replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c]);

const decodeAttr = (s) =>
  String(s)
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

function setAttr(tag, name, value) {
  const escaped = escapeHtml(value);
  const pattern = new RegExp(`\\s${name}=(["'])[^"']*\\1`, 'i');
  if (pattern.test(tag)) return tag.replace(pattern, ` ${name}="${escaped}"`);
  return tag.replace(/>$/, ` ${name}="${escaped}">`);
}

function getAttr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}=(["'])([^"']*)\\1`, 'i'));
  return m ? decodeAttr(m[2]) : undefined;
}

function replaceElementContent(html, tagName, dataAttr, renderInner, transformOpenTag) {
  const re = new RegExp(`(<${tagName}\\b[^>]*\\b${dataAttr}\\b[^>]*>)([\\s\\S]*?)(<\\/${tagName}>)`, 'gi');
  return html.replace(re, (_, open, current, close) => {
    const nextOpen = transformOpenTag ? transformOpenTag(open) : open;
    return `${nextOpen}${renderInner(open, current)}${close}`;
  });
}

function prerenderBusinessHtml(html) {
  const mon = HOURS.find((h) => h.day === 1);
  const currentYear = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(new Date());

  const hoursRows = groupHours(HOURS)
    .map(({ days, open, close }) => {
      const label = days.length > 1 ? `${days[0].label.slice(0, 3)} to ${days.at(-1).label.slice(0, 3)}` : days[0].label;
      return `<tr data-days="${escapeHtml(days.map((d) => d.day).join(','))}"><th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(fmtTime(open))} to ${escapeHtml(fmtTime(close))}</td></tr>`;
    })
    .join('');

  const breakdownHtml = [5, 4, 3, 2, 1]
    .map((s) => {
      const count = RATING.breakdown[s];
      const ratio = RATING.count ? count / RATING.count : 0;
      return `<div class="bar"><span>${s}</span><span class="bar__track"><i style="--r:${ratio}"></i></span><span>${escapeHtml(count)}</span></div>`;
    })
    .join('');

  const reviewsHtml = REVIEWS.map(
    (r) => `<article class="review"><p>${escapeHtml(r.text)}</p><h3>${escapeHtml(r.name)}</h3><span>${escapeHtml(r.stars)} stars on Google</span></article>`
  ).join('');

  let out = html;

  // Populate anchor destinations (keeping existing attributes intact for analytics & progressive JS).
  out = out.replace(/<a\b[^>]*>/gi, (tag) => {
    if (/\bdata-wa\b/.test(tag)) return setAttr(tag, 'href', waLink(getAttr(tag, 'data-wa-msg') || undefined));
    if (/\bdata-builder-send\b/.test(tag)) return setAttr(tag, 'href', waLink());
    if (/\bdata-tel(?:-link)?\b/.test(tag)) return setAttr(tag, 'href', CONTACT.phoneHref);
    if (/\bdata-directions\b/.test(tag)) return setAttr(tag, 'href', CONTACT.directionsUrl);
    if (/\bdata-maps\b/.test(tag)) return setAttr(tag, 'href', CONTACT.mapsUrl);
    if (/\bdata-instagram\b/.test(tag)) return setAttr(tag, 'href', CONTACT.instagramUrl);
    return tag;
  });

  out = replaceElementContent(out, 'a', 'data-tel', () => escapeHtml(CONTACT.phoneDisplay));
  out = replaceElementContent(out, 'span', 'data-tel-text', () => escapeHtml(CONTACT.phoneDisplay));
  out = replaceElementContent(out, 'address', 'data-address', () => CONTACT.addressLines.map(escapeHtml).join('<br>'));
  out = replaceElementContent(out, 'p', 'data-landmark', () => escapeHtml(CONTACT.landmark));
  out = replaceElementContent(out, 'p', 'data-hero-location', () => escapeHtml(CONTACT.heroLocation));
  out = replaceElementContent(out, 'span', 'data-year', () => escapeHtml(currentYear));
  out = replaceElementContent(out, 'table', 'data-hours', () => `<tbody>${hoursRows}</tbody>`);
  if (mon) out = replaceElementContent(out, 'dd', 'data-opening-time', () => escapeHtml(fmtTimeShort(mon.open)));
  out = replaceElementContent(out, 'p', 'data-faq-hours', () => escapeHtml(formatHoursSummary(HOURS)));
  out = replaceElementContent(
    out,
    'span',
    'data-rating-score',
    (open) => escapeHtml(RATING.score.toFixed(Number(getAttr(open, 'data-decimals') || 1))),
    (open) => setAttr(open, 'data-count', String(RATING.score))
  );
  out = replaceElementContent(out, 'span', 'data-rating-count', () => escapeHtml(RATING.count));
  out = replaceElementContent(out, 'span', 'data-rating-five', () => escapeHtml(RATING.breakdown[5]));
  out = replaceElementContent(out, 'div', 'data-breakdown', () => breakdownHtml);
  out = replaceElementContent(out, 'p', 'data-featured-text', () => `“${escapeHtml(FEATURED_REVIEW.text)}”`);
  out = replaceElementContent(out, 'cite', 'data-featured-by', () => escapeHtml(FEATURED_REVIEW.by));
  out = replaceElementContent(out, 'div', 'data-reviews', () => reviewsHtml);
  out = replaceElementContent(out, 'p', 'data-bubble', () => escapeHtml(WHATSAPP_DEFAULT_MESSAGE));

  return out;
}

const prerenderPlugin = {
  name: 'prerender-business-html',
  transformIndexHtml(html) {
    return prerenderBusinessHtml(html);
  },
};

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

const structuredDataPlugin = {
  name: 'structured-data',
  transformIndexHtml(html, ctx) {
    if (canonicalPath(ctx.path) !== '/' || /application\/ld\+json/i.test(html)) return html;

    const data = {
      '@context': 'https://schema.org',
      '@type': 'ExerciseGym',
      '@id': `${origin}/#gym`,
      name: BUSINESS.name,
      url: `${origin}/`,
      telephone: CONTACT.phoneRaw,
      image: `${origin}/og.jpg`,
      logo: `${origin}/logo.svg`,
      address: {
        '@type': 'PostalAddress',
        streetAddress: CONTACT.addressLines.slice(0, 2).join(', '),
        addressLocality: `${BUSINESS.locality}, ${BUSINESS.city}`,
        addressRegion: BUSINESS.region,
        postalCode: BUSINESS.postalCode,
        addressCountry: BUSINESS.country,
      },
      hasMap: CONTACT.mapsUrl,
      sameAs: [CONTACT.instagramUrl],
      openingHoursSpecification: groupHours(HOURS).map(({ days, open, close }) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: days.map((d) => d.label),
        opens: open,
        closes: close,
      })),
    };

    return [
      {
        tag: 'script',
        attrs: { type: 'application/ld+json' },
        children: JSON.stringify(data).replace(/</g, '\\u003c'),
        injectTo: 'head',
      },
    ];
  },
};

export default defineConfig({
  plugins: [prerenderPlugin, canonicalPlugin, structuredDataPlugin, seoFilesPlugin],
});
