// Service-area hub (/service-areas/) with the region's rules side by side, and one page per town.
import { services } from "../data/services.mjs";
import { areas, areaPages, CHECKED } from "../data/areas.mjs";

const esc = (s) => String(s).replace(/&(?!amp;|#)/g, "&amp;").replace(/"/g, "&quot;");
const bySlug = Object.fromEntries(services.map((s) => [s.slug, s]));
const arrow = `<svg class="i"><use href="#i-arrow"/></svg>`;
const ext = ([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const faqHtml = (faqs) => faqs.map(([q, a]) => `<details><summary>${q}<svg class="i"><use href="#i-plus"/></svg></summary><div class="ans"><p>${a}</p></div></details>`).join("\n");
const faqLd = (faqs) => ({ "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
const hero = (img, crumbs, h1, lede) => `<section class="page-hero" data-p="exit">
  <div class="ph-media">{{img name="${img}" sizes="100vw" loading="eager" priority="1"}}</div>
  <div class="wrap">
    <p class="crumbs">${crumbs}</p>
    <h1 class="h1" style="max-width:16ch">${h1}</h1>
    <p class="lede">${lede}</p>
    <div class="hero-actions"><a class="btn btn-gold btn-lg" href="{{root}}contact-us/#quote">Request a free estimate ${arrow}</a><a class="btn btn-ghost-light btn-lg" href="tel:{{phone}}"><svg class="i"><use href="#i-phone"/></svg> {{phoneDisplay}}</a></div>
  </div>
</section>`;
const towns = (skip) => `<ul class="sv-area-list">${skip ? `<li><a href="{{root}}service-areas/">Compare all areas</a></li>` : ""}${areaPages.filter((a) => a.slug !== skip).map((a) => `<li><a href="{{root}}service-areas/${a.slug}/">${a.name}</a></li>`).join("")}</ul>`;

export function areaPage(a, siteUrl) {
  const url = `${siteUrl}service-areas/${a.slug}/`;
  const schema = { "@context": "https://schema.org", "@graph": [
    { "@type": "Service", name: `Landscaping in ${a.name}`, serviceType: "Landscaping", description: a.description, provider: { "@id": "https://bukshlandscapes.com/#business" }, areaServed: { "@type": "City", name: a.name, containedInPlace: { "@type": "AdministrativeArea", name: "Alberta" } }, url },
    { "@type": "BreadcrumbList", itemListElement: [["Home", siteUrl], ["Service areas", `${siteUrl}service-areas/`], [a.name, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
    faqLd(a.faqs),
  ] };
  const rules = [["Final grade certificate", `<b>${a.cert}.</b> ${a.certNote}`], ["Deadline", a.deadline], ["Deck permits", a.deck], ["Fence height", `${a.fenceBack} in back and side yards, ${a.fenceFront} in front.${a.fenceNote ? ` ${a.fenceNote}` : ""}`], ["Retaining walls", a.wall], ...(a.extra || [])];
  const cards = a.services.map((x) => bySlug[x]).map((s) => `<a class="svc rise3d" data-tilt href="{{root}}services/${s.slug}/">{{img name="${s.photos[0]}" sizes="(min-width: 1000px) 33vw, (min-width: 700px) 50vw, 100vw"}}<span class="svc-go">${arrow}</span><span class="svc-body"><h3>${s.name}</h3><p>${s.card}</p></span></a>`).join("\n");
  return {
    rel: `service-areas/${a.slug}/index.html`,
    meta: { title: a.title, description: a.description, hero: a.hero },
    body: `<script type="application/ld+json">${JSON.stringify(schema)}</script>
${hero(a.hero, `<a href="{{root}}">Home</a><span>/</span><a href="{{root}}service-areas/">Service areas</a><span>/</span><span>${a.name}</span>`, `Landscaping in ${a.name}`, a.lede)}

<section class="section sv-intro" aria-labelledby="ar-h">
  <div class="wrap ar-grid">
    <div class="sv-copy reveal" data-e="0">
      <span class="kicker">Building in ${a.name}</span>
      <h2 class="h2" id="ar-h">${a.introH}</h2>
      ${a.intro.map((p) => `<p>${p}</p>`).join("\n      ")}
    </div>
    <aside class="ar-rules reveal" data-e="40" aria-labelledby="ar-rules-h">
      <h2 class="ar-rules-h" id="ar-rules-h">${a.name} yard rules at a glance</h2>
      <dl>${rules.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
      <p class="ar-src">Checked ${CHECKED} against what the ${a.authority} publishes: ${a.sources.map(ext).join(", ")}. Rules change and some lots have their own, so confirm yours at <a href="tel:+1${a.phone.replace(/\D/g, "")}">${a.phone}</a> before you build.</p>
    </aside>
  </div>
</section>

<section class="section sv-related" aria-labelledby="ar-svc-h">
  <div class="wrap">
    <div class="section-head"><span class="kicker">Services</span><h2 class="h2" id="ar-svc-h">What we build in ${a.name}.</h2></div>
    <div class="svc-grid hub-grid">
${cards}
    </div>
    <p class="ar-all"><a class="link-arrow" href="{{root}}services/">See every service ${arrow}</a></p>
  </div>
</section>

{{> why}}

<section class="section faq" aria-labelledby="ar-faq-h">
  <div class="wrap faq-grid">
    <div class="faq-side">
      <span class="kicker">${a.name} questions</span>
      <h2 class="h2" id="ar-faq-h" style="margin-top:16px">Before you dig.</h2>
      <p class="lede" style="margin-top:16px">Not sure about your lot? Call <a href="tel:{{phone}}">{{phoneDisplay}}</a>, 8 am to 5 pm, 7 days a week.</p>
    </div>
    <div>
${faqHtml(a.faqs)}
    </div>
  </div>
</section>

<section class="sv-areas" aria-labelledby="ar-oth-h">
  <div class="wrap sv-areas-in">
    <h2 class="sv-areas-h" id="ar-oth-h"><svg class="i"><use href="#i-pin"/></svg>Other areas we serve</h2>
    ${towns(a.slug)}
  </div>
</section>
{{> quote}}`,
  };
}

const HUB_FAQS = [
  ["Which Edmonton-area municipalities require a final grade certificate?", "Edmonton, Strathcona County (Sherwood Park), Spruce Grove, Leduc (new homes) and Fort Saskatchewan all ask for one, prepared by a surveyor. St. Albert doesn't require a final lot grade certificate or inspect final grade."],
  ["How long do I have to complete final grading?", "In Edmonton, within 12 months of rough grade approval or 30 months of the building permit. In Strathcona County, within one year of rough grade approval. In Fort Saskatchewan, topsoil has to be down within one year of rough grade approval. Ask your city for the date on your own lot."],
  ["How high can a deck be without a permit?", "About 0.6 metres, or 2 feet, is the line in every municipality on this page. Edmonton looks at development permits separately and generally allows back-yard decks up to 1.2 metres without one. Covered decks and front-yard decks have extra rules."],
  ["How tall can a fence be?", "In back and side yards: 2.0 metres in Edmonton, St. Albert, Sherwood Park and Spruce Grove, 1.85 metres in Fort Saskatchewan and 1.8 metres in Leduc. Front yards are between about 0.9 and 1.3 metres. Corner lots often have lower limits."],
];

export function areaHub(siteUrl) {
  const url = `${siteUrl}service-areas/`;
  const schema = { "@context": "https://schema.org", "@graph": [faqLd(HUB_FAQS)] };
  const name = (a) => (a.home ? a.name : `<a href="{{root}}service-areas/${a.slug}/">${a.name}</a>`);
  const rows = areas.map((a) => `<tr><th scope="row">${name(a)}</th><td data-l="Final grade certificate">${a.cert}</td><td data-l="Deadline">${a.deadline}</td><td data-l="Deck permits">${a.deck}</td><td data-l="Fence, back / front">${a.fenceBack} / ${a.fenceFront}</td><td data-l="Retaining walls">${a.wall}</td></tr>`).join("\n");
  return {
    rel: "service-areas/index.html",
    meta: { title: "Edmonton Area Lot Grading, Deck & Fence Rules | Buksh", description: "Final grade certificates, deck permits and fence heights compared for Edmonton, St. Albert, Sherwood Park, Spruce Grove, Leduc and Fort Saskatchewan.", hero: "edmonton-skyline" },
    body: `<script type="application/ld+json">${JSON.stringify(schema)}</script>
${hero("edmonton-skyline", `<a href="{{root}}">Home</a><span>/</span><span>Service areas</span>`, "Where we work, and what each city asks for.", "We landscape across the Edmonton region. The grading, deck and fence rules change at every city limit, so here they are side by side.")}

<section class="section" aria-labelledby="cmp-h">
  <div class="wrap">
    <div class="section-head"><span class="kicker">Checked ${CHECKED}</span><h2 class="h2" id="cmp-h">Lot grading, deck and fence rules by city</h2><p class="lede">St. Albert is the only one of the six that doesn't ask for a final grade certificate. Everywhere else, get the grade approved before you spend money on sod.</p></div>
    <div class="cmp-wrap reveal" data-e="0" role="region" aria-labelledby="cmp-h" tabindex="0"><table class="cmp">
      <thead><tr><th scope="col">Area</th><th scope="col">Final grade certificate</th><th scope="col">Deadline</th><th scope="col">Deck permits</th><th scope="col">Fence, back / front</th><th scope="col">Retaining walls</th></tr></thead>
      <tbody>
${rows}
      </tbody>
    </table></div>
    <p class="ar-src">Based on what each municipality publishes: ${areas.map((a) => `${a.name === "Sherwood Park" ? "Strathcona County" : a.name} (${a.sources.map(ext).join(", ")})`).join("; ")}. This is a plain-language summary, not legal advice. Rules change and some lots have their own, so confirm with your city before you build.</p>
  </div>
</section>

<section class="section on-dark" aria-labelledby="ar-list-h">
  <div class="wrap">
    <div class="section-head"><span class="kicker">Service areas</span><h2 class="h2" id="ar-list-h">Pick your town.</h2></div>
    <div class="svc-grid hub-grid">
${areaPages.map((a) => `<a class="svc rise3d" data-tilt href="{{root}}service-areas/${a.slug}/">{{img name="${a.hero}" sizes="(min-width: 1000px) 33vw, (min-width: 700px) 50vw, 100vw"}}<span class="svc-go">${arrow}</span><span class="svc-body"><h3>${a.name}</h3><p>${a.introH}</p></span></a>`).join("\n")}
    </div>
  </div>
</section>

<section class="section faq" aria-labelledby="hub-faq-h">
  <div class="wrap faq-grid">
    <div class="faq-side">
      <span class="kicker">Common questions</span>
      <h2 class="h2" id="hub-faq-h" style="margin-top:16px">Permits and grading.</h2>
      <p class="lede" style="margin-top:16px">Need the grading done? See <a href="{{root}}services/rough-final-grading/">rough and final grading</a>.</p>
    </div>
    <div>
${faqHtml(HUB_FAQS)}
    </div>
  </div>
</section>
{{> quote}}`,
  };
}
