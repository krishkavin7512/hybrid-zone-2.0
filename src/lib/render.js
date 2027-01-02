import { CONTACT, fmtTime } from '../config.js';

export { fmtTime };

const qs = (s, r = document) => r.querySelector(s);

// Static contact details, hours, reviews and default links are pre-rendered at build time.
// Only progressive enhancements remain here.
function initCopyAddress() {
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
  initCopyAddress();
  renderMap();
}
