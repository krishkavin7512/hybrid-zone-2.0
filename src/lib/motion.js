import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

let lenis;
export async function smoothScroll() {
  const { default: Lenis } = await import('lenis');
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95 });
  if (document.body.classList.contains('menu-open')) lenis.stop();
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (import.meta.env.DEV) window.lenis = lenis;
  return lenis;
}

const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];
const EASE = 'expo.out';
const once = (trigger, start = 'top 85%') => ({ trigger, start, once: true });

// Lift doors slide open on the logo wall
export function heroIntro() {
  const doors = qs('.doors');
  if (!doors) return;

  const intro = gsap.timeline({ paused: true });
  // The intro lasts 1.35s. A separate timer still runs if GSAP stalls.
  const fallback = setTimeout(() => {
    doors.remove();
    intro.revert();
  }, 1800);
  intro.eventCallback('onComplete', () => {
    clearTimeout(fallback);
    doors.remove();
  });
  intro
    .to(doors.firstElementChild, { xPercent: -101, duration: 0.9, ease: 'expo.inOut' }, 0)
    .to(doors.lastElementChild, { xPercent: 101, duration: 0.9, ease: 'expo.inOut' }, 0)
    .from('[data-hero-fade]', { y: 24, opacity: 0, duration: 0.8, ease: EASE }, 0.55);
  doors.style.display = 'flex';
  intro.play();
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
function floors() {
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

// CSS holds the stage in place. Each programme, including the last, gets an
// equal stretch of normal page scrolling before the next section moves in.
export function initPrograms() {
  const section = qs('#programs');
  const stage = qs('.programs__stage', section);
  const panels = qsa('.panel', stage);
  const buttons = panels.map((panel) => qs('.panel__btn', panel));
  const count = panels.length;

  // Allow room for the longest title and description at the visitor's text size.
  const fits = '((min-width: 19rem) and (min-height: 32rem)) or ((min-width: 35rem) and (min-height: 20rem))';
  gsap.matchMedia().add(`(prefers-reduced-motion: no-preference) and (${fits})`, () => {
    let current = -1;
    const update = ({ progress }) => {
      const next = Math.min(count - 1, Math.floor(progress * count));
      if (next === current) return;
      current = next;
      panels.forEach((panel, i) => {
        panel.classList.toggle('is-active', i === next);
        buttons[i].setAttribute('aria-expanded', String(i === next));
      });
    };

    const reset = () => {
      section.classList.remove('is-sequenced');
      section.style.removeProperty('--steps');
      panels.forEach((panel, i) => {
        panel.classList.remove('is-active');
        buttons[i].removeAttribute('aria-expanded');
      });
    };

    section.style.setProperty('--steps', count);
    section.classList.add('is-sequenced');
    let trigger;
    try {
      trigger = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => '+=' + (section.offsetHeight - stage.offsetHeight),
        onRefresh: update,
        onUpdate: update,
      });
    } catch (error) {
      reset();
      console.error(error);
      return;
    }

    // Taps and keyboard activation move the page to the chosen stage, so the
    // next wheel or touch movement continues from the same programme.
    const goTo = (progress) => {
      lenis?.reset();
      const top = trigger.start + progress * (trigger.end - trigger.start);
      window.scrollTo({ top, behavior: 'instant' });
    };
    const select = (event) => {
      const index = buttons.indexOf(event.target.closest('.panel__btn'));
      if (index >= 0 && index !== current) goTo((index + 0.5) / count);
    };
    // Preserve progress before ScrollTrigger recalculates the page on rotation.
    // A collapsing phone toolbar doesn't change the stage's small viewport height.
    let height = stage.offsetHeight;
    let width = stage.offsetWidth;
    const resize = () => {
      if (height === stage.offsetHeight && width === stage.offsetWidth) return;
      height = stage.offsetHeight;
      width = stage.offsetWidth;
      if (!trigger.isActive) return;
      const progress = trigger.progress;
      trigger.refresh();
      goTo(progress);
    };
    stage.addEventListener('click', select);
    window.addEventListener('resize', resize, true);
    return () => {
      stage.removeEventListener('click', select);
      window.removeEventListener('resize', resize, true);
      reset();
    };
  });
}

function scenes() {
  gsap.fromTo('.kids__media', { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.kids', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.visit__photo img', { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.visit__photo', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.fromTo('[data-plate]', { rotation: -150 }, { rotation: 12, ease: 'none', scrollTrigger: { trigger: '.join', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } });
  gsap.from('.bar__track i', { scaleX: 0, duration: 1.4, ease: EASE, stagger: 0.07, scrollTrigger: once('.reviews__side') });
}

const pause = () => (window.scheduler?.yield ? window.scheduler.yield() : new Promise((r) => setTimeout(r)));

// Set up in small steps, so a slow phone can still answer taps in between
export async function initMotion() {
  for (const step of [marquee, counters, floors, headings, fades, scenes]) {
    step();
    await pause();
  }
  ScrollTrigger.refresh();
}
