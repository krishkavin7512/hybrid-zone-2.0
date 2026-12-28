import './styles/fonts.css';
import 'lenis/dist/lenis.css';
import './styles/main.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

import { render } from './lib/render.js';
import { heroIntro, initMotion } from './lib/motion.js';
import { createWall } from './lib/wall.js';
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
const wall = createWall(document.querySelector('[data-wall]'), { still: reduced || Boolean(navigator.connection?.saveData) });
// the name is measured to fit, so it needs its real font
fonts.then(wall.build);
// never hold the page hostage to a slow network
const timeout = new Promise((r) => setTimeout(r, 1500));

Promise.race([fonts, timeout]).then(async () => {
  // keep the timeline inside this callback: GSAP timelines are thenable, so never return one from a promise
  const intro = reduced ? null : heroIntro();
  // if an animation ever fails, the doors must still open
  if (!reduced) await initMotion(lenis).catch(console.error);
  document.body.classList.remove('is-loading');
  ScrollTrigger.refresh();
  intro?.play();
  wall.play();
});
