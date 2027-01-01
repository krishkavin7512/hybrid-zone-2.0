// ─────────────────────────────────────────────────────────────
//  HYBRID ZONE 2.0 — single source of truth for business facts
//
//  Update business details here only (do not edit copies in HTML):
//    • SITE_URL         — public HTTPS origin (no trailing slash)
//    • BUSINESS         — gym name and postal locality details
//    • PHONE_COUNTRY / PHONE_LOCAL — raw phone digits (formats derived)
//    • CONTACT          — address, landmark, hero wording, social/map links
//    • HOURS            — 7-day opening schedule (IST, 24h HH:MM)
//    • REVIEW_BREAKDOWN / RATING — dated Google snapshot (count derived)
//    • FEATURED_REVIEW / REVIEWS — approved word-for-word Google reviews
// ─────────────────────────────────────────────────────────────

// Shared public site origin (no trailing slash). Reused by canonical URLs, sitemap, metadata and structured data.
export const SITE_URL = 'https://hybridzone2.vercel.app';

// Click counting. Off until the owner agrees: read docs/click-counting.md before changing this.
export const ANALYTICS = { enabled: false, websiteId: '' };

export const BUSINESS = {
  name: 'Hybrid Zone 2.0',
  locality: 'Manapakkam',
  city: 'Chennai',
  region: 'Tamil Nadu',
  postalCode: '600125',
  country: 'IN',
};

// Single raw phone source — visible, tel: and WhatsApp formats are derived below.
const PHONE_COUNTRY = '91';
const PHONE_LOCAL = '8870380109';
const PHONE_E164 = `+${PHONE_COUNTRY}${PHONE_LOCAL}`;
const PHONE_DISPLAY = `+${PHONE_COUNTRY} ${PHONE_LOCAL.slice(0, 5)} ${PHONE_LOCAL.slice(5)}`;

export const CONTACT = {
  phoneRaw: PHONE_E164,
  phoneDisplay: PHONE_DISPLAY,
  phoneHref: `tel:${PHONE_E164}`,
  whatsappNumber: `${PHONE_COUNTRY}${PHONE_LOCAL}`, // country code + number, no "+" or spaces
  addressLines: ['No. 1/264, Lakshmi Nagar', 'Manapakkam to Kolapakkam Road', `${BUSINESS.locality}, ${BUSINESS.city} ${BUSINESS.postalCode}`],
  landmark: 'Opposite Sriram Garden',
  heroLocation: `Opposite to Sriram Garden, ${BUSINESS.locality}`, // exact hero wording requested in #22
  instagramUrl: 'https://www.instagram.com/hybridzone2.0/',
  mapsUrl: 'https://maps.app.goo.gl/wEFsjrKy1fAGKP8e6',
  directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=Hybrid+Zone+2.0%2C+Lakshmi+Nagar%2C+${encodeURIComponent(BUSINESS.locality)}%2C+${encodeURIComponent(BUSINESS.city)}+${BUSINESS.postalCode}`,
  mapEmbedUrl: 'https://www.google.com/maps?q=Hybrid+Zone+2.0,+Lakshmi+Nagar,+Manapakkam,+Chennai&z=16&output=embed',
};

export const WHATSAPP_DEFAULT_MESSAGE = `Hi ${BUSINESS.name}! I'd like to know more about joining.`;

export const waLink = (message = WHATSAPP_DEFAULT_MESSAGE) =>
  `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;

// 24h "HH:MM", Chennai time (IST). day: 0 = Sunday.
export const HOURS = [
  { day: 1, label: 'Monday', open: '05:30', close: '22:00' },
  { day: 2, label: 'Tuesday', open: '05:30', close: '22:00' },
  { day: 3, label: 'Wednesday', open: '05:30', close: '22:00' },
  { day: 4, label: 'Thursday', open: '05:30', close: '22:00' },
  { day: 5, label: 'Friday', open: '05:30', close: '22:00' },
  { day: 6, label: 'Saturday', open: '05:30', close: '22:00' },
  { day: 0, label: 'Sunday', open: '07:30', close: '12:30' },
];

export const fmtTime = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 || 12;
  return m ? `${hh}:${String(m).padStart(2, '0')} ${ap}` : `${hh} ${ap}`;
};

export const fmtTimeShort = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')}`;
};

export function groupHours(schedule = HOURS) {
  const groups = [];
  schedule.forEach((h) => {
    const last = groups.at(-1);
    if (last && last.open === h.open && last.close === h.close) last.days.push(h);
    else groups.push({ open: h.open, close: h.close, days: [h] });
  });
  return groups;
}

export function formatHoursSummary(schedule = HOURS) {
  return groupHours(schedule)
    .map(({ days, open, close }) => {
      const span = days.length > 1 ? `${days[0].label} to ${days.at(-1).label}` : days[0].label;
      return `${span}, ${fmtTime(open)} to ${fmtTime(close)}.`;
    })
    .join(' ');
}

// Google review snapshot — update asOf, score and REVIEW_BREAKDOWN together.
// `count` is derived from REVIEW_BREAKDOWN so the star breakdown and total always agree.
const REVIEW_BREAKDOWN = { 5: 75, 4: 1, 3: 0, 2: 0, 1: 1 };
export const RATING = {
  score: 4.9,
  asOf: '2026-12-25',
  breakdown: REVIEW_BREAKDOWN,
  count: Object.values(REVIEW_BREAKDOWN).reduce((sum, n) => sum + n, 0),
};

// Real Google reviews, word for word. "…" marks a skipped sentence.
export const FEATURED_REVIEW = { by: 'Google review', text: 'Brand new equipment, super clean, and such a peaceful vibe to work out in.' };

export const REVIEWS = [
  { name: 'Madhankumar R.', stars: 5, text: 'The entire facility is incredibly neat, clean, and hygienic. You can tell the management takes cleanliness seriously, which makes working out here a highly comfortable experience.' },
  { name: 'Monika S.', stars: 5, text: 'The equipment is brand new, modern, and exceptionally well-maintained, making every workout smooth and enjoyable. The gym is always clean, spacious, and has everything needed for an effective fitness journey.' },
  { name: 'Joel A.', stars: 5, text: 'The environment is motivating, and the equipment is well maintained. … It’s a great place for anyone looking to stay fit and achieve their fitness goals.' },
];
