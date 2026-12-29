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
- `content/guides/`: the in-depth copy for each page (`<service>.md`, `city-<town>.md`, `page-<name>.md`). `##` headings, paragraphs, `- lists`, `| a | b` tables, and `?? Question` with the answer on the next line, which joins the page's FAQs
- `content/images.json` and `public/images/`: photos (a service without a photo simply shows none)
- `build.mjs`: page templates and structured data

## Before launch

1. The lead database and its table are created automatically.
   Set the `RESEND_API_KEY` secret and verify the sending domain to turn on email alerts. Without it, leads are saved but nobody is notified.
2. Add `googleProfileUrl`, `googleMapsEmbedUrl` and `socialUrls`.
3. Add real customer reviews to `reviews`. Never make these up.
4. Confirm the photo licenses, or replace the stock photos with real job photos.
5. Deploy to Cloudflare by importing the repo (root directory `cajun-handyman`, deploy command `npx wrangler deploy`). The workers.dev test address is kept out of search results.

## SEO structure

- Homepage: primary category and city, "Handyman in Lafayette, LA". There is deliberately no
  separate Lafayette page, which would compete with it.
- Trade hubs, such as `/services/hvac`, follow secondary Google Business Profile categories.
- Specific services sit one level below and link up to their hub and across to siblings.
- City pages exist only where there is something local to say. Do not mass-produce more by swapping names.
- Every URL from the previous site is preserved, and `npm run check` enforces it.

## Photos

Every service, scene and homepage photo in `public/images` is AI-generated, except the Mason Ball portrait and the logo. They show general scenes, not completed jobs, so never caption them as finished work. Replace them with real job photos when available: add `name-480.webp`, `name-800.webp` and `name-1200.webp`, then point the entry in `content/images.json` at the new name.
