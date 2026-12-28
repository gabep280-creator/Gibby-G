# Cajun Handyman Solutions website

Static site with no dependencies. Needs Node 18 or newer.

```bash
npm run build     # writes dist/
npm run check     # links, titles, descriptions, headings, schema, old URLs
npm run preview   # http://localhost:4321
```

## Where things live

- `site.config.mjs`: phone, email, hours, license, form endpoint, Google profile links, reviews
- `content/services.mjs`: the 23 service pages
- `content/cities.mjs`: towns, zip codes and the 9 city pages
- `content/images.json` and `public/images/`: photos (a service without a photo simply shows none)
- `build.mjs`: page templates and structured data

## Before launch

1. Create the D1 database, put its id in `wrangler.jsonc`, then run `npx wrangler d1 migrations apply cajun-leads --remote`.
   Set the `RESEND_API_KEY` secret and verify the sending domain to turn on email alerts. Without it, leads are saved but nobody is notified.
2. Add `googleProfileUrl`, `googleMapsEmbedUrl` and `socialUrls`.
3. Add real customer reviews to `reviews`. Never make these up.
4. Confirm the photo licenses, or replace the stock photos with real job photos.
5. Deploy to Cloudflare from this folder with `npx wrangler deploy`. The workers.dev test address is kept out of search results.

## SEO structure

- Homepage: primary category and city, "Handyman in Lafayette, LA". There is deliberately no
  separate Lafayette page, which would compete with it.
- Trade hubs, such as `/services/hvac`, follow secondary Google Business Profile categories.
- Specific services sit one level below and link up to their hub and across to siblings.
- City pages exist only where there is something local to say. Do not mass-produce more by swapping names.
- Every URL from the previous site is preserved, and `npm run check` enforces it.
