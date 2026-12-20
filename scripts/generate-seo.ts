import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, COLLECTIONS, DISCOVERIES, JOURNAL, TRIPS } from '../src/data/content';
import { EVENTS, getPastEvents, getUpcomingEvents, isEventUpcoming, TODAY_ISO } from '../src/data/events';
import { LOCATIONS } from '../src/data/locations';
import {
  DEFAULT_LASTMOD,
  getAllIndexablePaths,
  getCityPath,
  getCollectionPath,
  getCountryPath,
  getDiscoveryPath,
  getEventPath,
  getJournalPath,
  getStatePath,
  getTripPath,
  resolvePageSEO,
  SITE_NAME,
  TRIP_SUBPAGES,
  type PageSEO,
} from '../src/utils/seo';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

function resolveOrigin(): string {
  const candidates = [
    process.env.SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
    process.env.APP_URL,
  ];
  for (const raw of candidates) {
    const val = (raw || '').trim().replace(/\/+$/, '');
    if (val && /^https?:\/\//i.test(val) && !/MY_APP_URL/i.test(val)) {
      return val;
    }
  }
  return '';
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function safeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function replaceOrInsertHeadTag(
  html: string,
  regex: RegExp,
  replacement: string
): string {
  if (regex.test(html)) {
    return html.replace(regex, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function renderStaticFallback(seo: PageSEO): string {
  const parts = seo.canonicalPath.split('/').filter(Boolean);

  const navHtml =
    seo.staticLinks.length > 0
      ? `\n        <nav aria-label="Related pages"><ul>${seo.staticLinks
          .map(
            (link) =>
              `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`
          )
          .join('')}</ul></nav>`
      : '';

  const heroFigure = seo.ogImage
    ? `\n          <figure><img src="${escapeHtml(seo.ogImage)}" alt="${escapeHtml(seo.ogImageAlt)}" /></figure>`
    : '';

  // Discovery detail page — full editorial content + FAQ
  const discovery =
    parts.length === 2
      ? DISCOVERIES.find((d) => d.category === parts[0] && d.slug === parts[1])
      : undefined;
  if (discovery) {
    const cat = CATEGORIES.find((c) => c.id === discovery.category);
    const loc = discovery.isOnline
      ? 'Online worldwide'
      : `${discovery.city}, ${discovery.state}, ${discovery.country}`;
    const faqHtml =
      discovery.faq.length > 0
        ? `\n          <section><h2>Frequently Asked Questions</h2><dl>${discovery.faq
            .map(
              (f) => `<dt>${escapeHtml(f.q)}</dt><dd>${escapeHtml(f.a)}</dd>`
            )
            .join('')}</dl></section>`
        : '';
    const realFigure =
      discovery.hasVerifiedPhoto && discovery.image
        ? `\n          <figure><img src="${escapeHtml(discovery.image)}" alt="${escapeHtml(discovery.imageAlt)}" /></figure>`
        : '';
    const addrItem = discovery.address ? `<li>Address: ${escapeHtml(discovery.address)}</li>` : '';
    const hrsItem = discovery.openingHours ? `<li>Hours: ${escapeHtml(discovery.openingHours)}</li>` : '';
    const webItem = discovery.officialWebsite
      ? `<li>Website: <a href="${escapeHtml(discovery.officialWebsite)}">${escapeHtml(discovery.officialWebsite)}</a></li>`
      : '';
    return `<div id="root"><main>
        <article>
          <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="${escapeHtml(cat?.route || '/discover')}">${escapeHtml(cat?.name || discovery.category)}</a> / <span>${escapeHtml(discovery.title)}</span></nav>
          <h1>${escapeHtml(discovery.title)}</h1>
          <p>${escapeHtml(discovery.shortIntro)}</p>${realFigure}
          <section><h2>What It Is</h2><p>${escapeHtml(discovery.description)}</p></section>
          <section><h2>Why It Is Interesting</h2><p>${escapeHtml(discovery.whyInteresting)}</p></section>
          <section><h2>What To Expect</h2><p>${escapeHtml(discovery.whatToExpect)}</p></section>
          <section><h2>How To Experience It</h2><p>${escapeHtml(discovery.howToExperience)}</p></section>
          <section><h2>Practical Details</h2><ul><li>Location: ${escapeHtml(loc)}</li>${addrItem}${hrsItem}<li>Time Required: ${escapeHtml(discovery.timeRequired)}</li><li>Budget: ${escapeHtml(discovery.budgetRange)}</li><li>Difficulty: ${escapeHtml(discovery.difficulty)}</li><li>Best Time: ${escapeHtml(discovery.bestTime)}</li><li>Provider: ${escapeHtml(discovery.provider)}</li>${webItem}<li>Verification: ${escapeHtml(discovery.verificationStatus)} (Checked ${escapeHtml(discovery.lastChecked)})</li></ul></section>${faqHtml}${navHtml}
        </article>
      </main></div>`;
  }

  // Journal detail page — full essay sections
  const article =
    parts[0] === 'journal' && parts[1]
      ? JOURNAL.find((j) => j.slug === parts[1])
      : undefined;
  if (article) {
    const sectionsHtml = article.sections
      .map(
        (s) =>
          `${s.h2 ? `<h2>${escapeHtml(s.h2)}</h2>` : ''}${s.h3 ? `<h3>${escapeHtml(s.h3)}</h3>` : ''}<p>${escapeHtml(s.body)}</p>`
      )
      .join('\n          ');
    return `<div id="root"><main>
        <article>
          <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/journal">Journal</a> / <span>${escapeHtml(article.title)}</span></nav>
          <p>${escapeHtml(article.category)} · <time datetime="${escapeHtml(seo.lastmod)}">${escapeHtml(article.date)}</time> · ${escapeHtml(article.readTime)}</p>
          <h1>${escapeHtml(article.title)}</h1>
          <p>${escapeHtml(article.excerpt)}</p>${heroFigure}
          ${sectionsHtml}${navHtml}
        </article>
      </main></div>`;
  }

  // Trip detail page — full itinerary & inclusions
  const trip =
    parts[0] === 'trips' && parts[1]
      ? TRIPS.find((t) => t.slug === parts[1])
      : undefined;
  if (trip) {
    const itinHtml = trip.itinerary
      .map(
        (step) =>
          `<li><strong>${escapeHtml(step.day)}: ${escapeHtml(step.title)}</strong> — ${escapeHtml(step.detail)}</li>`
      )
      .join('');
    const incHtml = trip.included.map((x) => `<li>${escapeHtml(x)}</li>`).join('');
    const excHtml = trip.excluded.map((x) => `<li>${escapeHtml(x)}</li>`).join('');
    const tripFigure = trip.image
      ? `\n          <figure><img src="${escapeHtml(trip.image)}" alt="${escapeHtml(trip.imageAlt)}" /></figure>`
      : '';
    return `<div id="root"><main>
        <article>
          <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/trips">Trips</a> / <span>${escapeHtml(trip.title)}</span></nav>
          <h1>${escapeHtml(trip.title)}</h1>
          <p>${escapeHtml(trip.editorialNote)}</p>${tripFigure}
          <section><h2>Trip Snapshot</h2><ul><li>Destination: ${escapeHtml(trip.destination)}, ${escapeHtml(trip.state)}, ${escapeHtml(trip.country)}</li><li>Departure City: ${escapeHtml(trip.departureCity)}</li><li>Duration: ${trip.days} Days / ${trip.nights} Nights</li><li>Pricing: ${escapeHtml(trip.pricePerPerson)}</li><li>Organiser: ${escapeHtml(trip.organiserName)}</li><li>Verification: ${escapeHtml(trip.verificationStatus)} (Checked ${escapeHtml(trip.lastVerified)})</li></ul></section>
          <section><h2>Itinerary</h2><ol>${itinHtml}</ol></section>
          <section><h2>Included</h2><ul>${incHtml}</ul></section>
          <section><h2>Excluded</h2><ul>${excHtml}</ul></section>${navHtml}
        </article>
      </main></div>`;
  }

  // Event detail page — full verified schedule, address, and sources
  const ev =
    parts[0] === 'events' && parts[1]
      ? EVENTS.find((x) => x.slug === parts[1])
      : undefined;
  if (ev) {
    const upcoming = isEventUpcoming(ev);
    const sourcesHtml = ev.sourceUrls
      .map((u) => `<li><a href="${escapeHtml(u)}">${escapeHtml(u)}</a></li>`)
      .join('');
    return `<div id="root"><main>
        <article>
          <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/events">Events</a> / <span>${escapeHtml(ev.title)}</span></nav>
          <p>${escapeHtml(ev.category)} · ${upcoming ? 'Upcoming / Live' : 'Past Event Archive'} · ${escapeHtml(ev.verificationStatus)}</p>
          <h1>${escapeHtml(ev.title)}</h1>
          <p>${escapeHtml(ev.shortIntro)}</p>
          <section><h2>Overview</h2><p>${escapeHtml(ev.description)}</p></section>
          <section><h2>Event Details</h2><ul><li>Dates: ${escapeHtml(ev.dateDisplay)}</li><li>Timings: ${escapeHtml(ev.timeDisplay)}</li><li>Venue: ${escapeHtml(ev.venueName)}</li><li>Address: ${escapeHtml(ev.address)}</li><li>City: ${escapeHtml(ev.city)}, ${escapeHtml(ev.state)}, ${escapeHtml(ev.country)}</li><li>Organiser: ${escapeHtml(ev.organizerName)}</li><li>Admission: ${escapeHtml(ev.priceInfo)}</li><li>Official Website: <a href="${escapeHtml(ev.officialUrl)}">${escapeHtml(ev.officialUrl)}</a></li><li>Last Verified: ${escapeHtml(ev.lastVerified)}</li></ul></section>
          <section><h2>Verification Sources</h2><ul>${sourcesHtml}</ul></section>${navHtml}
        </article>
      </main></div>`;
  }

  // Collection detail page — full member list with intros
  const collection =
    parts[0] === 'collections' && parts[1]
      ? COLLECTIONS.find((c) => getCollectionPath(c.title) === seo.canonicalPath)
      : undefined;
  if (collection) {
    const members = collection.discoveryIds
      .map((id) => DISCOVERIES.find((d) => d.id === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    const listHtml = members
      .map(
        (m) =>
          `<li><a href="${escapeHtml(getDiscoveryPath(m))}">${escapeHtml(m.title)}</a> — ${escapeHtml(m.shortIntro)}</li>`
      )
      .join('');
    return `<div id="root"><main>
        <article>
          <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/collections">Collections</a> / <span>${escapeHtml(collection.title)}</span></nav>
          <h1>${escapeHtml(collection.title)}</h1>
          <p>${escapeHtml(collection.subtitle)}</p>${heroFigure}
          <section><h2>Curated Entries (${members.length})</h2><ul>${listHtml}</ul></section>${navHtml}
        </article>
      </main></div>`;
  }

  const factsHtml =
    seo.staticFacts && seo.staticFacts.length > 0
      ? `\n        <ul>${seo.staticFacts
          .map((fact) => `<li>${escapeHtml(fact)}</li>`)
          .join('')}</ul>`
      : '';

  return `<div id="root"><main>
        <article>
          <h1>${escapeHtml(seo.staticH1)}</h1>
          <p>${escapeHtml(seo.staticSummary)}</p>${seo.indexable ? heroFigure : ''}${factsHtml}${navHtml}
        </article>
      </main></div>`;
}

function buildHtmlForPage(template: string, seo: PageSEO, origin: string): string {
  let out = template;

  out = replaceOrInsertHeadTag(
    out,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(seo.title)}</title>`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="description"[^>]*>/i,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="keywords"[^>]*>/i,
    `<meta name="keywords" content="${escapeHtml(seo.keywords.join(', '))}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="robots"[^>]*>/i,
    `<meta name="robots" content="${escapeHtml(seo.robots)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="author"[^>]*>/i,
    `<meta name="author" content="${escapeHtml(SITE_NAME)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="application-name"[^>]*>/i,
    `<meta name="application-name" content="${escapeHtml(SITE_NAME)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="theme-color"[^>]*>/i,
    `<meta name="theme-color" content="#F4F1EA" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:type"[^>]*>/i,
    `<meta property="og:type" content="${escapeHtml(seo.ogType)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:site_name"[^>]*>/i,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:locale"[^>]*>/i,
    `<meta property="og:locale" content="en_IN" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:title"[^>]*>/i,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:description"[^>]*>/i,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:url"[^>]*>/i,
    `<meta property="og:url" content="${escapeHtml(seo.canonicalUrl)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:image"[^>]*>/i,
    `<meta property="og:image" content="${escapeHtml(seo.ogImage)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+property="og:image:alt"[^>]*>/i,
    `<meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="twitter:card"[^>]*>/i,
    `<meta name="twitter:card" content="summary_large_image" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="twitter:title"[^>]*>/i,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="twitter:description"[^>]*>/i,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="twitter:image"[^>]*>/i,
    `<meta name="twitter:image" content="${escapeHtml(seo.ogImage)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<meta\s+name="twitter:image:alt"[^>]*>/i,
    `<meta name="twitter:image:alt" content="${escapeHtml(seo.ogImageAlt)}" />`
  );
  out = replaceOrInsertHeadTag(
    out,
    /<link\s+rel="canonical"[^>]*>/i,
    `<link rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />`
  );
  if (origin) {
    out = replaceOrInsertHeadTag(
      out,
      /<link\s+rel="sitemap"[^>]*>/i,
      `<link rel="sitemap" type="application/xml" title="Sitemap" href="${escapeHtml(`${origin}/sitemap.xml`)}" />`
    );
    out = replaceOrInsertHeadTag(
      out,
      /<link\s+rel="alternate"\s+type="text\/plain"[^>]*>/i,
      `<link rel="alternate" type="text/plain" title="AI Directory" href="${escapeHtml(`${origin}/llms.txt`)}" />`
    );
  }
  out = replaceOrInsertHeadTag(
    out,
    /<script\s+type="application\/ld\+json"\s+id="sq-jsonld">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" id="sq-jsonld">${safeJsonForScript(seo.schema)}</script>`
  );

  out = out.replace(/<div\s+id="root"><\/div>/i, renderStaticFallback(seo));
  return out;
}

function buildSitemapXml(pages: PageSEO[], origin: string): string {
  const rows = pages
    .filter((p) => p.indexable)
    .map((p) => {
      const loc = origin ? p.canonicalUrl : p.canonicalPath;
      const imageXml =
        p.ogImage && /^https?:\/\//i.test(p.ogImage)
          ? `\n    <image:image>
      <image:loc>${escapeXml(p.ogImage)}</image:loc>
      <image:title>${escapeXml(p.staticH1)}</image:title>
      <image:caption>${escapeXml(p.ogImageAlt)}</image:caption>
    </image:image>`
          : '';
      return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(p.lastmod || DEFAULT_LASTMOD)}</lastmod>
    <changefreq>${escapeXml(p.changefreq)}</changefreq>
    <priority>${escapeXml(p.priority)}</priority>${imageXml}
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${rows}
</urlset>
`;
}

function buildRobotsTxt(origin: string): string {
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /saved',
    'Disallow: /search',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    'Disallow: /saved',
    'Disallow: /search',
    '',
    'User-agent: Bingbot',
    'Allow: /',
    'Disallow: /saved',
    'Disallow: /search',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
  ];
  if (origin) {
    lines.push('', `Sitemap: ${origin}/sitemap.xml`);
  }
  return `${lines.join('\n')}\n`;
}

function buildLlmsTxt(origin: string): string {
  const fmt = (p: string) => (origin ? `${origin}${p === '/' ? '/' : p}` : p);

  const worldLines = CATEGORIES.map(
    (c) => `- [${c.num}. ${c.name}](${fmt(c.route)}): ${c.tagline}`
  );
  const tripLines = [
    ...Object.entries(TRIP_SUBPAGES).map(
      ([slug, meta]) => `- [${meta.h1}](${fmt(`/trips/${slug}`)}): ${meta.lead}`
    ),
    ...TRIPS.map(
      (t) =>
        `- [${t.title}](${fmt(getTripPath(t))}): ${t.days}D/${t.nights}N from ${t.departureCity} (${t.verificationStatus}).`
    ),
  ];
  const colLines = COLLECTIONS.map(
    (c) => `- [${c.title}](${fmt(getCollectionPath(c.title))}): ${c.subtitle}`
  );
  const journalLines = JOURNAL.map(
    (j) => `- [${j.title}](${fmt(getJournalPath(j))}): ${j.excerpt}`
  );
  const topCities = [
    ['India', 'Maharashtra', 'Mumbai'],
    ['India', 'Karnataka', 'Bengaluru'],
    ['India', 'Delhi', 'New Delhi'],
    ['India', 'Goa', 'Panaji'],
    ['India', 'Maharashtra', 'Satara'],
    ['India', 'Himachal Pradesh', 'Spiti'],
    ['United Kingdom', 'England', 'London'],
    ['Japan', 'Kanto', 'Tokyo'],
  ].map(([c, s, ci]) => `- [${ci}, ${c}](${fmt(getCityPath(c, s, ci))})`);

  const upcomingEventLines = getUpcomingEvents().map(
    (ev) =>
      `- [${ev.title}](${fmt(getEventPath(ev))}): ${ev.dateDisplay} · ${ev.city}, ${ev.state} (${ev.verificationStatus}).`
  );
  const pastEventLines = getPastEvents().map(
    (ev) =>
      `- [${ev.title}](${fmt(getEventPath(ev))}): ${ev.dateDisplay} · ${ev.city}, ${ev.state} (Past Event Archive).`
  );

  return `# ${SITE_NAME}

> For the curious, not the conventional. ${SITE_NAME} is a curated discovery platform for unusual experiences, real venues, festivals, interesting hobbies, creative activities, digital rabbit holes, and weekend travel ideas across India and worldwide.

## Editorial Policy
Every entry states an explicit verification status (\`Verified\`, \`Estimated\`, \`Unverified\`, or \`Past Event\`). ${SITE_NAME} never invents venues, prices, ratings, or unconfirmed dates. Expired events are archived separately and never shown as upcoming (current cutoff: ${TODAY_ISO}).

## Five Discovery Worlds
${worldLines.join('\n')}

## Key Hubs
- [Discover All ${DISCOVERIES.length} Entries](${fmt('/discover')})
- [Events & Festivals (${EVENTS.length} Listings)](${fmt('/events')})
- [Trips & Weekend Getaways](${fmt('/trips')})
- [Curated Collections](${fmt('/collections')})
- [Editorial Journal](${fmt('/journal')})
- [Locations Directory](${fmt('/locations')})
- [About ${SITE_NAME}](${fmt('/about')})

## Upcoming & Live Events
${upcomingEventLines.join('\n')}

## Past Events Archive
${pastEventLines.join('\n')}

## Trips & Itineraries
${tripLines.join('\n')}

## Curated Collections
${colLines.join('\n')}

## Editorial Journal
${journalLines.join('\n')}

## Featured Destinations
${topCities.join('\n')}
`;
}

function buildLlmsFullTxt(origin: string): string {
  const fmt = (p: string) => (origin ? `${origin}${p === '/' ? '/' : p}` : p);

  const discoveryBlocks = DISCOVERIES.map((d) => {
    const loc = d.isOnline ? 'Online (Global)' : `${d.city}, ${d.state}, ${d.country}`;
    const faqText = d.faq.map((f) => `  - Q: ${f.q}\n    A: ${f.a}`).join('\n');
    return `### ${d.title}
- URL: ${fmt(getDiscoveryPath(d))}
- Category: ${d.category}
- Location: ${loc}
- Time Required: ${d.timeRequired}
- Budget: ${d.budgetRange}
- Difficulty: ${d.difficulty}
- Best Time: ${d.bestTime}
- Verification: ${d.verificationStatus} (Checked ${d.lastChecked})
- Summary: ${d.shortIntro}
- Details: ${d.description}
- Why Interesting: ${d.whyInteresting}
- How to Experience: ${d.howToExperience}
${faqText ? `- FAQ:\n${faqText}` : ''}`;
  }).join('\n\n');

  const tripBlocks = TRIPS.map((t) => {
    const itin = t.itinerary.map((step) => `  - ${step.day}: ${step.title} — ${step.detail}`).join('\n');
    return `### ${t.title}
- URL: ${fmt(getTripPath(t))}
- Category: ${t.tripCategory}
- Destination: ${t.destination}, ${t.state}, ${t.country}
- Departure City: ${t.departureCity}
- Duration: ${t.days} Days / ${t.nights} Nights
- Organiser: ${t.organiserName}${t.organiserUrl ? ` (${t.organiserUrl})` : ''}
- Pricing: ${t.pricePerPerson}
- Verification: ${t.verificationStatus} (Checked ${t.lastVerified})
- Note: ${t.editorialNote}
- Itinerary:\n${itin}`;
  }).join('\n\n');

  const countryList = Object.entries(LOCATIONS)
    .map(([country, cData]) => {
      const states = Object.entries(cData.states)
        .map(
          ([st, sData]) =>
            `  - ${st} (${fmt(getStatePath(country, st))}): ${sData.cities.map((c) => c.name).join(', ')}`
        )
        .join('\n');
      return `- ${country} (${fmt(getCountryPath(country))})\n${states}`;
    })
    .join('\n');

  const eventBlocks = EVENTS.map((ev) => {
    const statusLabel = isEventUpcoming(ev) ? 'Upcoming / Live' : 'Past Event Archive';
    return `### ${ev.title} (${statusLabel})
- URL: ${fmt(getEventPath(ev))}
- Category: ${ev.category}
- Dates: ${ev.dateDisplay} | Timings: ${ev.timeDisplay}
- Venue: ${ev.venueName} — ${ev.address}
- City: ${ev.city}, ${ev.state}, ${ev.country}
- Organiser: ${ev.organizerName} (${ev.officialUrl})
- Admission: ${ev.priceInfo}
- Verification: ${ev.verificationStatus} (Checked ${ev.lastVerified})
- Summary: ${ev.shortIntro}
- Details: ${ev.description}`;
  }).join('\n\n');

  return `# ${SITE_NAME} — Full Curated Archive

> Complete plain-text reference of SIDEQUEST's ${DISCOVERIES.length} real discoveries, ${EVENTS.length} events/festivals, ${TRIPS.length} trips, ${COLLECTIONS.length} collections, ${JOURNAL.length} journal essays, and location directory. Last updated ${DEFAULT_LASTMOD}.

## All ${DISCOVERIES.length} Discoveries
${discoveryBlocks}

## Events & Festivals (${getUpcomingEvents().length} Upcoming / Live, ${getPastEvents().length} Past Archive)
${eventBlocks}

## All Trips & Weekend Itineraries
${tripBlocks}

## Editorial Journal
${JOURNAL.map(
  (j) => `### ${j.title}
- URL: ${fmt(getJournalPath(j))}
- Section: ${j.category} (${j.date}, ${j.readTime})
- Excerpt: ${j.excerpt}
${j.sections.map((s) => `${s.h2 ? `#### ${s.h2}\n` : ''}${s.h3 ? `##### ${s.h3}\n` : ''}${s.body}`).join('\n\n')}`
).join('\n\n')}

## Location Coverage
${countryList}
`;
}

function main() {
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error('dist/index.html not found. Run "vite build" first.');
  }

  const template = fs.readFileSync(indexHtmlPath, 'utf8');
  const origin = resolveOrigin();
  const indexablePaths = getAllIndexablePaths();
  const indexableSEO = indexablePaths.map((p) => resolvePageSEO(p, origin));
  const utilityPaths = ['/saved', '/search'];
  const allToRender = [
    ...indexableSEO,
    ...utilityPaths.map((p) => resolvePageSEO(p, origin)),
  ];

  let writtenCount = 0;
  for (const seo of allToRender) {
    const html = buildHtmlForPage(template, seo, origin);
    if (seo.path === '/') {
      fs.writeFileSync(indexHtmlPath, html, 'utf8');
    } else {
      const targetDir = path.join(distDir, seo.path.replace(/^\/+/, ''));
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
    }
    writtenCount += 1;
  }

  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), buildSitemapXml(indexableSEO, origin), 'utf8');
  fs.writeFileSync(path.join(distDir, 'robots.txt'), buildRobotsTxt(origin), 'utf8');
  fs.writeFileSync(path.join(distDir, 'llms.txt'), buildLlmsTxt(origin), 'utf8');
  fs.writeFileSync(path.join(distDir, 'llms-full.txt'), buildLlmsFullTxt(origin), 'utf8');

  console.log(
    `[seo] Generated ${writtenCount} HTML pages (${indexableSEO.length} indexable), sitemap.xml, robots.txt, llms.txt, llms-full.txt` +
      (origin ? ` for ${origin}` : ' (relative URLs; set SITE_URL or deploy on Vercel for absolute URLs)')
  );
}

main();
