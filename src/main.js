import './styles/fonts.css';
import 'lenis/dist/lenis.css';
import './styles/main.css';

import { render } from './lib/render.js';
import { createWall } from './lib/wall.js';
import { initBuilder, initDock, initHeader, initHours, initMenu } from './lib/ui.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = Boolean(navigator.connection?.saveData);
const touch = window.matchMedia('(pointer: coarse)').matches;
let lenis;

render();
initBuilder();
initDock();
initHeader();

const afterPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

// Keep the menu and contact links usable while the optional animation code loads.
async function prepareLayout() {
  if (reduced) return;
  // On a phone, paint the menu and heading before competing for bandwidth.
  if (touch && !location.hash) await afterPaint();
  const motion = await import('./lib/motion.js');
  document.documentElement.classList.add('motion');
  motion.initPrograms();
  // Never cover content the visitor has already seen on a slow connection.
  if (!performance.getEntriesByName('first-contentful-paint').length) motion.heroIntro();
  return motion;
}
const layout = prepareLayout().catch(console.warn);
initMenu(() => lenis, layout);

const wall = createWall(document.querySelector('[data-wall]'), { still: reduced || saveData });
// Only the display font is needed to fit the name and build the grid.
const heading = document.fonts.load('900 1em "Big Shoulders"').catch(() => {}).then(wall.start);

async function enhance() {
  await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 1500))]);
  await afterPaint();
  initHours();
  const motion = await layout;
  if (!motion) return;
  if (!touch && !saveData) motion.smoothScroll().then((instance) => (lenis = instance)).catch(console.warn);
  await motion.initMotion().catch(console.error);
  await heading;
  wall.play();
}
enhance();
