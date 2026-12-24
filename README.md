# Buksh Landscapes website

Static site for Buksh Landscapes (Edmonton). No framework, no dependencies: plain HTML, CSS and JS, built by a ~150-line Node script and served from `docs/` on GitHub Pages.

## Edit and rebuild

```bash
node build.mjs          # src/ -> docs/
cd docs && python3 -m http.server 8765   # preview at http://localhost:8765
```

- Pages: `src/pages/**/index.html` (front-matter JSON comment at the top sets title, description, hero image)
- Shared shell: `src/layout.html`, partials in `src/partials/` (`{{> quote}}` is the 3-step quote form)
- Styles: `src/assets/css/site.css` · Behaviour + scroll engine: `src/assets/js/site.js`
- Images: `src/assets/img/*-{480,960,1600}.webp`, listed in `images.json` (name, category, alt text). Use `{{img name="patio-sunset" sizes="50vw"}}` in pages; the gallery page is generated from `images.json`.

## Before going live on bukshlandscapes.com

1. **Host on Netlify or Cloudflare Pages, not GitHub Pages.** The build writes `docs/_redirects` (from `redirects.txt`) with 301 redirects for every old WordPress URL that no longer exists. GitHub Pages ignores that file; Netlify and Cloudflare Pages honour it. Publish directory: `docs`. Build command: `SITE_URL=https://bukshlandscapes.com/ INDEXABLE=true node build.mjs`.
2. **URLs are preserved.** All 14 original service pages (Decks & fences is new), `/about-us/`, `/contact-us/`, `/gallery/`, `/faq/`, `/reviews/`, `/watering-info/`, `/privacy-policy/`, `/terms-conditions/`, `/blog/` and all 14 blog posts keep their exact old addresses. Everything else from the old sitemaps is in `redirects.txt`.
3. **Tracking.** The production build (`INDEXABLE=true`) adds the existing Google Analytics 4 (`G-EZW6T2ZCXV`), Tag Manager (`GTM-MNJZSM84`) and Search Console verification tag, exactly as the old site loads them. Preview builds leave them out. After launch, submit `https://bukshlandscapes.com/sitemap.xml` in Search Console.
4. **Quote form delivery + photo uploads.** By default the form opens the visitor's email app pre-filled (photos must be attached by hand). Set `FORM_ENDPOINT` at the top of `src/assets/js/site.js` to a form backend that accepts file uploads (e.g. Formspree paid plan, Web3Forms Pro, or FormSubmit) and the request, including up to 5 yard photos, is sent directly.
5. **Google reviews.** `src/data/reviews.json` holds the live Google rating (4.9 from 73 reviews, checked 23 Dec 2026), the owner's Business Profile link and a direct "leave a review" link. Update the numbers now and then. Paste reviews word for word into `reviews` and the rating panel switches to review cards automatically.
6. **Facts to confirm with the owner:** BBB A+ rating, "since 2017", 20+ years combined experience, typical base depths in the patio cross-section.

## Content

- Service pages: `src/data/services.mjs` (one entry per page) rendered by `src/templates/service.mjs`.
- Blog posts: `src/data/posts.json`, ported from the old WordPress blog, rendered by `src/templates/blog.mjs`.
- Gallery categories come from `cat` in `images.json`: patios, decks (decks & fences), turf, walls, builds (complete landscaping), lighting, lawns (sod & planting), commercial.

## Photo credits

Every photo on the site is Buksh's own work (no stock images). The homepage hero is a 5-photo slideshow of recent projects (the 2026 drone and ground shots the owner sent, plus the lit acreage driveway), each with art-directed portrait crops for phones (`*-portrait`) and a project label. Older photos were re-encoded from the full-size originals in the old WordPress media library.

## Colour-scheme preview

Add `?palette=charcoal`, `?palette=copper` or `?palette=slate` to any URL to preview an alternative colour scheme, with a small switcher at the bottom of the screen (it stays on while you browse; `?palette=` turns it off). Regular visitors never see it. The schemes are token overrides at the end of `site.css`; to adopt one, copy its values into `:root`.

## Motion

Scroll-linked 3D (depth-zoom hero, pinned exploded patio cross-section, curved photo wall, 3D card rise, perspective text) runs from one passive scroll listener + one `requestAnimationFrame`, writing CSS custom properties only for on-screen elements. The patio cross-section follows scroll through a critically damped spring with smootherstep easing and overlapping layer drops, so wheel ticks and uneven touch events come out as one continuous glide. Rotations are capped at roughly 15° and zoom deltas at roughly 0.2. `prefers-reduced-motion` turns all of it off. On phones the photo wall becomes a native swipe carousel.

## Drone films

- Text and lengths: `src/data/films.json`. Files: `src/assets/video/<id>.mp4` (short wide clip), `<id>-m.mp4` (short phone crop, 4:5) and `<id>-full.mp4` (the film opened by "Watch the film"). Stills: `film-<id>` and `film-<id>-portrait` in `images.json`.
- `{{> films}}` is the homepage section, `{{film <id>}}` is a single card, `{{filmCards}}` is all three. A service page gets a card by adding `film: "<id>"` in `src/data/services.mjs`.
- All films are silent. The originals carry music we have no licence record for.
- Shots showing a client's house number, licence plate, street sign or a neighbour were cropped or cut. Keep it that way when adding footage.

## Quote form

- `server/form.php` emails each request (with up to 5 photos) to info@bukshlandscapes.com. It is not part of `docs/`: it sits beside `index.html` in the Buksh folder on HostGator, so keep it when re-uploading the site there.
- The page posts to `/form.php` on bukshlandscapes.com, and to the live domain from anywhere else. Allowed sites are listed in `ORIGINS`.
- Email for the domain is hosted by Google, so cPanel > Email Routing for bukshlandscapes.com must be "Remote Mail Exchanger". On "Local", requests bounce on the server.
- If sending fails the visitor sees the phone number, a button that opens their email app with the request filled in, and a copy button.

## SEO

- `src/data/areas.mjs` holds the service-area pages and the city rules table. The rules came from each municipality's website in December 2026. Re-check them every spring and update `CHECKED`.
- `src/data/lastmod.json` is written by the build. A page's sitemap date moves only when its own text changes, so commit it with the change.
- `src/assets/og/<hero>.jpg` (1200x630) is the share image for pages using that hero photo. Missing ones fall back to `og-image.jpg`.
- After publishing, tell Bing and Copilot which pages changed through IndexNow. The key is `SITE.indexNow` in `build.mjs`, and the build writes the matching key file.
