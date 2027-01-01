# Hybrid Zone 2.0

Website for Hybrid Zone 2.0, a gym in Manapakkam, Chennai.

```
npm install
npm run dev     # local preview
npm run build   # production build in dist/
npm test        # builds the site and tests it in a browser
```

On a fresh copy, run `npm ci` and `npx playwright install chromium` before the first `npm test`. The same tests run on GitHub for every pull request.

Phone, hours and reviews are in `src/config.js`. Page text is in `index.html`.

The logo wall on the front page is in `src/lib/wall.js`. Its photos are `public/images/wall-*`.
