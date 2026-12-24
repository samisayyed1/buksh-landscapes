// Tiny static-site builder: src/pages/**/*.html -> docs/
// Usage: node build.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, cpSync, rmSync, existsSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { createHash } from "node:crypto";
import { services } from "./src/data/services.mjs";
import { serviceMeta, serviceBody } from "./src/templates/service.mjs";
import { postPage, blogIndex } from "./src/templates/blog.mjs";
import { areaPage, areaHub } from "./src/templates/area.mjs";
import { areas, areaPages } from "./src/data/areas.mjs";

const SITE = {
  // Tracking from the current bukshlandscapes.com (Google Analytics 4 via Tag Manager + Search Console).
  // Only emitted on the production build (INDEXABLE=true) so preview traffic never pollutes the stats.
  gtm: "GTM-MNJZSM84",
  ga4: "G-EZW6T2ZCXV",
  gsc: "3OSe7jrJxmfzRvzdSbmrrGomz0pnyFAuPF5JiS1wJKw",
  // IndexNow (Bing, Copilot and others): public by design, proves we own the site when we announce changes.
  indexNow: "6f11f7b90f9613ab584aeb59cb2bf247",
  name: "Buksh Landscapes",
  url: (process.env.SITE_URL || "https://samisayyed1.github.io/buksh-landscapes/").replace(/\/?$/, "/"),
  // Keep false while this lives on a preview domain so it never competes with bukshlandscapes.com in search.
  indexable: process.env.INDEXABLE === "true",
  phone: "+17809408283",
  phoneDisplay: "780-940-8283",
  email: "info@bukshlandscapes.com",
};

const SRC = "src", OUT = "docs";
// Content hashes for cache-busting: a changed file gets a new URL, so phones never mix new HTML with stale CSS/JS.
const ver = (f) => createHash("sha1").update(readFileSync(join(SRC, f))).digest("hex").slice(0, 10);
const ASSET_V = { cssV: ver("assets/css/site.css"), jsV: ver("assets/js/site.js") };
const images = JSON.parse(readFileSync("images.json", "utf8"));
const layout = readFileSync(join(SRC, "layout.html"), "utf8");
const partials = Object.fromEntries(
  readdirSync(join(SRC, "partials")).map((f) => [f.replace(".html", ""), readFileSync(join(SRC, "partials", f), "utf8")])
);

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") ? [p] : [];
  });
}

const attr = (s, k) => (s.match(new RegExp(`${k}="([^"]*)"`)) || [])[1];

function img(args, root) {
  const name = attr(args, "name");
  const m = images[name];
  if (!m) throw new Error(`Unknown image: ${name}`);
  const sizes = attr(args, "sizes") || "100vw";
  const cls = attr(args, "class");
  const loading = attr(args, "loading") || "lazy";
  const alt = attr(args, "alt") ?? m.alt;
  const prio = attr(args, "priority") ? ' fetchpriority="high"' : "";
  const extra = attr(args, "extra") || "";
  const srcset = m.widths.map((w) => `${root}assets/img/${name}-${w}.webp ${w}w`).join(", ");
  const mid = m.widths[Math.min(1, m.widths.length - 1)];
  return `<img src="${root}assets/img/${name}-${mid}.webp" srcset="${srcset}" sizes="${sizes}" width="${m.w}" height="${m.h}" alt="${alt.replace(/"/g, "&quot;")}" loading="${loading}" decoding="async"${prio}${cls ? ` class="${cls}"` : ""}${extra ? " " + extra : ""}>`;
}

function render(tpl, vars, root) {
  let out = tpl;
  // partials first (they may contain tokens)
  out = out.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, n) => {
    if (!partials[n]) throw new Error(`Missing partial ${n}`);
    return partials[n];
  });
  out = out.replace(/\{\{img ([^}]*)\}\}/g, (_, a) => img(a, root));
  out = out.replace(/\{\{film ([\w-]+)\}\}/g, (_, id) => filmCard(id, root, "(min-width: 1360px) 1280px, 100vw") + filmSchema([id]));
  out = out.replace(/\{\{srcset ([\w-]+)\}\}/g, (_, n) => images[n].widths.map((w) => `${root}assets/img/${n}-${w}.webp ${w}w`).join(", "));
  out = out.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
  return out;
}

