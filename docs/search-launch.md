# Search launch checklist

For `https://hybridzone2.vercel.app`, the address in `SITE_URL` in `src/config.js`. Only ever submit this address to Google, never localhost or a Vercel preview.

Don't put verification codes or screenshots of the Search Console dashboard in this public repo or its issues.

## Where things stand (1 January 2027)

| Check | Result |
| --- | --- |
| `/` | Works (200) |
| `/index.html` | Redirects to `/` (308) |
| A made-up address | Not found (404), as it should be |
| Canonical address on `/` | `https://hybridzone2.vercel.app/` |
| Anything telling Google to stay away | None (no `noindex` tag or header) |
| `/privacy` | Not live yet, waiting for #12 |
| `/robots.txt`, `/sitemap.xml` | Not live yet, waiting for #5 |
| Business markup | Not live yet, waiting for #6 |
| Pages Google shows for `site:hybridzone2.vercel.app` | None |
| Search Console property | Blocked: needs the Google account that will own it |

## The Google listing against the site

Compared with the public listing on Google Maps on 1 January 2027.

| Detail | Google listing | Site | Same? |
| --- | --- | --- | --- |
| Name | Hybrid Zone 2.0 | Hybrid Zone 2.0 | Yes |
| Phone | 088703 80109 | +91 88703 80109 | Yes |
| Monday to Saturday | 5:30 AM to 10 PM | 5:30 AM to 10 PM | Yes |
| Sunday | 7:30 AM to 12:30 PM | 7:30 AM to 12:30 PM | Yes |
| Address | 1/264, opposite to Sriram Garden, Lakshmi Nagar, Girigori Nagar, Manapakkam | No. 1/264, Lakshmi Nagar, Manapakkam to Kolapakkam Road, Manapakkam | Same place, worded differently |
| Rating | 4.9 from 78 reviews | 4.9 from 77 reviews | One review behind |
| Website | None | | **Missing from the listing** |

For the owner to decide:

- Add the website address to the Google listing.
- Pick one wording for the address and use it in both places.
- Confirm the pin is on the right building.

Nobody should edit the listing without the owner's approval. The review count is part of #13.

## Once #2, #5, #6, #7, #12 and #13 are live

A merged pull request isn't enough. Check the live address.

1. Open `/`, `/privacy`, `/robots.txt` and `/sitemap.xml`. All four should load, and the sitemap should list only the two pages, on the live address.
2. View the source of both pages. Each should have one canonical link pointing to itself.
3. Put `/` through the [Rich Results Test](https://search.google.com/test/rich-results). The name, address, phone and hours in the markup must match what the page shows.
4. In [Search Console](https://search.google.com/search-console), signed in with the account the owner chose, add a **URL prefix** property for `https://hybridzone2.vercel.app/`. A Domain property won't work, because we don't control the DNS for `vercel.app`.
5. Verify it with the HTML file or HTML tag method. The code has to stay on the site afterwards.
6. Under Sitemaps, submit `sitemap.xml`.
7. Run URL Inspection on `/` and `/privacy`, use Test live URL, then Request indexing.
8. Compare the Google listing with the site again, using the table above.

Google decides if and when a page appears. Nobody on the team can promise that.

## Results

| Date | Step | Result |
| --- | --- | --- |
| | Property verified | |
| | Sitemap submitted | |
| | `/` inspected | |
| | `/privacy` inspected | |

**Next review:** 1 February 2027, or the day after the issues above are live if that is sooner.
