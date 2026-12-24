import { CONTACT, HOURS, RATING, PLANS, REVIEWS, FEATURED_REVIEW, waLink } from '../config.js';

const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];
const inr = (n) => n.toLocaleString('en-IN');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const fmtTime = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 || 12;
  return m ? `${hh}:${String(m).padStart(2, '0')} ${ap}` : `${hh} ${ap}`;
};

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
  if (!table) return;
  // group neighbouring days that share the same hours
  const groups = [];
  HOURS.forEach((h) => {
    const last = groups.at(-1);
    if (last && last.open === h.open && last.close === h.close) last.days.push(h);
    else groups.push({ open: h.open, close: h.close, days: [h] });
  });
  table.innerHTML = `<tbody>${groups
    .map(({ days, open, close }) => {
      const label = days.length > 1 ? `${days[0].label.slice(0, 3)} to ${days.at(-1).label.slice(0, 3)}` : days[0].label;
      return `<tr data-days="${days.map((d) => d.day)}"><th scope="row">${label}</th><td>${fmtTime(open)} to ${fmtTime(close)}</td></tr>`;
    })
    .join('')}</tbody>`;
}

function renderPlans() {
  const wrap = qs('[data-plans]');
  if (!wrap) return;
  wrap.innerHTML = PLANS.map((p) => {
    const per = p.months > 1 ? `₹${inr(Math.round(p.price / p.months))} a month` : 'For one month';
    const msg = `Hi Hybrid Zone 2.0! I'm interested in the ${p.name} membership. Could you share the current price?`;
    return `<a class="plan${p.featured ? ' plan--featured' : ''}" href="${waLink(msg)}" target="_blank" rel="noopener">
        <h3>${esc(p.name)}</h3>
        ${p.placeholder ? '<span class="plan__tag">Sample price</span>' : ''}
        <p class="plan__price">₹${inr(p.price)}</p>
        <p class="plan__per">${per}</p>
        <ul>${p.perks.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <span class="plan__go">Ask about this plan</span>
      </a>`;
  }).join('');
  const annual = PLANS.find((p) => p.months === 12);
  qsa('[data-annual]').forEach((el) => (el.textContent = `₹${inr(annual.price)}`));
}

function renderReviews() {
  const bars = qs('[data-breakdown]');
  if (bars) {
    bars.innerHTML = [5, 4, 3, 2, 1]
      .map(
        (s) => `<div class="bar"><span>${s}</span><span class="bar__track"><i style="--r:${RATING.breakdown[s] / RATING.count}"></i></span><span>${RATING.breakdown[s]}</span></div>`
      )
      .join('');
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
  renderPlans();
  renderReviews();
  renderMap();
}