const POSTS = JSON.parse(readFileSync(join(SRC, "data", "posts.json"), "utf8"));
const reviews = JSON.parse(readFileSync(join(SRC, "data", "reviews.json"), "utf8"));
const G_LOGO = `<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>`;
const stars = (n) => `<span class="stars" aria-label="${n} out of 5 stars">${[1, 2, 3, 4, 5].map((i) => `<svg class="i${i <= Math.round(n) ? " on" : ""}" aria-hidden="true"><use href="#i-star"/></svg>`).join("")}</span>`;
const escH = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
function reviewsVars() {
  const url = escH(reviews.profileUrl);
  const write = reviews.writeReviewUrl ? escH(reviews.writeReviewUrl) : url;
  const badge = reviews.rating
    ? `<a class="rev-badge" href="${url}" target="_blank" rel="noopener">${G_LOGO}<span><b>${Number(reviews.rating).toFixed(1)}</b>${stars(reviews.rating)}<small>${reviews.count ? `${reviews.count} Google reviews` : "Google reviews"} · Read all</small></span></a>`
    : `<a class="rev-badge" href="${url}" target="_blank" rel="noopener">${G_LOGO}<span><b class="rev-badge-t">Google reviews</b><small>Read what clients say</small></span></a>`;
  const body = reviews.reviews.length
    ? `<ul class="rev-list">${reviews.reviews.map((r, i) => `<li class="rev-card reveal" data-e="${(i % 3) * 30}">${stars(r.rating || 5)}<blockquote><p>${escH(r.text)}</p></blockquote><p class="rev-by"><b>${escH(r.name)}</b>${r.when ? `<span>${escH(r.when)}</span>` : ""}${G_LOGO}</p></li>`).join("")}</ul>
    <div class="rev-actions"><a class="btn btn-dark" href="${url}" target="_blank" rel="noopener">Read all reviews on Google <svg class="i"><use href="#i-arrow"/></svg></a><a class="btn btn-ghost" href="${write}" target="_blank" rel="noopener">Leave a review</a></div>`
    : reviews.rating
    ? `<div class="rev-score">
      <div class="rev-score-main">${G_LOGO}<span class="rev-big">${Number(reviews.rating).toFixed(1)}</span><span class="rev-score-side">${stars(reviews.rating)}<small>Average from <b>${reviews.count}</b> Google reviews</small></span></div>
      <div class="rev-score-copy"><p>Our clients rate us ${Number(reviews.rating).toFixed(1)} out of 5 on Google. Read what they say in their own words on our Business Profile.</p>${(reviews.themes || []).length ? `<p class="rev-themes-k">Mentioned in our Google reviews</p><ul class="rev-themes">${reviews.themes.map((t) => `<li>${escH(t)}</li>`).join("")}</ul>` : ""}
      <div class="rev-actions"><a class="btn btn-dark" href="${url}" target="_blank" rel="noopener">Read all ${reviews.count} reviews <svg class="i"><use href="#i-arrow"/></svg></a><a class="btn btn-ghost" href="${write}" target="_blank" rel="noopener">Leave a review</a></div></div>
    </div>`
    : `<div class="rev-empty">${G_LOGO}<p>Our clients' reviews live on our Google Business Profile. Have a read, and if we've built for you, we'd love to hear how it's holding up.</p><div class="rev-actions"><a class="btn btn-dark" href="${url}" target="_blank" rel="noopener">Read our Google reviews <svg class="i"><use href="#i-arrow"/></svg></a><a class="btn btn-ghost" href="${write}" target="_blank" rel="noopener">Leave a review</a></div></div>`;
  // the big rating panel already shows the score, so skip the small header badge there
  return { reviewsBadge: reviews.rating && !reviews.reviews.length ? "" : badge, reviewsBody: body };
}
const REVIEWS = reviewsVars();

