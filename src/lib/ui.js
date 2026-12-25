import { waLink } from '../config.js';

const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];

// ───────── Marks today's row in the hours table (Chennai time) ─────────
export function initHours() {
  const update = () => {
    const name = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(new Date());
    const day = String(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(name));
    qsa('[data-hours] tr').forEach((tr) => tr.classList.toggle('is-today', tr.dataset.days.split(',').includes(day)));
  };
  update();
  setInterval(update, 60000);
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
