import {
  CONTACT,
  HOURS,
  RATING,
  REVIEWS,
  FEATURED_REVIEW,
  fmtTime,
  fmtTimeShort,
  formatHoursSummary,
  groupHours,
  waLink,
} from '../config.js';

export { fmtTime };

const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function renderContact() {
  qsa('[data-wa]').forEach((a) => (a.href = waLink(a.dataset.waMsg || undefined)));
  qsa('[data-tel]').forEach((a) => {
    a.href = CONTACT.phoneHref;
    a.textContent = CONTACT.phoneDisplay;
  });
  qsa('[data-tel-link]').forEach((a) => (a.href = CONTACT.phoneHref));
  qsa('[data-tel-text]').forEach((s) => (s.textContent = CONTACT.phoneDisplay));
  qsa('[data-directions]').forEach((a) => (a.href = CONTACT.directionsUrl));
  qsa('[data-maps]').forEach((a) => (a.href = CONTACT.mapsUrl));
  qsa('[data-address]').forEach((el) => (el.innerHTML = CONTACT.addressLines.map(esc).join('<br>')));
  qsa('[data-instagram]').forEach((a) => (a.href = CONTACT.instagramUrl));
  qsa('[data-landmark]').forEach((el) => (el.textContent = CONTACT.landmark));
  qsa('[data-hero-location]').forEach((el) => (el.textContent = CONTACT.heroLocation));
  qsa('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

  const btn = qs('[data-copy-address]');
  btn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`Hybrid Zone 2.0, ${CONTACT.addressLines.join(', ')}`);
      btn.textContent = 'Copied';
    } catch {
      btn.textContent = 'Copy failed';
    }
    setTimeout(() => (btn.textContent = 'Copy address'), 2000);
  });
}

function renderHours() {
  const table = qs('[data-hours]');
  if (table) {
    table.innerHTML = `<tbody>${groupHours(HOURS)
      .map(({ days, open, close }) => {
        const label = days.length > 1 ? `${days[0].label.slice(0, 3)} to ${days.at(-1).label.slice(0, 3)}` : days[0].label;
        return `<tr data-days="${days.map((d) => d.day)}"><th scope="row">${label}</th><td>${fmtTime(open)} to ${fmtTime(close)}</td></tr>`;
      })
      .join('')}</tbody>`;
  }
  const mon = HOURS.find((h) => h.day === 1);
  if (mon) qsa('[data-opening-time]').forEach((el) => (el.textContent = fmtTimeShort(mon.open)));
  qsa('[data-faq-hours]').forEach((el) => (el.textContent = formatHoursSummary(HOURS)));
}

function renderReviews() {
  qsa('[data-rating-score]').forEach((el) => {
    el.dataset.count = String(RATING.score);
    el.textContent = RATING.score.toFixed(Number(el.dataset.decimals || 1));
  });
  qsa('[data-rating-count]').forEach((el) => (el.textContent = String(RATING.count)));
  qsa('[data-rating-five]').forEach((el) => (el.textContent = String(RATING.breakdown[5])));
  const bars = qs('[data-breakdown]');
  if (bars) {
    bars.innerHTML = [5, 4, 3, 2, 1]
      .map(
        (s) => `<div class="bar"><span>${s}</span><span class="bar__track"><i data-share="${RATING.breakdown[s] / RATING.count}"></i></span><span>${RATING.breakdown[s]}</span></div>`
      )
      .join('');
    // set from here because the security policy blocks style attributes written into HTML
    qsa('[data-share]', bars).forEach((i) => i.style.setProperty('--r', i.dataset.share));
  }
  const ft = qs('[data-featured-text]');
  if (ft) ft.textContent = `“${FEATURED_REVIEW.text}”`;
  const fb = qs('[data-featured-by]');
  if (fb) fb.textContent = FEATURED_REVIEW.by;
  const grid = qs('[data-reviews]');
  if (grid)
    grid.innerHTML = REVIEWS.map(
      (r) => `<article class="review"><p>${esc(r.text)}</p><h3>${esc(r.name)}</h3><span>${r.stars} stars on Google</span></article>`
    ).join('');
}

function renderMap() {
  const frame = qs('[data-map]');
  if (!frame) return;
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      frame.src = CONTACT.mapEmbedUrl;
      io.disconnect();
    },
    { rootMargin: '400px' }
  );
  io.observe(frame);
}

export function render() {
  renderContact();
  renderHours();
  renderReviews();
  renderMap();
}