function serviceCards(group, root) {
  return services.filter((s) => s.group === group).map((s, i) => `<a class="svc rise3d" data-e="${(i % 3) * 30}" data-tilt href="${root}services/${s.slug}/">${img(`name="${s.photos[0]}" sizes="(min-width: 1000px) 33vw, (min-width: 700px) 50vw, 100vw"`, root)}<span class="svc-go"><svg class="i"><use href="#i-arrow"/></svg></span><span class="svc-body"><h3>${s.name}</h3><p>${s.card}</p></span></a>`).join("\n");
}
function navServices(root) {
  const col = (g) => services.filter((s) => s.group === g).map((s) => `<li><a href="${root}services/${s.slug}/">${s.name}</a></li>`).join("");
  const navAreas = `<li><a href="${root}service-areas/">All areas &amp; local rules</a></li>` + areaPages.map((a) => `<li><a href="${root}service-areas/${a.slug}/">${a.name}</a></li>`).join("");
  return { navRes: col("residential"), navCom: col("commercial"), navAreas };
}

/* Drone films: the homepage stage (short looping clips) and single cards that open the full film. */
const FILMS = JSON.parse(readFileSync(join(SRC, "data", "films.json"), "utf8"));
const ico = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
function filmSchema(ids) {
  const list = FILMS.films.filter((f) => ids.includes(f.id)).map((f) => ({
    "@type": "VideoObject", name: `${f.title} | Buksh Landscapes`, description: f.text, uploadDate: FILMS.uploadDate, duration: f.iso,
    thumbnailUrl: `${SITE.url}assets/img/film-${f.id}-1280.webp`, contentUrl: `${SITE.url}assets/video/${f.id}-full.mp4`,
  }));
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": list })}</script>`;
}
function filmStage(root) {
  const v = `${root}assets/video/`;
  const layers = FILMS.films.map((f, i) => `<div class="film${i ? "" : " is-on"}" data-film-layer data-src="${v}${f.id}.mp4" data-src-m="${v}${f.id}-m.mp4"><picture><source media="(max-width: 699px)" srcset="${images[`film-${f.id}-portrait`].widths.map((w) => `${root}assets/img/film-${f.id}-portrait-${w}.webp ${w}w`).join(", ")}" sizes="100vw">${img(`name="film-${f.id}" sizes="(min-width: 1360px) 1280px, 100vw"`, root)}</picture><video muted playsinline preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video></div>`).join("\n");
  const info = FILMS.films.map((f, i) => `<div class="film-info${i ? "" : " is-on"}" data-film-info${i ? " inert" : ""}><h3>${escH(f.title)}</h3><p>${escH(f.text)}</p><a class="btn btn-gold film-watch" href="${v}${f.id}-full.mp4" data-film="${escH(f.title)}">${ico("play")} Watch the film <span class="film-len">${f.length}</span></a></div>`).join("\n");
  const tabs = FILMS.films.map((f, i) => `<button type="button" data-film-tab aria-pressed="${i ? "false" : "true"}"><span>${escH(f.tab)}</span><i class="film-bar"><b></b></i></button>`).join("");
  return `<div class="films-stage" data-films>
<div class="films-screen">
${layers}
<button class="film-toggle" type="button" data-film-toggle aria-label="Pause clips" hidden>${ico("pause")}${ico("play")}</button>
</div>
<div class="film-infos">
${info}
</div>
<div class="film-tabs" role="group" aria-label="Choose a project film">${tabs}</div>
</div>
${filmSchema(FILMS.films.map((f) => f.id))}`;
}
function filmCard(id, root, sizes) {
  const f = FILMS.films.find((x) => x.id === id);
  if (!f) throw new Error(`Unknown film: ${id}`);
  return `<a class="film-card" href="${root}assets/video/${f.id}-full.mp4" data-film="${escH(f.title)}">${img(`name="film-${f.id}" sizes="${sizes}"`, root)}<span class="film-play">${ico("play")}</span><span class="film-card-b"><b>${escH(f.title)}</b><small>Drone film · ${f.length}</small></span></a>`;
}

