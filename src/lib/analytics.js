// Counts taps on the contact buttons: which kind of button, and which part of the page it was in.
// A tap is not a sign-up or a message. It only means somebody opened WhatsApp, the dialler and so on.
// Never pass anything a visitor chose or typed to this file.
import { ANALYTICS, SITE_URL } from '../config.js';

// The first match wins, so the message builder comes before the general WhatsApp buttons
const ACTIONS = [
  ['[data-builder-send]', 'whatsapp_builder'],
  ['[data-wa]', 'whatsapp'],
  ['[data-tel], [data-tel-link]', 'call'],
  ['[data-directions]', 'directions'],
  ['[data-maps]', 'google_maps'],
  ['[data-instagram]', 'instagram'],
];
const PLACES = [
  ['#menu', 'menu'],
  ['.visit', 'find_us'],
  ['.join', 'join'],
  ['.dock', 'floating'],
  ['.footer', 'footer'],
];
const first = (list, test) => list.find(([selector]) => test(selector))?.[1];

// Umami, loaded only on the live site and only once it has been switched on in src/config.js
function connect() {
  if (!ANALYTICS.enabled || !ANALYTICS.websiteId || location.origin !== SITE_URL) return null;
  // another site's address can carry private details, so only its origin is kept
  window.gymBeforeSend = (_, payload) => {
    let referrer = '';
    try {
      referrer = new URL(payload.referrer).origin;
    } catch {
      // came straight to the site, or from another page of it
    }
    return { ...payload, referrer };
  };
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://cloud.umami.is/script.js';
    Object.assign(script.dataset, {
      websiteId: ANALYTICS.websiteId,
      excludeSearch: 'true',
      excludeHash: 'true',
      doNotTrack: 'true',
      beforeSend: 'gymBeforeSend',
    });
    script.onload = () => resolve(window.umami);
    script.onerror = () => resolve(null);
    document.head.append(script);
  });
}

export function initAnalytics() {
  const umami = connect();
  // one listener for the whole page, so a button that is added or removed later needs nothing here
  document.addEventListener('click', (e) => {
    const link = e.target.closest?.('a');
    const action = link && first(ACTIONS, (s) => link.matches(s));
    if (!action) return;
    const place = first(PLACES, (s) => link.closest(s)) ?? 'other';
    // stays inside the browser. The tests listen to this.
    window.dispatchEvent(new CustomEvent('gym:action', { detail: { action, place } }));
    umami?.then((u) => u?.track(action, { place }));
  });
}
