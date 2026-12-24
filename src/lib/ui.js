import { HOURS, waLink } from '../config.js';
import { fmtTime } from './render.js';

const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];

// ───────── Live open/closed status (Asia/Kolkata) ─────────
const toMin = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
};
const DAY_IDX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function chennaiNow() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return { day: DAY_IDX[get('weekday')], mins: Number(get('hour')) * 60 + Number(get('minute')) };
}

function getStatus() {
  const { day, mins } = chennaiNow();
  const today = HOURS.find((h) => h.day === day);
  const open = toMin(today.open);
  const close = toMin(today.close);
  if (mins >= open && mins < close) {
    const left = close - mins;
    if (left <= 60) return { state: 'soon', text: `Open, closes in ${left} min`, day };
    return { state: 'open', text: `Open now until ${fmtTime(today.close)}`, day };
  }
  if (mins < open) return { state: 'closed', text: `Closed. Opens today at ${fmtTime(today.open)}`, day };
  const next = HOURS.find((h) => h.day === (day + 1) % 7);
  return { state: 'closed', text: `Closed. Opens ${next.label} at ${fmtTime(next.open)}`, day };
}

export function initStatus() {
  const update = () => {
    const s = getStatus();
    qsa('[data-status]').forEach((el) => {
      el.classList.toggle('is-open', s.state === 'open');
      el.classList.toggle('is-soon', s.state === 'soon');
      qs('.status__text', el).textContent = s.text;
    });
    qsa('[data-hours] tr').forEach((tr) => tr.classList.toggle('is-today', tr.dataset.days.split(',').includes(String(s.day))));
  };
  update();
  setInterval(update, 30000);
}

// ───────── Smooth anchor scrolling ─────────
export function scrollToTarget(hash, lenis) {
  const top = !hash || hash === '#top';
  const target = top ? 0 : qs(hash);
  if (!top && !target) return;
  if (lenis) lenis.scrollTo(target, { duration: 1.6, offset: 0 });
  else window.scrollTo({ top: top ? 0 : target.getBoundingClientRect().top + window.scrollY, behavior: 'smooth' });
}

// ───────── Header: solid after the hero, hides on scroll down ─────────
export function initHeader(lenis) {
  const header = qs('[data-header]');
  let lastY = 0;
  const update = (y) => {
    header.classList.toggle('is-solid', y > 60);
    header.classList.toggle('is-hidden', y > lastY && y > window.innerHeight * 0.6 && !document.body.classList.contains('menu-open'));
    lastY = y;
  };
  if (lenis) lenis.on('scroll', ({ scroll }) => update(scroll));
  else window.addEventListener('scroll', () => update(window.scrollY), { passive: true });
  update(window.scrollY);
}

// ───────── Mobile menu + anchor links ─────────
export function initMenu(lenis) {
  const btn = qs('[data-menu-toggle]');
  const menu = qs('#menu');
  let open = false;

  const set = (v) => {
    open = v;
    document.body.classList.toggle('menu-open', v);
    btn.setAttribute('aria-expanded', String(v));
    menu.setAttribute('aria-hidden', String(!v));
    menu.inert = !v;
    if (v) lenis?.stop();
    else lenis?.start();
  };
  btn.addEventListener('click', () => set(!open));
  window.addEventListener('keydown', (e) => e.key === 'Escape' && open && set(false));

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-scroll-to]');
    if (!a) return;
    e.preventDefault();
    const hash = a.getAttribute('href');
    if (open) {
      set(false);
      setTimeout(() => scrollToTarget(hash, lenis), 300);
    } else {
      scrollToTarget(hash, lenis);
    }
  });
}

// ───────── Programs: one panel open at a time ─────────
export function initPanels() {
  const panels = qsa('[data-panels] .panel');
  const open = (i) =>
    panels.forEach((p, j) => {
      p.classList.toggle('is-active', i === j);
      qs('button', p).setAttribute('aria-expanded', String(i === j));
    });
  const hover = window.matchMedia('(hover: hover) and (min-width: 901px)');
  panels.forEach((p, i) => {
    qs('button', p).addEventListener('click', () => open(i));
    qs('button', p).addEventListener('focus', () => hover.matches && open(i));
    p.addEventListener('pointerenter', () => hover.matches && open(i));
  });
}

// ───────── Message builder: two taps write the WhatsApp message ─────────
export function initBuilder() {
  const form = qs('[data-builder]');
  if (!form) return;
  const update = () => {
    const d = new FormData(form);
    const text = `Hi Hybrid Zone 2.0! I want to ${d.get('goal')}. I can come ${d.get('time')}. How do I join?`;
    qs('[data-bubble]', form).textContent = text;
    qs('[data-builder-send]', form).href = waLink(text);
  };
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  update();
}

// ───────── Floating buttons: hidden whenever the section already shows its own WhatsApp button ─────────
export function initDock() {
  const dock = qs('[data-dock]');
  const seen = new Set();
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    dock.classList.toggle('is-on', seen.size === 0);
  });
  [qs('.hero'), qs('.kids__bar .btn'), qs('.visit__ctas'), qs('.join'), qs('.footer')].forEach((el) => io.observe(el));
}