function galleryItems(root) {
  const labels = { patios: "Patios &amp; paving", decks: "Decks &amp; fences", turf: "Artificial turf", walls: "Retaining walls", builds: "Complete landscaping", lighting: "Landscape lighting", lawns: "Sod &amp; planting", commercial: "Commercial &amp; snow" };
  return Object.entries(images)
    .filter(([, m]) => m.cat !== "none")
    .map(([n, m]) => {
      const big = m.widths[m.widths.length - 1];
      return `<li class="g-item" data-cat="${m.cat}"><button class="g-btn" type="button" data-full="${root}assets/img/${n}-${big}.webp" data-caption="${m.alt.replace(/"/g, "&quot;")}" aria-label="Open photo: ${m.alt.replace(/"/g, "&quot;")}">${img(`name="${n}" sizes="(min-width: 1000px) 33vw, (min-width: 600px) 50vw, 100vw"`, root)}<span class="g-tag">${labels[m.cat]}</span></button></li>`;
    })
    .join("\n");
}

if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(SRC, "assets"), join(OUT, "assets"), { recursive: true });
cpSync(join(SRC, "assets", "favicon-32.png"), join(OUT, "favicon.ico"));
writeFileSync(join(OUT, ".nojekyll"), "");

const pages = [
  ...walk(join(SRC, "pages")).map((file) => {
    const raw = readFileSync(file, "utf8");
    const fm = raw.match(/^<!--\s*(\{[\s\S]*?\})\s*-->/);
    return { rel: relative(join(SRC, "pages"), file), meta: fm ? JSON.parse(fm[1]) : {}, body: fm ? raw.slice(fm[0].length) : raw };
  }),
  ...services.map((s) => ({ rel: `services/${s.slug}/index.html`, meta: serviceMeta(s), body: serviceBody(s, images, SITE.url) })),
  ...POSTS.map((p) => postPage(p, SITE.url)),
  blogIndex(POSTS),
  areaHub(SITE.url),
  ...areaPages.map((a) => areaPage(a, SITE.url)),
];
const sitemap = [];

