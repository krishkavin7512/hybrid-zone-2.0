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

## Dependency checks

- Dependabot looks for npm and GitHub Actions updates every Monday at 9 AM (Chennai) and opens pull requests. Small updates come in one pull request and major versions come one at a time. Nothing merges by itself.
- The **Dependency audit** workflow runs every Monday, and on any pull request that changes the packages. It fails on **high** or **critical** advisories. Lower ones are listed but don't fail it.
- To run the same check on your computer: `npm ci --ignore-scripts`, then `npm audit --audit-level=high`.
