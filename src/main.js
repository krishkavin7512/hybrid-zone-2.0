import './styles/fonts.css';
import 'lenis/dist/lenis.css';
import './styles/main.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

import { render } from './lib/render.js';
import { heroIntro, initMotion } from './lib/motion.js';
import { initBuilder, initDock, initHeader, initHours, initMenu, initPanels } from './lib/ui.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.toggle('motion', !reduced);

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

render();
initHours();
initPanels();
initBuilder();
initDock();

// Phones and tablets already scroll smoothly, so smooth scrolling only runs with a mouse or trackpad
const touch = window.matchMedia('(pointer: coarse)').matches;
let lenis = null;
if (!reduced && !touch) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (import.meta.env.DEV) window.lenis = lenis;
}

initHeader(lenis);
initMenu(lenis);

const fonts = Promise.all([
  document.fonts.load('900 1em "Big Shoulders"'),
  document.fonts.load('400 1em "Inter Tight"'),
]).catch(() => {});
// The 3D steel bars load on their own. Until they are ready, or if they can't run, a plain steel version shows.
const bars = navigator.connection?.saveData
  ? Promise.resolve(null)
  : import('./lib/bars.js').then((m) => m.createBars(document.querySelector('[data-bars]'), { still: reduced })).catch(() => null);
let opened = false;
// never hold the page hostage to a slow network
const timeout = new Promise((r) => setTimeout(r, 1500));

Promise.race([Promise.all([fonts, bars]), timeout]).then(async () => {
  // keep the timeline inside this callback: GSAP timelines are thenable, so never return one from a promise
  const intro = reduced ? null : heroIntro();
  // if an animation ever fails, the doors must still open
  if (!reduced) await initMotion(lenis).catch(console.error);
  document.body.classList.remove('is-loading');
  ScrollTrigger.refresh();
  // ready in time: the bars roll into place as the doors open. Late: they fade in quietly.
  bars.then((b) => b?.play(!opened));
  intro?.play();
  setTimeout(() => (opened = true), 300);
});