/* Structured data: one connected graph per page. The business always has the same @id, whichever page describes it. */
const LIVE = "https://bukshlandscapes.com/";
const BIZ = `${LIVE}#business`;
const cities = areas.map((a) => ({ "@type": "City", name: a.name, containedInPlace: { "@type": "AdministrativeArea", name: "Alberta" } }));
const business = {
  "@type": ["LocalBusiness", "HomeAndConstructionBusiness"], "@id": BIZ,
  name: "Buksh Landscapes Ltd", alternateName: "Buksh Landscapes", url: LIVE,
  logo: `${SITE.url}assets/img/logo-360.png`, image: [`${SITE.url}assets/og-image.jpg`, `${SITE.url}assets/og/aerial-modern-build.jpg`, `${SITE.url}assets/og/deck-patio-close.jpg`],
  telephone: "+1-780-940-8283", email: SITE.email, foundingDate: "2018",
  description: "Family-owned Edmonton landscaping company: paver patios, decks and fences, artificial turf, grading, sod, retaining walls, lighting, commercial lawn maintenance and snow removal.",
  address: { "@type": "PostalAddress", addressLocality: "Edmonton", addressRegion: "AB", postalCode: "T5Y 3Y3", addressCountry: "CA" },
  areaServed: cities,
  openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "08:00", closes: "17:00" }],
  contactPoint: { "@type": "ContactPoint", telephone: "+1-780-940-8283", email: SITE.email, contactType: "customer service", areaServed: "CA-AB", availableLanguage: "English" },
  hasMap: reviews.profileUrl,
  sameAs: ["https://www.instagram.com/bukshlandscapes/", "https://www.facebook.com/share/14XVCEtjzsB/", "https://www.bbb.org/ca/ab/edmonton/profile/landscape-contractors/buksh-landscapes-ltd-0017-225869", reviews.profileUrl],
  knowsAbout: services.map((s) => s.name),
  hasOfferCatalog: { "@type": "OfferCatalog", name: "Landscaping services", itemListElement: services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.name, url: `${SITE.url}services/${s.slug}/` } })) },
};
function pageGraph(pathUrl, meta, body, image, modified) {
  const url = SITE.url + pathUrl;
  const page = { "@type": pathUrl === "about-us/" ? "AboutPage" : pathUrl === "contact-us/" ? "ContactPage" : ["gallery/", "blog/", "services/", "service-areas/"].includes(pathUrl) ? "CollectionPage" : "WebPage",
    "@id": `${url}#page`, url, name: meta.title, description: meta.description, inLanguage: "en-CA", isPartOf: { "@id": `${LIVE}#site` }, about: { "@id": BIZ }, primaryImageOfPage: { "@type": "ImageObject", url: image }, dateModified: modified };
  const graph = [business, { "@type": "WebSite", "@id": `${LIVE}#site`, url: LIVE, name: "Buksh Landscapes", inLanguage: "en-CA", publisher: { "@id": BIZ } }, page];
  if (pathUrl && !body.includes('"BreadcrumbList"')) {
    const last = body.match(/<p class="crumbs">[\s\S]*?<span>([^<\/]+)<\/span><\/p>/)?.[1].replace(/&amp;/g, "&") || meta.title.split(" | ")[0];
    const trail = [["Home", ""], ...(meta.crumbs || [[last]])];
    graph.push({ "@type": "BreadcrumbList", itemListElement: trail.map(([name, to], i) => ({ "@type": "ListItem", position: i + 1, name, item: to === undefined ? url : SITE.url + to })) });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

/* Honest <lastmod>: a page's date only moves when its own words change (kept in src/data/lastmod.json). */
const LASTMOD = join(SRC, "data", "lastmod.json");
const seen = existsSync(LASTMOD) ? JSON.parse(readFileSync(LASTMOD, "utf8")) : {};
const today = new Date().toLocaleDateString("en-CA");
const dates = {};
function lastmod(pathUrl, meta, html) {
  const words = html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const hash = createHash("sha1").update(`${meta.title}|${meta.description}|${words}`).digest("hex").slice(0, 12);
  const old = seen[pathUrl || "/"];
  return (dates[pathUrl || "/"] = old?.hash === hash ? old : { hash, date: today }).date;
}
const og = (name) => (name && existsSync(join(SRC, "assets", "og", `${name}.jpg`)) ? `${SITE.url}assets/og/${name}.jpg` : `${SITE.url}assets/og-image.jpg`);

for (const { rel, meta, body } of pages) {
  const depth = rel.split(/[\\/]/).length - 1;
  const root = meta.absRoot ? new URL(SITE.url).pathname : depth ? "../".repeat(depth) : "./";
  const pathUrl = rel.replace(/index\.html$/, "");
  const vars = {
    ...SITE,
    ...ASSET_V,
    root,
    title: escH(meta.title || SITE.name).replace(/&amp;(amp;|#)/g, "&$1"),
    description: escH(meta.description || "").replace(/&amp;(amp;|#)/g, "&$1"),
    canonical: SITE.url + pathUrl,
    ogImage: pathUrl ? og(meta.hero) : SITE.url + "assets/og-image.jpg",
    ogType: meta.ogType || "website",
    robots: SITE.indexable ? "index,follow" : "noindex,follow",
    bodyClass: meta.bodyClass || "",
    nav: meta.nav || "",
    year: String(new Date().getFullYear()),
    gallery: galleryItems(root),
    photoCount: String(Object.values(images).filter((m) => m.cat !== "none").length),
    ...Object.fromEntries(["all", "patios", "decks", "turf", "walls", "builds", "lighting", "lawns", "commercial"].map((c) => [`gc_${c}`, String(Object.values(images).filter((m) => m.cat !== "none" && (c === "all" || m.cat === c)).length)])),
    preload: meta.hero
      ? (meta.heroMobile
          ? `<link rel="preload" as="image" media="(max-width: 699px)" imagesrcset="${images[meta.heroMobile].widths.map((w) => `${root}assets/img/${meta.heroMobile}-${w}.webp ${w}w`).join(", ")}" imagesizes="100vw" fetchpriority="high">\n<link rel="preload" as="image" media="(min-width: 700px)" imagesrcset="${images[meta.hero].widths.map((w) => `${root}assets/img/${meta.hero}-${w}.webp ${w}w`).join(", ")}" imagesizes="100vw" fetchpriority="high">`
          : `<link rel="preload" as="image" imagesrcset="${images[meta.hero].widths.map((w) => `${root}assets/img/${meta.hero}-${w}.webp ${w}w`).join(", ")}" imagesizes="100vw" fetchpriority="high">`)
      : "",
    ...REVIEWS,
    filmStage: filmStage(root),
    filmCards: FILMS.films.map((f) => filmCard(f.id, root, "(min-width: 900px) 33vw, 100vw")).join("\n") + filmSchema(FILMS.films.map((f) => f.id)),
    ...navServices(root),
    svcRes: serviceCards("residential", root),
    svcCom: serviceCards("commercial", root),
    tracking: SITE.indexable
      ? `<meta name="google-site-verification" content="${SITE.gsc}">\n<script async src="https://www.googletagmanager.com/gtag/js?id=${SITE.ga4}"></script>\n<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${SITE.ga4}');</script>\n<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${SITE.gtm}');</script>`
      : "",
    trackingBody: SITE.indexable ? `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${SITE.gtm}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>` : "",
  };
  vars.content = render(body, vars, root);
  if (!meta.description) { console.error(`! ${rel}: no description`); process.exitCode = 1; }
  const modified = lastmod(pathUrl, meta, vars.content);
  vars.graph = pageGraph(pathUrl, meta, body, vars.ogImage, modified);
  let html = render(layout, vars, root);
  html = html.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
  // mark active nav
  if (meta.nav) html = html.replace(new RegExp(`data-nav="${meta.nav}"`, "g"), `data-nav="${meta.nav}" aria-current="page"`);
  const outFile = join(OUT, rel);
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, html);
  if (!rel.startsWith("404")) {
    // each photo once, at its largest size, on the page that shows it
    const pics = [...new Set([...vars.content.matchAll(/<img\b[^>]*?\bsrcset="([^"]+)"[^>]*?\balt="[^"]/g)].map((m) => m[1].split(", ").pop().split(" ")[0].replace(/^(?:\.\.?\/)+/, SITE.url)))];
    sitemap.push({ url: SITE.url + pathUrl, modified, pics });
  }
  const left = html.match(/\{\{[^}]+\}\}/g);
  if (left) { console.error(`! ${rel}: unresolved tokens ${[...new Set(left)].join(" ")}`); process.exitCode = 1; }
}
writeFileSync(join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${sitemap.sort((a, b) => a.url.localeCompare(b.url)).map((p) => `  <url><loc>${p.url}</loc><lastmod>${p.modified}</lastmod>${p.pics.map((i) => `<image:image><image:loc>${i}</image:loc></image:image>`).join("")}</url>`).join("\n")}
</urlset>
`);
writeFileSync(LASTMOD, JSON.stringify(Object.fromEntries(Object.entries(dates).sort()), null, 1) + "\n");
writeFileSync(join(OUT, "robots.txt"), SITE.indexable ? `# Everyone is welcome, including AI search assistants (ChatGPT, Claude, Perplexity, Copilot, Gemini).\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE.url}sitemap.xml\n` : `User-agent: *\nAllow: /\n`);
if (SITE.indexable) writeFileSync(join(OUT, `${SITE.indexNow}.txt`), SITE.indexNow);
// Plain-text summary for AI assistants that look for one. Google ignores it; it costs nothing.
writeFileSync(join(OUT, "llms.txt"), `# Buksh Landscapes Ltd

> Family-owned landscaping company in Edmonton, Alberta, in business since 2018. Residential landscape construction, commercial lawn maintenance and commercial snow removal. Free on-site estimates.

- Phone: ${SITE.phoneDisplay} (8 am to 5 pm, 7 days a week)
- Email: ${SITE.email}
- Areas served: ${areas.map((a) => a.name).join(", ")} and surrounding communities
- Warranty: 2 years on hardscape workmanship, 1 year on turf and plants
- Google rating: ${reviews.rating} from ${reviews.count} reviews (${reviews.profileUrl})

## Services
${services.map((s) => `- [${s.name}](${SITE.url}services/${s.slug}/): ${s.description}`).join("\n")}

## Service areas and local rules
- [Lot grading, deck and fence rules compared by city](${SITE.url}service-areas/)
${areaPages.map((a) => `- [${a.name}](${SITE.url}service-areas/${a.slug}/): ${a.description}`).join("\n")}

## Guides
${POSTS.map((p) => `- [${p.title}](${SITE.url}${p.slug}/): ${p.description}`).join("\n")}

## More
- [Contact and free estimate](${SITE.url}contact-us/)
- [Project gallery](${SITE.url}gallery/)
- [FAQ](${SITE.url}faq/)
- [Watering guide](${SITE.url}watering-info/)
`);
// 301 redirects for old bukshlandscapes.com URLs that no longer exist as pages.
// Netlify and Cloudflare Pages read this file; GitHub Pages ignores it (preview only).
cpSync("redirects.txt", join(OUT, "_redirects"));
// Same rules as an Apache .htaccess for cPanel hosting (HostGator).
{
  const rx = (s) => s.replace(/^\//, "").replace(/[.+?()[\]{}|^$\\]/g, "\\$&");
  const rules = readFileSync("redirects.txt", "utf8").split("\n")
    .map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split(/\s+/))
    .map(([from, to, code]) => {
      const pat = from.endsWith("/*") ? `^${rx(from.slice(0, -1))}.*$` : `^${rx(from)}$`;
      return `RewriteRule ${pat} ${to} [R=${code || 301},L,NE]`;
    });
  writeFileSync(join(OUT, ".htaccess"), `# Generated by build.mjs from redirects.txt. Apache / cPanel.
Options -Indexes
DirectoryIndex index.html
ErrorDocument 404 /404.html

RewriteEngine On
# Certificate renewal checks must stay reachable as they are
RewriteRule ^\\.well-known/ - [L]
# Always https (certificate active since 2026-12-25)
RewriteCond %{HTTPS} off
RewriteRule ^ https://bukshlandscapes.com%{REQUEST_URI} [R=301,L,NE]
RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]
RewriteRule ^ %{REQUEST_SCHEME}://%1%{REQUEST_URI} [R=301,L,NE]

# Old WordPress share links (?share=twitter&nb=1) that Google still visits -> the clean page
RewriteCond %{QUERY_STRING} (^|&)share= [NC]
RewriteRule ^(.*)$ https://bukshlandscapes.com%{REQUEST_URI} [R=301,L,NE,QSD]
# Old gallery attachment pages, e.g. /gallery/slider-4-1260x945/
RewriteCond %{THE_REQUEST} \\s/gallery/[^?\\s]
RewriteRule ^gallery/.+$ /gallery/ [R=301,L]

# Old WordPress URLs -> new pages (keeps Google rankings)
${rules.join("\n")}

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript image/svg+xml application/xml text/plain
</IfModule>
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType text/css "access plus 1 year"
  ExpiresByType application/javascript "access plus 1 year"
  ExpiresByType image/webp "access plus 30 days"
  ExpiresByType video/mp4 "access plus 30 days"
  ExpiresByType image/jpeg "access plus 30 days"
  ExpiresByType image/png "access plus 30 days"
  ExpiresByType image/svg+xml "access plus 30 days"
  AddType font/woff2 .woff2
  ExpiresByType font/woff2 "access plus 1 year"
</IfModule>
`);
}
console.log(`Built ${pages.length} pages -> ${OUT}/`);
