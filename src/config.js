// ─────────────────────────────────────────────────────────────
//  HYBRID ZONE 2.0 — site settings
//  Phone, hours and reviews all live here.
// ─────────────────────────────────────────────────────────────

// Shared public site origin (no trailing slash). Reused by canonical URLs, sitemap, metadata and structured data.
export const SITE_URL = 'https://hybridzone2.vercel.app';

// Click counting. Off until the owner agrees: read docs/click-counting.md before changing this.
export const ANALYTICS = { enabled: false, websiteId: '' };

export const CONTACT = {
  phoneDisplay: '+91 88703 80109',
  phoneHref: 'tel:+918870380109',
  whatsappNumber: '918870380109', // country code + number, no "+" or spaces
  addressLines: ['No. 1/264, Lakshmi Nagar', 'Manapakkam to Kolapakkam Road', 'Manapakkam, Chennai 600125'],
  landmark: 'Opposite Sriram Garden',
  instagramUrl: 'https://www.instagram.com/hybridzone2.0/',
  mapsUrl: 'https://maps.app.goo.gl/wEFsjrKy1fAGKP8e6',
  directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=Hybrid+Zone+2.0%2C+Lakshmi+Nagar%2C+Manapakkam%2C+Chennai+600125',
  mapEmbedUrl: 'https://www.google.com/maps?q=Hybrid+Zone+2.0,+Lakshmi+Nagar,+Manapakkam,+Chennai&z=16&output=embed',
};

export const WHATSAPP_DEFAULT_MESSAGE = "Hi Hybrid Zone 2.0! I'd like to know more about joining.";

export const waLink = (message = WHATSAPP_DEFAULT_MESSAGE) =>
  `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;

// 24h "HH:MM", Chennai time. day: 0 = Sunday.
export const HOURS = [
  { day: 1, label: 'Monday', open: '05:30', close: '22:00' },
  { day: 2, label: 'Tuesday', open: '05:30', close: '22:00' },
  { day: 3, label: 'Wednesday', open: '05:30', close: '22:00' },
  { day: 4, label: 'Thursday', open: '05:30', close: '22:00' },
  { day: 5, label: 'Friday', open: '05:30', close: '22:00' },
  { day: 6, label: 'Saturday', open: '05:30', close: '22:00' },
  { day: 0, label: 'Sunday', open: '07:30', close: '12:30' },
];

// Google, 25 Dec 2026
export const RATING = { score: 4.9, count: 77, breakdown: { 5: 75, 4: 1, 3: 0, 2: 0, 1: 1 } };

// Real Google reviews, word for word. "…" marks a skipped sentence.
export const FEATURED_REVIEW = { by: 'Google review', text: 'Brand new equipment, super clean, and such a peaceful vibe to work out in.' };

export const REVIEWS = [
  { name: 'Madhankumar R.', stars: 5, text: 'The entire facility is incredibly neat, clean, and hygienic. You can tell the management takes cleanliness seriously, which makes working out here a highly comfortable experience.' },
  { name: 'Monika S.', stars: 5, text: 'The equipment is brand new, modern, and exceptionally well-maintained, making every workout smooth and enjoyable. The gym is always clean, spacious, and has everything needed for an effective fitness journey.' },
  { name: 'Joel A.', stars: 5, text: 'The environment is motivating, and the equipment is well maintained. … It’s a great place for anyone looking to stay fit and achieve their fitness goals.' },
];
