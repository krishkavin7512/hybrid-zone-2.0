import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];
const EASE = 'expo.out';
const once = (trigger, start = 'top 85%') => ({ trigger, start, once: true });

// Lift doors slide open on the strength floor
export function heroIntro() {
  gsap.set('.doors', { display: 'flex' });
  return gsap
    .timeline({ paused: true, onComplete: () => qs('.doors')?.remove() })
    .to('.doors i:first-child', { xPercent: -101, duration: 0.9, ease: 'expo.inOut' }, 0)
    .to('.doors i:last-child', { xPercent: 101, duration: 0.9, ease: 'expo.inOut' }, 0)
    .fromTo('.hero__media img', { scale: 1.25 }, { scale: 1, duration: 1.8, ease: EASE }, 0.2)
    // no fade here: the doors already hide the headline, and fading it only makes it arrive later
    .from('.hero__title span', { yPercent: 45, duration: 1, ease: EASE, stagger: 0.07 }, 0.35)
    .from('[data-hero-fade]', { y: 24, opacity: 0, duration: 0.8, ease: EASE }, 0.55);
}

function heroScroll() {
  const st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.hero__media', { yPercent: 18, ease: 'none', scrollTrigger: st });
}

function headings() {
  qsa('[data-split]').forEach((el) => {
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'line',
      autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 1.1, ease: EASE, stagger: 0.09, scrollTrigger: once(el) }),
    });
  });
}

function fades() {
  qsa('[data-fade]').forEach((el) => gsap.from(el, { y: 24, opacity: 0, duration: 1, ease: EASE, scrollTrigger: once(el, 'top 92%') }));
  qsa('[data-stagger]').forEach((g) =>
    gsap.from(g.children, { y: 50, opacity: 0, duration: 1.1, ease: EASE, stagger: 0.08, clearProps: 'transform', scrollTrigger: once(g) })
  );
}

function counters() {
  qsa('[data-count]').forEach((el) => {
    const d = Number(el.dataset.decimals || 0);
    const end = Number(el.dataset.count);
    const o = { v: 0 };
    const show = () => (el.textContent = o.v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }));
    gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', onUpdate: show, scrollTrigger: once(el, 'top 95%') });
  });
}

function marquee() {
  const loop = gsap.to('[data-marquee]', { xPercent: -100 / 3, duration: 26, ease: 'none', repeat: -1 });
  // scrolling pushes the band along, then it settles back to walking pace
  ScrollTrigger.create({
    trigger: '.marquee',
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (s) => (s.isActive ? loop.play() : loop.pause()),
    onUpdate: (s) => {
      gsap.to(loop, { timeScale: 1 + Math.min(Math.abs(s.getVelocity()) / 500, 5), duration: 0.2, overwrite: true });
      gsap.to(loop, { timeScale: 1, duration: 1.2, delay: 0.25 });
    },
  });
}

// Scroll down, ride up: each new floor drops in from above while the old one sinks away
function floors(lenis) {
  const section = qs('[data-floors]');
  const list = qsa('[data-floor]');
  const buttons = qsa('[data-lift]');
  const HOLD = 0.7;
  const MOVE = 1;
  const stops = [];
  const setActive = (i) => buttons.forEach((b, j) => b.setAttribute('aria-current', String(i === j)));

  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
  tl.fromTo('.lift__rail i', { scale: 0 }, { scale: 1, ease: 'none', duration: HOLD * 3 + MOVE * 2 }, 0);
  list.forEach((floor, i) => {
    const at = i * (HOLD + MOVE);
    stops.push(at + HOLD * 0.5);
    if (!i) return;
    const start = at - MOVE;
    const prev = list[i - 1];
    tl.to(qsa('.floor__col img', prev), { yPercent: 16, duration: MOVE, stagger: 0.09 }, start)
      .to(qs('.floor__text', prev), { y: 140, opacity: 0, duration: MOVE * 0.55, ease: 'power2.in' }, start)
      .fromTo(qsa('.floor__col', floor), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: MOVE * 0.82, stagger: 0.09 }, start)
      .fromTo(qsa('.floor__col img', floor), { yPercent: -16 }, { yPercent: 0, duration: MOVE * 0.82, stagger: 0.09 }, start)
      .fromTo(qs('.floor__text', floor), { y: -140, opacity: 0 }, { y: 0, opacity: 1, duration: MOVE * 0.55, ease: 'power2.out' }, start + MOVE * 0.5);
  });
  tl.to({}, { duration: 0.001 }, HOLD * 3 + MOVE * 2);

  const total = tl.duration();
  const st = ScrollTrigger.create({
    animation: tl,
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (s) => setActive(Math.min(list.length - 1, Math.max(0, Math.round((s.progress * total - HOLD / 2) / (HOLD + MOVE))))),
  });
  setActive(0);
  buttons.forEach((b, i) =>
    b.addEventListener('click', () => {
      const y = st.start + (stops[i] / total) * (st.end - st.start);
      if (lenis) lenis.scrollTo(y, { duration: 1.6 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    })
  );
}

function scenes() {
  gsap.fromTo('.kids__media', { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.kids', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.visit__photo img', { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.visit__photo', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.fromTo('[data-plate]', { rotation: -150 }, { rotation: 12, ease: 'none', scrollTrigger: { trigger: '.join', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } });
  gsap.from('.bar__track i', { scaleX: 0, duration: 1.4, ease: EASE, stagger: 0.07, scrollTrigger: once('.reviews__side') });
}

const pause = () => (window.scheduler?.yield ? window.scheduler.yield() : new Promise((r) => setTimeout(r)));

// Set up in small steps, so a slow phone can still answer taps in between
export async function initMotion(lenis) {
  for (const step of [heroScroll, marquee, counters, () => floors(lenis), headings, fades, scenes]) {
    step();
    await pause();
  }
}
