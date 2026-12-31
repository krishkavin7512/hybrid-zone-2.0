# Counting clicks

`src/lib/analytics.js` can count taps on the contact buttons with [Umami](https://umami.is). **It is off, and nothing is sent anywhere.**

When on, it counts visits, the site a visitor came from (its origin only), and one event for each tap:

| Event | Button |
| --- | --- |
| `whatsapp_builder` | Send on WhatsApp, under the two questions |
| `whatsapp` | Every other WhatsApp button |
| `call` | Phone links |
| `directions`, `google_maps`, `instagram` | Those links |

Each event also says where the button was: `menu`, `find_us`, `join`, `floating` or `footer`. It never includes phone numbers, the visitor's goal or time, the message, or anything after `?` in an address. Umami itself also receives the screen size, browser language and, like any web service, the IP address. It uses no cookies, and visitors who ask not to be tracked are skipped.

A tap is not a message, and not a new member. Report taps as taps, and count memberships at the gym.

To switch it on:

1. Get the owner's approval.
2. Change the privacy page, which says the site doesn't count visitors.
3. Create the site in Umami and put its website ID in `ANALYTICS` in `src/config.js`, with `enabled: true`.
4. In the Content Security Policy in `vercel.json`, add `https://cloud.umami.is` to `script-src` and `https://gateway.umami.is` to `connect-src`.
5. After it is live, tap each button once and check the counts in Umami.
