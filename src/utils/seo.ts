import { CATEGORIES, COLLECTIONS, DISCOVERIES, JOURNAL, TRIPS } from '../data/content';
import { EVENTS, getEventPath, getUpcomingEvents, isEventUpcoming, TODAY_ISO } from '../data/events';
import { LOCATIONS } from '../data/locations';
import type { CategoryId, Discovery, EventItem, JournalArticle, Trip } from '../types';

export interface PageSEO {
  path: string;
  canonicalPath: string;
  canonicalUrl: string;
  title: string;
  description: string;
  keywords: string[];
  robots: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogImageAlt: string;
  schema: Record<string, unknown>;
  /** Semantic fallback heading & prose for static pre-rendered HTML */
  staticH1: string;
  staticSummary: string;
  staticLinks: Array<{ href: string; label: string }>;
  staticFacts?: string[];
  /** Extra metadata for sitemap */
  indexable: boolean;
  priority: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  lastmod: string;
}

export const SITE_NAME = 'SIDEQUEST';
export const DEFAULT_LASTMOD = '2026-12-20';
export const DEFAULT_OG_IMAGE = CATEGORIES[0].image;
export const DEFAULT_OG_IMAGE_ALT =
  'Hands shaping raw stoneware clay on a pottery wheel — SIDEQUEST curated experiences';

export const CATEGORY_IDS: CategoryId[] = [
  'experiences',
  'hidden-worlds',
  'niche-interests',
  'creative-experiments',
  'digital-rabbit-holes',
];

export const CATEGORY_SEO: Record<
  CategoryId,
  {
    title: string;
    description: string;
    keywords: string[];
    editorialLead: string;
  }
> = {
  experiences: {
    title: 'Unusual Experiences & Workshops to Try | SIDEQUEST',
    description:
      'Discover tactile workshops, dawn heritage walks, intertidal marine tours, pottery evenings, and unusual local experiences across India and beyond.',
    keywords: [
      'unusual experiences',
      'things to do',
      'local activities',
      'pottery workshops',
      'heritage walks',
      'weekend experiences',
      'experiential activities India',
    ],
    editorialLead:
      'Hands-on workshops, guided field walks, and memorable real-world activities curated for curious people looking beyond ordinary weekend routines.',
  },
  'hidden-worlds': {
    title: 'Hidden Places, Secret Gardens & Libraries | SIDEQUEST',
    description:
      'Explore overlooked heritage enclaves, historic reading rooms, secret gardens, volcanic plateaus, and quiet architectural places off the tourist map.',
    keywords: [
      'hidden places',
      'secret places to visit',
      'unusual places in India',
      'heritage enclaves',
      'quiet reading libraries',
      'offbeat destinations',
      'hidden gems',
    ],
    editorialLead:
      'Overlooked neighbourhoods, heritage reading rooms, and natural sanctuaries that reward slow exploration away from mainstream crowds.',
  },
  'niche-interests': {
    title: 'Interesting & Unusual Hobbies to Explore | SIDEQUEST',
    description:
      'Find absorbing analogue hobbies from 35mm film photography and urban sketching to dawn birdwatching, specialty coffee cupping, and vinyl collecting.',
    keywords: [
      'interesting hobbies',
      'unusual hobbies',
      'analogue hobbies',
      'creative hobbies for adults',
      'film photography hobby',
      'urban sketching',
      'birdwatching beginners',
    ],
    editorialLead:
      'Tactile pastimes, slow-feedback subcultures, and beginner-friendly communities built around sustained curiosity rather than passive scrolling.',
  },
  'creative-experiments': {
    title: 'Creative Activities & DIY Art Experiments | SIDEQUEST',
    description:
      'Try cyanotype sun printing, one-sheet zine publishing, natural indigo dyeing, linocut carving, and field audio collage at home or in studio.',
    keywords: [
      'creative activities',
      'DIY art experiments',
      'cyanotype printing',
      'zine making',
      'linocut carving',
      'natural fabric dyeing',
      'weekend creative projects',
    ],
    editorialLead:
      'Accessible artistic processes you can start at a kitchen table or local print studio—requiring curiosity rather than formal art training.',
  },
  'digital-rabbit-holes': {
    title: 'Digital Discoveries & Curious Web Archives | SIDEQUEST',
    description:
      'Wander fascinating corners of the internet: public domain journals, 125,000+ antique maps, digital museum exhibitions, web archives, and live global radio.',
    keywords: [
      'digital discoveries',
      'interesting websites',
      'digital rabbit holes',
      'online archives',
      'historical maps online',
      'public domain art',
      'live global radio',
    ],
    editorialLead:
      'Non-profit cultural archives, interactive cartography collections, and quiet corners of the web far beyond algorithmic social feeds.',
  },
};

export const TRIP_SUBPAGES: Record<
  string,
  {
    tab: string;
    h1: string;
    title: string;
    description: string;
    lead: string;
    keywords: string[];
  }
> = {
  'group-trips': {
    tab: 'Group Trips',
    h1: 'Small-Group & Community Trips',
    title: 'Small-Group Trips & Unique Travel Ideas | SIDEQUEST',
    description:
      'Explore thoughtful small-group expeditions and community-hosted journeys in India, including Spiti Valley heritage circuits with transparent verification notes.',
    lead: 'Thoughtful small-group journeys led by community-first organisers, clearly distinguishing verified seasonal circuits from unconfirmed dates.',
    keywords: [
      'small group trips India',
      'unique travel ideas',
      'Spiti Valley group trip',
      'community responsible travel',
      'solo friendly group trips',
    ],
  },
  'weekend-getaways': {
    tab: 'Weekend Getaways',
    h1: 'Slow Weekend Getaways & Escapes',
    title: 'Weekend Getaways from Mumbai & Bengaluru | SIDEQUEST',
    description:
      'Plan slow, offbeat weekend experiences including Kaas Plateau, Koyna Backwaters, and Coorg shade-grown coffee estates with honest independent itineraries.',
    lead: 'Independently researched weekend blueprints designed for quiet landscapes, botanical trails, and slow travel from major Indian cities.',
    keywords: [
      'weekend getaways',
      'weekend experiences',
      'weekend trips from Mumbai',
      'weekend trips from Bengaluru',
      'offbeat weekend escapes India',
    ],
  },
  'organised-tours': {
    tab: 'Organised Tours',
    h1: 'Curated Organised Tours & Cultural Journeys',
    title: 'Organised Cultural Tours & Immersive Trips | SIDEQUEST',
    description:
      'Compare curated organised tours across India with transparent organiser links, inclusions, exclusions, permits, and verification status noted upfront.',
    lead: 'Specialist-led cultural immersions and responsible travel circuits with direct organiser attribution and honest date verification.',
    keywords: [
      'organised tours India',
      'cultural immersion tours',
      'Ziro Valley tour',
      'unique travel ideas India',
      'responsible tour operators',
    ],
  },
};

export function slugifyPath(str: string): string {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getDiscoveryPath(d: Discovery): string {
  return `/${d.category}/${d.slug}`;
}

export function getTripPath(t: Trip): string {
  return `/trips/${t.slug}`;
}

export function getCollectionPath(title: string): string {
  return `/collections/${slugifyPath(title)}`;
}

export function getJournalPath(j: JournalArticle): string {
  return `/journal/${j.slug}`;
}

export { getEventPath };

function getCategoryEditorialBanner(catId?: string): { image: string; alt: string } {
  const cat = CATEGORIES.find((c) => c.id === catId);
  return cat
    ? { image: cat.image, alt: cat.imageAlt }
    : { image: DEFAULT_OG_IMAGE, alt: DEFAULT_OG_IMAGE_ALT };
}

function getSafeDiscoveryImage(d?: Discovery): { image: string; alt: string } {
  if (d && d.hasVerifiedPhoto && d.image) {
    return { image: d.image, alt: d.imageAlt };
  }
  return getCategoryEditorialBanner(d?.category);
}

function getSafeTripImage(t?: Trip): { image: string; alt: string } {
  if (t && t.image) {
    return { image: t.image, alt: t.imageAlt };
  }
  return getCategoryEditorialBanner('hidden-worlds');
}

export function getCountryPath(country: string): string {
  return `/locations/${slugifyPath(country)}`;
}

export function getStatePath(country: string, state: string): string {
  return `/locations/${slugifyPath(country)}/${slugifyPath(state)}`;
}

export function getCityPath(country: string, state: string, city: string): string {
  return `/locations/${slugifyPath(country)}/${slugifyPath(state)}/${slugifyPath(city)}`;
}

/**
 * Truncates or preserves title cleanly inside ~65 chars for Google/Bing snippets.
 */
function formatTitle(raw: string): string {
  const cleaned = raw.trim();
  const maxLen = 68;
  if (cleaned.length <= maxLen) return cleaned;
  const suffixIdx = cleaned.lastIndexOf(' | ');
  if (suffixIdx > 0) {
    const suffix = cleaned.slice(suffixIdx);
    const budget = maxLen - suffix.length;
    if (budget > 18) {
      const head = cleaned.slice(0, suffixIdx);
      const cut = head.slice(0, budget - 1);
      const lastSpace = cut.lastIndexOf(' ');
      const trimmed = (lastSpace > 14 ? cut.slice(0, lastSpace) : cut).replace(/[,\-:&]+$/, '').trimEnd();
      return `${trimmed}…${suffix}`;
    }
  }
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

/**
 * Keeps meta descriptions crisp within ~158 chars for search snippets.
 */
function formatDescription(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 160) return cleaned;
  const slice = cleaned.slice(0, 157);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 110 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`;
}

function ensureDescriptionRange(raw: string, fallbackSuffix: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (cleaned.length >= 120) return formatDescription(cleaned);
  return formatDescription(`${cleaned} ${fallbackSuffix}`);
}

function makeAbsoluteUrl(origin: string, path: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (!cleanOrigin) return path;
  if (path === '/') return `${cleanOrigin}/`;
  return `${cleanOrigin}${path.startsWith('/') ? path : `/${path}`}`;
}

function makeBreadcrumbs(origin: string, items: Array<{ name: string; path: string }>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: makeAbsoluteUrl(origin, item.path),
    })),
  };
}

function makeOrganizationSchema(origin: string) {
  return {
    '@type': 'Organization',
    '@id': `${makeAbsoluteUrl(origin, '/')}#organization`,
    name: SITE_NAME,
    url: makeAbsoluteUrl(origin, '/'),
    description:
      'SIDEQUEST is a curated discovery platform for unusual experiences, hidden places, niche hobbies, creative experiments, digital rabbit holes, and unique trips.',
    slogan: 'For the curious, not the conventional.',
    knowsAbout: [
      'unusual experiences',
      'interesting hobbies',
      'hidden places',
      'creative activities',
      'digital discoveries',
      'things to do',
      'local activities',
      'weekend experiences',
      'unique travel ideas',
    ],
  };
}

function parseJournalIsoDate(label: string): string {
  if (/december\s+2026/i.test(label)) return '2026-12-01';
  if (/november\s+2026/i.test(label)) return '2026-11-15';
  return DEFAULT_LASTMOD;
}

function getLatestDiscoveryDate(items: Discovery[]): string {
  const dates = items.map((d) => d.lastChecked).filter(Boolean).sort();
  return dates[dates.length - 1] || DEFAULT_LASTMOD;
}

export function resolvePageSEO(rawPathname: string, origin: string): PageSEO {
  const normalized =
    (rawPathname || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const parts = normalized.split('/').filter(Boolean);

  const webSiteRef = {
    '@type': 'WebSite',
    '@id': `${makeAbsoluteUrl(origin, '/')}#website`,
    name: SITE_NAME,
    url: makeAbsoluteUrl(origin, '/'),
    inLanguage: 'en',
    description:
      'Curated discovery platform for unusual experiences, hidden places, interesting hobbies, creative activities, digital rabbit holes, and unique travel ideas.',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${makeAbsoluteUrl(origin, '/search')}?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  // 1. HOME
  if (normalized === '/') {
    const title = 'SIDEQUEST — Unusual Experiences, Hobbies & Hidden Places';
    const description =
      'Discover unusual experiences, hidden places, interesting hobbies, creative activities, digital rabbit holes, weekend getaways, and unique travel ideas.';
    return {
      path: '/',
      canonicalPath: '/',
      canonicalUrl: makeAbsoluteUrl(origin, '/'),
      title,
      description,
      keywords: [
        'unusual experiences',
        'interesting hobbies',
        'hidden places',
        'creative activities',
        'digital discoveries',
        'things to do',
        'local activities',
        'weekend experiences',
        'unique travel ideas',
        'SIDEQUEST',
      ],
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          webSiteRef,
          makeOrganizationSchema(origin),
          {
            '@type': 'CollectionPage',
            name: title,
            description,
            url: makeAbsoluteUrl(origin, '/'),
            inLanguage: 'en',
            image: DEFAULT_OG_IMAGE,
            isPartOf: { '@id': `${makeAbsoluteUrl(origin, '/')}#website` },
            mainEntity: {
              '@type': 'ItemList',
              name: 'Five Discovery Worlds',
              numberOfItems: CATEGORIES.length,
              itemListElement: CATEGORIES.map((c, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: c.name,
                description: c.tagline,
                url: makeAbsoluteUrl(origin, c.route),
              })),
            },
          },
        ],
      },
      staticH1: 'For the curious, not the conventional.',
      staticSummary: description,
      staticFacts: [
        `${DISCOVERIES.length} real discoveries across 5 worlds`,
        `${getUpcomingEvents().length} upcoming events and ${TRIPS.length} trips/itineraries`,
        `${COLLECTIONS.length} thematic collections and ${JOURNAL.length} editorial essays`,
        'India-first and international destination guides',
      ],
      staticLinks: [
        ...CATEGORIES.map((c) => ({ href: c.route, label: `${c.num}. ${c.name}` })),
        { href: '/discover', label: 'Discover All Activities' },
        { href: '/events', label: 'Events & Festivals' },
        { href: '/trips', label: 'Trips & Weekend Getaways' },
        { href: '/collections', label: 'Curated Collections' },
        { href: '/journal', label: 'Editorial Journal' },
        { href: '/locations', label: 'Explore Locations' },
      ],
      indexable: true,
      priority: '1.0',
      changefreq: 'weekly',
      lastmod: DEFAULT_LASTMOD,
    };
  }

  // 2. DISCOVER INDEX
  if (normalized === '/discover') {
    const title = 'Discover Unusual Activities & Things to Do | SIDEQUEST';
    const description =
      `Filter ${DISCOVERIES.length} real experiences, workshops, hidden places, creative activities, niche hobbies, and online archives by location, budget, and setting.`;
    return {
      path: '/discover',
      canonicalPath: '/discover',
      canonicalUrl: makeAbsoluteUrl(origin, '/discover'),
      title,
      description,
      keywords: [
        'things to do',
        'local activities',
        'unusual experiences',
        'weekend experiences',
        'creative activities',
        'hidden places',
        'free things to do',
      ],
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      ogType: 'website',
      ogImage: CATEGORIES[0].image,
      ogImageAlt: CATEGORIES[0].imageAlt,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          webSiteRef,
          makeBreadcrumbs(origin, [
            { name: 'Home', path: '/' },
            { name: 'Discover', path: '/discover' },
          ]),
          {
            '@type': 'CollectionPage',
            name: 'Discover Beyond Routine',
            description,
            url: makeAbsoluteUrl(origin, '/discover'),
            inLanguage: 'en',
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: DISCOVERIES.length,
              itemListElement: DISCOVERIES.map((d, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: d.title,
                url: makeAbsoluteUrl(origin, getDiscoveryPath(d)),
              })),
            },
          },
        ],
      },
      staticH1: 'Discover Beyond Routine',
      staticSummary: description,
      staticLinks: DISCOVERIES.map((d) => ({ href: getDiscoveryPath(d), label: d.title })),
      indexable: true,
      priority: '0.9',
      changefreq: 'weekly',
      lastmod: getLatestDiscoveryDate(DISCOVERIES),
    };
  }

  // 3. CATEGORY WORLD PAGES
  if (CATEGORY_IDS.includes(parts[0] as CategoryId) && parts.length === 1) {
    const cat = CATEGORIES.find((c) => c.id === parts[0])!;
    const seo = CATEGORY_SEO[cat.id];
    const items = DISCOVERIES.filter((d) => d.category === cat.id);
    const canonicalPath = cat.route;
    return {
      path: canonicalPath,
      canonicalPath,
      canonicalUrl: makeAbsoluteUrl(origin, canonicalPath),
      title: formatTitle(seo.title),
      description: formatDescription(seo.description),
      keywords: seo.keywords,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      ogType: 'website',
      ogImage: cat.image,
      ogImageAlt: cat.imageAlt,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          webSiteRef,
          makeBreadcrumbs(origin, [
            { name: 'Home', path: '/' },
            { name: cat.name, path: canonicalPath },
          ]),
          {
            '@type': 'CollectionPage',
            name: cat.name,
            description: seo.description,
            url: makeAbsoluteUrl(origin, canonicalPath),
            inLanguage: 'en',
            image: cat.image,
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: items.length,
              itemListElement: items.map((d, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: d.title,
                description: d.shortIntro,
                url: makeAbsoluteUrl(origin, getDiscoveryPath(d)),
              })),
            },
          },
        ],
      },
      staticH1: cat.name,
      staticSummary: seo.editorialLead,
      staticLinks: [
        ...items.map((d) => ({ href: getDiscoveryPath(d), label: d.title })),
        { href: '/discover', label: `All ${DISCOVERIES.length} Discoveries` },
      ],
      indexable: true,
      priority: '0.9',
      changefreq: 'weekly',
      lastmod: getLatestDiscoveryDate(items),
    };
  }

  // 4. INDIVIDUAL DISCOVERY DETAIL (canonical: /:category/:slug; alias: /discover/:slug)
  if (
    (parts[0] === 'discover' || CATEGORY_IDS.includes(parts[0] as CategoryId)) &&
    parts[1]
  ) {
    const d = DISCOVERIES.find((item) => item.slug === parts[1]);
    if (d) {
      const cat = CATEGORIES.find((c) => c.id === d.category)!;
      const canonicalPath = getDiscoveryPath(d);
      const canonicalUrl = makeAbsoluteUrl(origin, canonicalPath);
      const locationText = d.isOnline ? 'Online worldwide' : `${d.city}, ${d.state}, ${d.country}`;
      const keywords = Array.from(
        new Set([
          ...d.tags,
          cat.name.toLowerCase(),
          d.isOnline ? 'online digital discovery' : `things to do in ${d.city}`,
          d.isOnline ? 'free web archive' : `unusual activities in ${d.city}`,
          ...d.vibe.map((v) => `${v.toLowerCase()} activities`),
        ])
      );

      const safeImg = getSafeDiscoveryImage(d);
      const hasPhoto = Boolean(d.hasVerifiedPhoto && d.image);

      const graph: Record<string, unknown>[] = [
        webSiteRef,
        makeBreadcrumbs(origin, [
          { name: 'Home', path: '/' },
          { name: cat.name, path: cat.route },
          { name: d.title, path: canonicalPath },
        ]),
        {
          '@type': 'Article',
          headline: d.title,
          name: d.title,
          description: d.metaDescription,
          ...(hasPhoto ? { image: [d.image] } : {}),
          inLanguage: 'en',
          isAccessibleForFree: true,
          datePublished: d.lastChecked,
          dateModified: d.lastChecked,
          articleSection: cat.name,
          keywords: keywords.join(', '),
          mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
          author: { '@type': 'Organization', name: SITE_NAME },
          publisher: makeOrganizationSchema(origin),
        },
      ];

      if (!d.isOnline && d.lat != null && d.lng != null) {
        graph.push({
          '@type': d.category === 'hidden-worlds' ? 'TouristAttraction' : 'Place',
          name: d.title,
          description: d.shortIntro,
          ...(hasPhoto ? { image: d.image } : {}),
          ...(d.officialWebsite ? { url: d.officialWebsite } : {}),
          ...(d.socialUrl ? { sameAs: d.socialUrl } : {}),
          ...(d.openingHours ? { openingHours: d.openingHours } : {}),
          ...(d.budgetTier === 'free' ? { isAccessibleForFree: true } : {}),
          address: {
            '@type': 'PostalAddress',
            ...(d.address ? { streetAddress: d.address } : {}),
            addressLocality: d.city,
            addressRegion: d.state,
            addressCountry: d.country,
          },
          geo: {
            '@type': 'GeoCoordinates',
            latitude: d.lat,
            longitude: d.lng,
          },
        });
      } else if (d.isOnline && (d.officialWebsite || d.provider.startsWith('https://'))) {
        graph.push({
          '@type': 'WebApplication',
          name: d.title,
          url: d.officialWebsite || d.provider,
          description: d.shortIntro,
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'All',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        });
      }

      if (d.faq.length > 0) {
        graph.push({
          '@type': 'FAQPage',
          mainEntity: d.faq.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        });
      }

      const related = d.relatedIds
        .map((id) => DISCOVERIES.find((x) => x.id === id))
        .filter((x): x is Discovery => Boolean(x));

      const cityLink =
        !d.isOnline &&
        LOCATIONS[d.country]?.states[d.state]?.cities.some((c) => c.name === d.city)
          ? [{ href: getCityPath(d.country, d.state, d.city), label: `More in ${d.city}` }]
          : [];

      return {
        path: normalized,
        canonicalPath,
        canonicalUrl,
        title: formatTitle(d.seoTitle),
        description: formatDescription(d.metaDescription),
        keywords,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1',
        ogType: 'article',
        ogImage: safeImg.image,
        ogImageAlt: safeImg.alt,
        schema: { '@context': 'https://schema.org', '@graph': graph },
        staticH1: d.title,
        staticSummary: `${d.shortIntro} ${d.description}`,
        staticFacts: [
          `Category: ${cat.name}`,
          `Location: ${locationText}`,
          `Time Required: ${d.timeRequired}`,
          `Budget: ${d.budgetRange}`,
          `Difficulty: ${d.difficulty}`,
          `Best Time: ${d.bestTime}`,
          `Verification: ${d.verificationStatus} (Checked ${d.lastChecked})`,
        ],
        staticLinks: [
          { href: cat.route, label: cat.name },
          ...cityLink,
          ...related.map((r) => ({ href: getDiscoveryPath(r), label: r.title })),
        ],
        indexable: parts[0] !== 'discover',
        priority: '0.8',
        changefreq: 'monthly',
        lastmod: d.lastChecked || DEFAULT_LASTMOD,
      };
    }
  }

  // 5. TRIPS INDEX & SUB-CATEGORY PAGES
  if (normalized === '/trips') {
    const title = 'Trips, Weekend Getaways & Unique Travel Ideas | SIDEQUEST';
    const description =
      'Compare small-group trips, slow weekend getaways, and organised cultural tours in India with honest pricing, itineraries, and verification status.';
    return {
      path: '/trips',
      canonicalPath: '/trips',
      canonicalUrl: makeAbsoluteUrl(origin, '/trips'),
      title,
      description,
      keywords: [
        'unique travel ideas',
        'weekend getaways',
        'group trips India',
        'organised tours',
        'slow travel itineraries',
        'offbeat trips India',
      ],
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      ogType: 'website',
      ogImage: getSafeTripImage(TRIPS[0]).image,
      ogImageAlt: getSafeTripImage(TRIPS[0]).alt,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          webSiteRef,
          makeBreadcrumbs(origin, [
            { name: 'Home', path: '/' },
            { name: 'Trips', path: '/trips' },
          ]),
          {
            '@type': 'CollectionPage',
            name: 'Journeys Worth Taking',
            description,
            url: makeAbsoluteUrl(origin, '/trips'),
            inLanguage: 'en',
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: TRIPS.length,
              itemListElement: TRIPS.map((t, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: t.title,
                url: makeAbsoluteUrl(origin, getTripPath(t)),
              })),
            },
          },
        ],
      },
      staticH1: 'Journeys Worth Taking',
      staticSummary: description,
      staticLinks: [
        { href: '/trips/group-trips', label: 'Small-Group Trips' },
        { href: '/trips/weekend-getaways', label: 'Weekend Getaways' },
        { href: '/trips/organised-tours', label: 'Organised Tours' },
        ...TRIPS.map((t) => ({ href: getTripPath(t), label: t.title })),
      ],
      indexable: true,
      priority: '0.9',
      changefreq: 'weekly',
      lastmod: DEFAULT_LASTMOD,
    };
  }

  if (parts[0] === 'trips' && parts[1] && TRIP_SUBPAGES[parts[1]]) {
    const sub = TRIP_SUBPAGES[parts[1]];
    const canonicalPath = `/trips/${parts[1]}`;
    const matching = TRIPS.filter(
      (t) => t.tripCategory === sub.tab || t.tags.includes(sub.tab)
    );
    return {
      path: canonicalPath,
      canonicalPath,
      canonicalUrl: makeAbsoluteUrl(origin, canonicalPath),
      title: formatTitle(sub.title),
      description: formatDescription(sub.description),
      keywords: sub.keywords,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      ogType: 'website',
      ogImage: getSafeTripImage(matching[0] || TRIPS[0]).image,
      ogImageAlt: getSafeTripImage(matching[0] || TRIPS[0]).alt,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          webSiteRef,
          makeBreadcrumbs(origin, [
            { name: 'Home', path: '/' },
            { name: 'Trips', path: '/trips' },
            { name: sub.tab, path: canonicalPath },
          ]),
          {
            '@type': 'CollectionPage',
            name: sub.h1,
            description: sub.description,
            url: makeAbsoluteUrl(origin, canonicalPath),
            inLanguage: 'en',
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: matching.length,
              itemListElement: matching.map((t, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: t.title,
                url: makeAbsoluteUrl(origin, getTripPath(t)),
              })),
            },
          },
        ],
      },
      staticH1: sub.h1,
      staticSummary: sub.lead,
      staticLinks: [
        { href: '/trips', label: 'All Trips' },
        ...matching.map((t) => ({ href: getTripPath(t), label: t.title })),
      ],
      indexable: true,
      priority: '0.8',
      changefreq: 'weekly',
      lastmod: DEFAULT_LASTMOD,
    };
  }

  // 6. INDIVIDUAL TRIP DETAIL
  if (parts[0] === 'trips' && parts[1]) {
    const t = TRIPS.find((x) => x.slug === parts[1]);
    if (t) {
      const canonicalPath = getTripPath(t);
      const canonicalUrl = makeAbsoluteUrl(origin, canonicalPath);
      const fullTripTitle = `${t.title} (${t.days}D/${t.nights}N) | SIDEQUEST`;
      const title = formatTitle(
        fullTripTitle.length <= 62 ? fullTripTitle : `${t.title} | SIDEQUEST`
      );
      const description = formatDescription(
        `${t.destination} ${t.days}-day ${t.tripCategory.toLowerCase()} from ${t.departureCity}. ${t.editorialNote}`
      );
      return {
        path: canonicalPath,
        canonicalPath,
        canonicalUrl,
        title,
        description,
        keywords: [
          t.destination,
          `${t.destination} itinerary`,
          `${t.departureCity} weekend trip`,
          t.tripCategory.toLowerCase(),
          'unique travel ideas India',
          ...t.tags.map((tag) => tag.toLowerCase()),
        ],
        robots: 'index, follow, max-image-preview:large, max-snippet:-1',
        ogType: 'article',
        ogImage: getSafeTripImage(t).image,
        ogImageAlt: getSafeTripImage(t).alt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            webSiteRef,
            makeBreadcrumbs(origin, [
              { name: 'Home', path: '/' },
              { name: 'Trips', path: '/trips' },
              { name: t.title, path: canonicalPath },
            ]),
            {
              '@type': 'TouristTrip',
              name: t.title,
              description,
              url: canonicalUrl,
              ...(t.image ? { image: t.image } : {}),
              touristType: t.tags,
              provider: {
                '@type': 'Organization',
                name: t.organiserName,
                ...(t.organiserUrl ? { url: t.organiserUrl } : {}),
              },
              itinerary: {
                '@type': 'ItemList',
                numberOfItems: t.itinerary.length,
                itemListElement: t.itinerary.map((step, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: `${step.day}: ${step.title}`,
                  description: step.detail,
                })),
              },
            },
          ],
        },
        staticH1: t.title,
        staticSummary: `${t.editorialNote} Departs from ${t.departureCity} (${t.days} Days / ${t.nights} Nights).`,
        staticFacts: [
          `Destination: ${t.destination}, ${t.state}, ${t.country}`,
          `Departure City: ${t.departureCity}`,
          `Organiser: ${t.organiserName}`,
          `Pricing: ${t.pricePerPerson}`,
          `Difficulty: ${t.difficulty}`,
          `Verification: ${t.verificationStatus} (Checked ${t.lastVerified})`,
        ],
        staticLinks: [
          { href: '/trips', label: 'Compare All Trips' },
          ...TRIPS.filter((other) => other.id !== t.id).map((other) => ({
            href: getTripPath(other),
            label: other.title,
          })),
        ],
        indexable: true,
        priority: '0.8',
        changefreq: 'monthly',
        lastmod: t.lastVerified || DEFAULT_LASTMOD,
      };
    }
  }

  // 6a. ADMIN CONSOLE (strictly non-indexable)
  if (normalized === '/admin') {
    return {
      path: '/admin',
      canonicalPath: '/admin',
      canonicalUrl: makeAbsoluteUrl(origin, '/admin'),
      title: 'Admin Sync Console | SIDEQUEST',
      description: 'Internal administrator monitoring dashboard for SIDEQUEST live events synchronization.',
      keywords: ['admin'],
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      schema: { '@context': 'https://schema.org', '@graph': [webSiteRef] },
      staticH1: 'Admin Sync Console',
      staticSummary: 'Restricted administrator access.',
      staticLinks: [{ href: '/', label: 'Return Home' }],
      indexable: false,
      priority: '0.0',
      changefreq: 'monthly',
      lastmod: DEFAULT_LASTMOD,
    };
  }

  // 6b. EVENTS INDEX & EVENT DETAIL
  if (normalized === '/events') {
    const upcoming = getUpcomingEvents().filter(
      (ev) => ev.eventStatus !== 'cancelled' && ev.verificationStatus !== 'Unverified' && !ev.isHidden
    );
    const title = 'Upcoming Events, Festivals & Exhibitions | SIDEQUEST';
    const description = formatDescription(
      `Browse ${upcoming.length} upcoming verified festivals, art fairs, book fairs, and cultural events across India with dates, venues, official links, and past archive.`
    );
    return {
      path: '/events',
      canonicalPath: '/events',
      canonicalUrl: makeAbsoluteUrl(origin, '/events'),
      title,
      description,
      keywords: [
        'events India',
        'festivals India 2026 2027',
        'art fairs India',
        'literature festivals India',
        'cultural events',
        'things to do this weekend',
      ],
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      ogType: 'website',
      ogImage: CATEGORIES[0].image,
      ogImageAlt: CATEGORIES[0].imageAlt,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          webSiteRef,
          makeBreadcrumbs(origin, [
            { name: 'Home', path: '/' },
            { name: 'Events', path: '/events' },
          ]),
          {
            '@type': 'CollectionPage',
            name: 'Events & Festivals',
            description,
            url: makeAbsoluteUrl(origin, '/events'),
            inLanguage: 'en',
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: upcoming.length,
              itemListElement: upcoming.map((ev, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: ev.title,
                url: makeAbsoluteUrl(origin, getEventPath(ev)),
              })),
            },
          },
        ],
      },
      staticH1: 'Real Events, Festivals & Exhibitions',
      staticSummary: description,
      staticFacts: [
        `${upcoming.length} upcoming/live listings as of ${TODAY_ISO}`,
        `${EVENTS.length - upcoming.length} archived past edition(s)`,
        'Official organiser links and verification status shown on every listing',
      ],
      staticLinks: EVENTS.map((ev) => ({
        href: getEventPath(ev),
        label: `${ev.title} (${ev.dateDisplay})`,
      })),
      indexable: true,
      priority: '0.9',
      changefreq: 'daily',
      lastmod: TODAY_ISO,
    };
  }

  if (parts[0] === 'events' && parts[1]) {
    const ev: EventItem | undefined = EVENTS.find((x) => x.slug === parts[1]);
    if (ev) {
      const canonicalPath = getEventPath(ev);
      const canonicalUrl = makeAbsoluteUrl(origin, canonicalPath);
      const upcoming = isEventUpcoming(ev);
      const safeImg = getCategoryEditorialBanner(
        ev.category === 'Art Exhibition' || ev.category === 'Workshop'
          ? 'creative-experiments'
          : 'experiences'
      );
      const hasPhoto = Boolean(ev.hasVerifiedPhoto && ev.image);
      const eventSchema: Record<string, unknown> = {
        '@type': 'Event',
        name: ev.title,
        description: ev.metaDescription,
        url: canonicalUrl,
        ...(hasPhoto ? { image: [ev.image] } : {}),
        startDate: ev.startDate,
        endDate: ev.endDate,
        eventStatus: upcoming
          ? 'https://schema.org/EventScheduled'
          : 'https://schema.org/EventCompleted',
        eventAttendanceMode: ev.isOnline
          ? 'https://schema.org/OnlineEventAttendanceMode'
          : 'https://schema.org/OfflineEventAttendanceMode',
        location: ev.isOnline
          ? { '@type': 'VirtualLocation', url: ev.officialUrl }
          : {
              '@type': 'Place',
              name: ev.venueName,
              address: {
                '@type': 'PostalAddress',
                streetAddress: ev.address,
                addressLocality: ev.city,
                addressRegion: ev.state,
                addressCountry: ev.country,
              },
              ...(ev.lat != null && ev.lng != null
                ? {
                    geo: {
                      '@type': 'GeoCoordinates',
                      latitude: ev.lat,
                      longitude: ev.lng,
                    },
                  }
                : {}),
            },
        organizer: {
          '@type': 'Organization',
          name: ev.organizerName,
          url: ev.officialUrl,
        },
      };
      if (ev.budgetTier === 'free') {
        eventSchema.isAccessibleForFree = true;
        eventSchema.offers = {
          '@type': 'Offer',
          price: '0',
          priceCurrency: ev.currency,
          url: ev.ticketUrl || ev.officialUrl,
          availability: upcoming
            ? 'https://schema.org/InStock'
            : 'https://schema.org/SoldOut',
        };
      } else if (ev.ticketUrl) {
        eventSchema.offers = {
          '@type': 'Offer',
          priceCurrency: ev.currency,
          url: ev.ticketUrl,
          availability: upcoming
            ? 'https://schema.org/InStock'
            : 'https://schema.org/SoldOut',
        };
      }

      const cityLink =
        !ev.isOnline &&
        LOCATIONS[ev.country]?.states[ev.state]?.cities.some((c) => c.name === ev.city)
          ? [{ href: getCityPath(ev.country, ev.state, ev.city), label: `More in ${ev.city}` }]
          : [];

      return {
        path: canonicalPath,
        canonicalPath,
        canonicalUrl,
        title: formatTitle(ev.seoTitle),
        description: formatDescription(ev.metaDescription),
        keywords: Array.from(
          new Set([
            ev.title,
            ev.category.toLowerCase(),
            `${ev.city} events`,
            `${ev.state} festivals`,
            ...ev.tags,
          ])
        ),
        robots: 'index, follow, max-image-preview:large, max-snippet:-1',
        ogType: 'article',
        ogImage: hasPhoto ? ev.image : safeImg.image,
        ogImageAlt: hasPhoto ? ev.imageAlt : safeImg.alt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            webSiteRef,
            makeBreadcrumbs(origin, [
              { name: 'Home', path: '/' },
              { name: 'Events', path: '/events' },
              { name: ev.title, path: canonicalPath },
            ]),
            eventSchema,
          ],
        },
        staticH1: ev.title,
        staticSummary: `${ev.shortIntro} ${ev.description}`,
        staticFacts: [
          `Dates: ${ev.dateDisplay} (${upcoming ? 'Upcoming / Live' : 'Past Event Archive'})`,
          `Timings: ${ev.timeDisplay}`,
          `Venue: ${ev.venueName}`,
          `Address: ${ev.address}`,
          `Organiser: ${ev.organizerName}`,
          `Admission: ${ev.priceInfo}`,
          `Verification: ${ev.verificationStatus} (Checked ${ev.lastVerified})`,
        ],
        staticLinks: [
          { href: '/events', label: 'All Events & Festivals' },
          ...cityLink,
        ],
        indexable: true,
        priority: upcoming ? '0.8' : '0.5',
        changefreq: upcoming ? 'weekly' : 'monthly',
        lastmod: ev.lastVerified || TODAY_ISO,
      };
    }
  }

  // 7. COLLECTIONS INDEX & DETAIL
  if (normalized === '/collections') {
    const title = 'Curated Collections: Hobbies, Solo Ideas & Escapes | SIDEQUEST';
    const description =
      'Browse 10 curated lists covering things to do when bored, unusual hobbies, solo activities, creative workshops, and weekend escapes from Mumbai.';
    return {
      path: '/collections',
      canonicalPath: '/collections',
      canonicalUrl: makeAbsoluteUrl(origin, '/collections'),
      title,
      description,
      keywords: [
        'curated collections',
        'things to do when bored',
        'unusual hobbies',
        'solo activities',
        'creative experiences',
        'weekend escapes',
        'interesting corners of the internet',
      ],
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      ogType: 'website',
      ogImage: CATEGORIES[2].image,
      ogImageAlt: CATEGORIES[2].imageAlt,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          webSiteRef,
          makeBreadcrumbs(origin, [
            { name: 'Home', path: '/' },
            { name: 'Collections', path: '/collections' },
          ]),
          {
            '@type': 'CollectionPage',
            name: 'Curated Collections',
            description,
            url: makeAbsoluteUrl(origin, '/collections'),
            inLanguage: 'en',
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: COLLECTIONS.length,
              itemListElement: COLLECTIONS.map((c, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: c.title,
                description: c.subtitle,
                url: makeAbsoluteUrl(origin, getCollectionPath(c.title)),
              })),
            },
          },
        ],
      },
      staticH1: 'Collections',
      staticSummary: description,
      staticLinks: COLLECTIONS.map((c) => ({
        href: getCollectionPath(c.title),
        label: c.title,
      })),
      indexable: true,
      priority: '0.8',
      changefreq: 'weekly',
      lastmod: DEFAULT_LASTMOD,
    };
  }

  if (parts[0] === 'collections' && parts[1]) {
    const c = COLLECTIONS.find(
      (item) => slugifyPath(item.title) === parts[1] || item.id === parts[1]
    );
    if (c) {
      const canonicalPath = getCollectionPath(c.title);
      const members = c.discoveryIds
        .map((id) => DISCOVERIES.find((d) => d.id === id))
        .filter((x): x is Discovery => Boolean(x));
      const title = formatTitle(`${c.title} | SIDEQUEST`);
      const description = formatDescription(
        `${c.subtitle} Explore ${members.length} curated discoveries including ${members
          .slice(0, 2)
          .map((m) => m.title)
          .join(' and ')}.`
      );
      return {
        path: normalized,
        canonicalPath,
        canonicalUrl: makeAbsoluteUrl(origin, canonicalPath),
        title,
        description,
        keywords: [
          c.title.toLowerCase(),
          'curated list',
          'unusual experiences',
          'things to do',
          ...Array.from(new Set(members.flatMap((m) => m.tags))).slice(0, 5),
        ],
        robots: 'index, follow, max-image-preview:large, max-snippet:-1',
        ogType: 'website',
        ogImage: getSafeDiscoveryImage(members[0]).image,
        ogImageAlt: getSafeDiscoveryImage(members[0]).alt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            webSiteRef,
            makeBreadcrumbs(origin, [
              { name: 'Home', path: '/' },
              { name: 'Collections', path: '/collections' },
              { name: c.title, path: canonicalPath },
            ]),
            {
              '@type': 'CollectionPage',
              name: c.title,
              description,
              url: makeAbsoluteUrl(origin, canonicalPath),
              inLanguage: 'en',
              image: getSafeDiscoveryImage(members[0]).image,
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: members.length,
                itemListElement: members.map((m, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: m.title,
                  url: makeAbsoluteUrl(origin, getDiscoveryPath(m)),
                })),
              },
            },
          ],
        },
        staticH1: c.title,
        staticSummary: c.subtitle,
        staticLinks: [
          { href: '/collections', label: 'All Curated Collections' },
          ...members.map((m) => ({ href: getDiscoveryPath(m), label: m.title })),
        ],
        indexable: true,
        priority: '0.8',
        changefreq: 'monthly',
        lastmod: getLatestDiscoveryDate(members),
      };
    }
  }

  // 8. JOURNAL INDEX & ARTICLES
  if (normalized === '/journal') {
    const title = 'The SIDEQUEST Journal — Essays on Curiosity & Hobbies';
    const description =
      'Original essays on unusual hobbies, quiet corners of the internet, creative experiments, and slow analogue leisure worth trying.';
    return {
      path: '/journal',
      canonicalPath: '/journal',
      canonicalUrl: makeAbsoluteUrl(origin, '/journal'),
      title,
      description,
      keywords: [
        'SIDEQUEST Journal',
        'unusual hobbies essays',
        'creative activities guide',
        'interesting websites essay',
        'analogue living',
      ],
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      ogType: 'website',
      ogImage: JOURNAL[0].image,
      ogImageAlt: JOURNAL[0].imageAlt,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          webSiteRef,
          makeBreadcrumbs(origin, [
            { name: 'Home', path: '/' },
            { name: 'Journal', path: '/journal' },
          ]),
          {
            '@type': 'Blog',
            name: 'The SIDEQUEST Journal',
            description,
            url: makeAbsoluteUrl(origin, '/journal'),
            inLanguage: 'en',
            blogPost: JOURNAL.map((j) => ({
              '@type': 'BlogPosting',
              headline: j.title,
              description: j.excerpt,
              datePublished: parseJournalIsoDate(j.date),
              url: makeAbsoluteUrl(origin, getJournalPath(j)),
            })),
          },
        ],
      },
      staticH1: 'The SIDEQUEST Journal',
      staticSummary: description,
      staticLinks: JOURNAL.map((j) => ({ href: getJournalPath(j), label: j.title })),
      indexable: true,
      priority: '0.8',
      changefreq: 'weekly',
      lastmod: DEFAULT_LASTMOD,
    };
  }

  if (parts[0] === 'journal' && parts[1]) {
    const j = JOURNAL.find((x) => x.slug === parts[1]);
    if (j) {
      const canonicalPath = getJournalPath(j);
      const canonicalUrl = makeAbsoluteUrl(origin, canonicalPath);
      const isoDate = parseJournalIsoDate(j.date);
      const wordCount = j.sections
        .map((s) => `${s.h2 || ''} ${s.h3 || ''} ${s.body}`)
        .join(' ')
        .trim()
        .split(/\s+/).length;
      const mentioned = j.relatedDiscoveryIds
        .map((id) => DISCOVERIES.find((d) => d.id === id))
        .filter((x): x is Discovery => Boolean(x));
      return {
        path: canonicalPath,
        canonicalPath,
        canonicalUrl,
        title: formatTitle(j.seoTitle),
        description: formatDescription(j.metaDescription),
        keywords: [
          j.category.toLowerCase(),
          'SIDEQUEST Journal',
          ...Array.from(new Set(mentioned.flatMap((m) => m.tags))).slice(0, 5),
        ],
        robots: 'index, follow, max-image-preview:large, max-snippet:-1',
        ogType: 'article',
        ogImage: j.image,
        ogImageAlt: j.imageAlt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            webSiteRef,
            makeBreadcrumbs(origin, [
              { name: 'Home', path: '/' },
              { name: 'Journal', path: '/journal' },
              { name: j.title, path: canonicalPath },
            ]),
            {
              '@type': 'Article',
              headline: j.title,
              description: j.metaDescription,
              image: [j.image],
              inLanguage: 'en',
              isAccessibleForFree: true,
              datePublished: isoDate,
              dateModified: isoDate,
              wordCount,
              articleSection: j.category,
              mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
              author: { '@type': 'Organization', name: SITE_NAME },
              publisher: makeOrganizationSchema(origin),
            },
          ],
        },
        staticH1: j.title,
        staticSummary: `${j.excerpt} ${j.sections[0]?.body || ''}`,
        staticFacts: [`Section: ${j.category}`, `Published: ${j.date}`, `Read time: ${j.readTime}`],
        staticLinks: [
          { href: '/journal', label: 'All Journal Essays' },
          ...mentioned.map((m) => ({ href: getDiscoveryPath(m), label: m.title })),
        ],
        indexable: true,
        priority: '0.8',
        changefreq: 'monthly',
        lastmod: isoDate,
      };
    }
  }

  // 9. ABOUT
  if (normalized === '/about') {
    const title = 'About SIDEQUEST — Philosophy & Editorial Curation';
    const description =
      'Learn how SIDEQUEST curates unusual experiences, hidden places, hobbies, and trips with transparent verification notes instead of fabricated listings.';
    return {
      path: '/about',
      canonicalPath: '/about',
      canonicalUrl: makeAbsoluteUrl(origin, '/about'),
      title,
      description,
      keywords: ['about SIDEQUEST', 'curated discovery platform', 'editorial curation'],
      robots: 'index, follow',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          webSiteRef,
          makeOrganizationSchema(origin),
          makeBreadcrumbs(origin, [
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ]),
          {
            '@type': 'AboutPage',
            name: 'About SIDEQUEST',
            description,
            url: makeAbsoluteUrl(origin, '/about'),
            inLanguage: 'en',
          },
        ],
      },
      staticH1: 'For the curious, not the conventional.',
      staticSummary: description,
      staticLinks: CATEGORIES.map((c) => ({ href: c.route, label: c.name })),
      indexable: true,
      priority: '0.5',
      changefreq: 'monthly',
      lastmod: DEFAULT_LASTMOD,
    };
  }

  // 10. SAVED & SEARCH (utility / noindex)
  if (normalized === '/saved') {
    return {
      path: '/saved',
      canonicalPath: '/saved',
      canonicalUrl: makeAbsoluteUrl(origin, '/saved'),
      title: 'Saved Discoveries & Bookmarks | SIDEQUEST',
      description:
        'View your locally saved unusual experiences, hidden places, trips, collections, and journal essays stored privately in your browser with no account.',
      keywords: ['saved sidequests', 'bookmarks'],
      robots: 'noindex, follow',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      schema: { '@context': 'https://schema.org', '@graph': [webSiteRef] },
      staticH1: 'Your Saved Sidequests',
      staticSummary: 'Locally saved discoveries, trips, collections, and essays.',
      staticLinks: [{ href: '/discover', label: 'Explore Discoveries' }],
      indexable: false,
      priority: '0.1',
      changefreq: 'monthly',
      lastmod: DEFAULT_LASTMOD,
    };
  }

  if (normalized === '/search') {
    return {
      path: '/search',
      canonicalPath: '/search',
      canonicalUrl: makeAbsoluteUrl(origin, '/search'),
      title: 'Search Experiences, Places & Hobbies | SIDEQUEST',
      description:
        'Search SIDEQUEST across workshops, hidden places, niche hobbies, creative experiments, digital archives, trips, cities, and journal essays.',
      keywords: ['search SIDEQUEST', 'find activities'],
      robots: 'noindex, follow',
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      schema: { '@context': 'https://schema.org', '@graph': [webSiteRef] },
      staticH1: 'Search SIDEQUEST',
      staticSummary: 'Search unusual workshops, cities, hobbies, archives, and trips.',
      staticLinks: CATEGORIES.map((c) => ({ href: c.route, label: c.name })),
      indexable: false,
      priority: '0.1',
      changefreq: 'weekly',
      lastmod: DEFAULT_LASTMOD,
    };
  }

  // 11. LOCATIONS DIRECTORY (/locations & legacy alias /location)
  if (normalized === '/locations' || normalized === '/location') {
    const countries = Object.keys(LOCATIONS);
    const title = 'Explore Destinations: India & Global Guides | SIDEQUEST';
    const description =
      'Browse curated local activities, hidden places, workshops, and weekend trips across 30+ Indian states, cities, and international destinations.';
    return {
      path: normalized,
      canonicalPath: '/locations',
      canonicalUrl: makeAbsoluteUrl(origin, '/locations'),
      title,
      description,
      keywords: [
        'local activities India',
        'things to do by city',
        'hidden places India',
        'weekend trips India',
        'travel guides',
      ],
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      ogType: 'website',
      ogImage: CATEGORIES[1].image,
      ogImageAlt: CATEGORIES[1].imageAlt,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          webSiteRef,
          makeBreadcrumbs(origin, [
            { name: 'Home', path: '/' },
            { name: 'Locations', path: '/locations' },
          ]),
          {
            '@type': 'CollectionPage',
            name: 'Explore India & The World',
            description,
            url: makeAbsoluteUrl(origin, '/locations'),
            inLanguage: 'en',
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: countries.length,
              itemListElement: countries.map((country, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: country,
                url: makeAbsoluteUrl(origin, getCountryPath(country)),
              })),
            },
          },
        ],
      },
      staticH1: 'Explore India & The World',
      staticSummary: description,
      staticLinks: countries.map((c) => ({ href: getCountryPath(c), label: c })),
      indexable: normalized === '/locations',
      priority: '0.8',
      changefreq: 'weekly',
      lastmod: DEFAULT_LASTMOD,
    };
  }

  // 12. COUNTRY / STATE / CITY (/locations/:c[/:s[/:city]] + legacy /:c/:s/:city)
  const geoParts =
    parts[0] === 'locations'
      ? parts.slice(1)
      : parts.length === 3
        ? parts
        : [];

  if (geoParts.length === 1) {
    const entry = Object.entries(LOCATIONS).find(([c]) => slugifyPath(c) === geoParts[0]);
    if (entry) {
      const [country, cData] = entry;
      const canonicalPath = getCountryPath(country);
      const stateNames = Object.keys(cData.states);
      const items = DISCOVERIES.filter((d) => d.country === country);
      const title = formatTitle(`Unusual Things to Do in ${country} | SIDEQUEST`);
      const discoveryWord = items.length === 1 ? 'discovery' : 'discoveries';
      const regionWord = stateNames.length === 1 ? 'region' : 'regions';
      const description = formatDescription(
        items.length > 0
          ? `Explore ${items.length} curated ${discoveryWord}, hidden places, and unusual things to do across ${stateNames.length} ${regionWord} in ${country}, plus local activity guides.`
          : `Discover unusual experiences, hidden places, creative workshops, and local activities across ${stateNames.length} ${regionWord} in ${country} with SIDEQUEST.`
      );
      return {
        path: normalized,
        canonicalPath,
        canonicalUrl: makeAbsoluteUrl(origin, canonicalPath),
        title,
        description,
        keywords: [
          `things to do in ${country}`,
          `hidden places in ${country}`,
          `unusual experiences ${country}`,
          `local activities ${country}`,
          `unique travel ${country}`,
        ],
        robots: 'index, follow, max-image-preview:large, max-snippet:-1',
        ogType: 'website',
        ogImage: getSafeDiscoveryImage(items[0]).image,
        ogImageAlt: getSafeDiscoveryImage(items[0]).alt,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            webSiteRef,
            makeBreadcrumbs(origin, [
              { name: 'Home', path: '/' },
              { name: 'Locations', path: '/locations' },
              { name: country, path: canonicalPath },
            ]),
            {
              '@type': 'CollectionPage',
              name: `${country} Discovery Guide`,
              description,
              url: makeAbsoluteUrl(origin, canonicalPath),
              inLanguage: 'en',
              about: { '@type': 'Country', name: country },
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: stateNames.length,
                itemListElement: stateNames.map((st, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: st,
                  url: makeAbsoluteUrl(origin, getStatePath(country, st)),
                })),
              },
            },
          ],
        },
        staticH1: country,
        staticSummary: description,
        staticLinks: [
          ...stateNames.map((st) => ({ href: getStatePath(country, st), label: st })),
          ...items.map((d) => ({ href: getDiscoveryPath(d), label: d.title })),
        ],
        indexable: true,
        priority: items.length > 0 ? '0.7' : '0.5',
        changefreq: 'monthly',
        lastmod: DEFAULT_LASTMOD,
      };
    }
  }

  if (geoParts.length === 2) {
    const cEntry = Object.entries(LOCATIONS).find(([c]) => slugifyPath(c) === geoParts[0]);
    if (cEntry) {
      const [country, cData] = cEntry;
      const sEntry = Object.entries(cData.states).find(([s]) => slugifyPath(s) === geoParts[1]);
      if (sEntry) {
        const [st, sData] = sEntry;
        const canonicalPath = getStatePath(country, st);
        const items = DISCOVERIES.filter((d) => d.country === country && d.state === st);
        const trips = TRIPS.filter((t) => t.country === country && t.state === st);
        const cityList = sData.cities.map((c) => c.name);
        const title = formatTitle(`Hidden Places & Things to Do in ${st} | SIDEQUEST`);
        const selectedCities: string[] = [];
        for (const ci of cityList.slice(0, 4)) {
          const candidate = [...selectedCities, ci].join(', ');
          const test = `Discover unusual experiences, hidden places, creative workshops, and weekend getaways across ${candidate} in ${st}, ${country} with SIDEQUEST.`;
          if (selectedCities.length === 0 || test.length <= 160) {
            selectedCities.push(ci);
          } else {
            break;
          }
        }
        const description = ensureDescriptionRange(
          `Discover unusual experiences, hidden places, creative workshops, and weekend getaways across ${selectedCities.join(', ')} in ${st}, ${country}.`,
          'Plan your next curiosity-led outing with SIDEQUEST.'
        );
        return {
          path: normalized,
          canonicalPath,
          canonicalUrl: makeAbsoluteUrl(origin, canonicalPath),
          title,
          description,
          keywords: [
            `things to do in ${st}`,
            `hidden places in ${st}`,
            `weekend experiences ${st}`,
            `${st} travel ideas`,
            ...cityList.slice(0, 4).map((c) => `things to do in ${c}`),
          ],
          robots: 'index, follow, max-image-preview:large, max-snippet:-1',
          ogType: 'website',
          ogImage: getSafeDiscoveryImage(items[0]).image,
          ogImageAlt: getSafeDiscoveryImage(items[0]).alt,
          schema: {
            '@context': 'https://schema.org',
            '@graph': [
              webSiteRef,
              makeBreadcrumbs(origin, [
                { name: 'Home', path: '/' },
                { name: 'Locations', path: '/locations' },
                { name: country, path: getCountryPath(country) },
                { name: st, path: canonicalPath },
              ]),
              {
                '@type': 'CollectionPage',
                name: `${st}, ${country}`,
                description,
                url: makeAbsoluteUrl(origin, canonicalPath),
                inLanguage: 'en',
                about: {
                  '@type': 'AdministrativeArea',
                  name: st,
                  containedInPlace: { '@type': 'Country', name: country },
                },
                mainEntity: {
                  '@type': 'ItemList',
                  numberOfItems: sData.cities.length,
                  itemListElement: sData.cities.map((ci, idx) => ({
                    '@type': 'ListItem',
                    position: idx + 1,
                    name: ci.name,
                    url: makeAbsoluteUrl(origin, getCityPath(country, st, ci.name)),
                  })),
                },
              },
            ],
          },
          staticH1: st,
          staticSummary: description,
          staticLinks: [
            ...sData.cities.map((ci) => ({
              href: getCityPath(country, st, ci.name),
              label: ci.name,
            })),
            ...items.map((d) => ({ href: getDiscoveryPath(d), label: d.title })),
            ...trips.map((t) => ({ href: getTripPath(t), label: t.title })),
          ],
          indexable: true,
          priority: items.length > 0 || trips.length > 0 ? '0.7' : '0.4',
          changefreq: 'monthly',
          lastmod: DEFAULT_LASTMOD,
        };
      }
    }
  }

  if (geoParts.length === 3) {
    const cEntry = Object.entries(LOCATIONS).find(([c]) => slugifyPath(c) === geoParts[0]);
    if (cEntry) {
      const [country, cData] = cEntry;
      const sEntry = Object.entries(cData.states).find(([s]) => slugifyPath(s) === geoParts[1]);
      if (sEntry) {
        const [st, sData] = sEntry;
        const city = sData.cities.find((ci) => slugifyPath(ci.name) === geoParts[2]);
        if (city) {
          const canonicalPath = getCityPath(country, st, city.name);
          const cityDiscoveries = DISCOVERIES.filter((d) => d.city === city.name);
          const cityTrips = TRIPS.filter(
            (t) => t.departureCity === city.name || t.city === city.name
          );
          const intro =
            city.intro ||
            `Curated workshops, overlooked spaces, and weekend departures around ${city.name}, ${st}.`;
          const fullCityTitle = `Things to Do & Hidden Places in ${city.name} | SIDEQUEST`;
          const title = formatTitle(
            fullCityTitle.length <= 60
              ? fullCityTitle
              : `Things to Do in ${city.name} | SIDEQUEST`
          );
          const description = ensureDescriptionRange(
            `${intro} Explore unusual experiences, local activities, and weekend ideas in ${city.name}.`,
            'Find creative hobbies and hidden places with SIDEQUEST.'
          );
          return {
            path: normalized,
            canonicalPath,
            canonicalUrl: makeAbsoluteUrl(origin, canonicalPath),
            title,
            description,
            keywords: [
              `things to do in ${city.name}`,
              `hidden places in ${city.name}`,
              `unusual experiences ${city.name}`,
              `local activities ${city.name}`,
              `weekend experiences ${city.name}`,
              `${city.name} workshops`,
            ],
            robots: 'index, follow, max-image-preview:large, max-snippet:-1',
            ogType: 'website',
            ogImage: getSafeDiscoveryImage(cityDiscoveries[0]).image,
            ogImageAlt: getSafeDiscoveryImage(cityDiscoveries[0]).alt,
            schema: {
              '@context': 'https://schema.org',
              '@graph': [
                webSiteRef,
                makeBreadcrumbs(origin, [
                  { name: 'Home', path: '/' },
                  { name: 'Locations', path: '/locations' },
                  { name: country, path: getCountryPath(country) },
                  { name: st, path: getStatePath(country, st) },
                  { name: city.name, path: canonicalPath },
                ]),
                {
                  '@type': 'CollectionPage',
                  name: `${city.name} — More Than You Expect`,
                  description,
                  url: makeAbsoluteUrl(origin, canonicalPath),
                  inLanguage: 'en',
                  about: {
                    '@type': 'City',
                    name: city.name,
                    geo: {
                      '@type': 'GeoCoordinates',
                      latitude: city.lat,
                      longitude: city.lng,
                    },
                    containedInPlace: {
                      '@type': 'AdministrativeArea',
                      name: st,
                      containedInPlace: { '@type': 'Country', name: country },
                    },
                  },
                },
              ],
            },
            staticH1: `${city.name} — More Than You Expect.`,
            staticSummary: intro,
            staticLinks: [
              ...cityDiscoveries.map((d) => ({ href: getDiscoveryPath(d), label: d.title })),
              ...cityTrips.map((t) => ({ href: getTripPath(t), label: t.title })),
              { href: getStatePath(country, st), label: `More in ${st}` },
            ],
            indexable: parts[0] === 'locations',
            priority: cityDiscoveries.length > 0 || cityTrips.length > 0 ? '0.8' : '0.4',
            changefreq: 'monthly',
            lastmod: DEFAULT_LASTMOD,
          };
        }
      }
    }
  }

  // Fallback / 404
  return {
    path: normalized,
    canonicalPath: normalized,
    canonicalUrl: makeAbsoluteUrl(origin, normalized),
    title: 'Page Not Found | SIDEQUEST',
    description:
      'That path is not in the SIDEQUEST archive yet. Return to explore unusual experiences, hidden places, hobbies, and digital discoveries.',
    keywords: ['SIDEQUEST', 'page not found'],
    robots: 'noindex, follow',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: DEFAULT_OG_IMAGE_ALT,
    schema: { '@context': 'https://schema.org', '@graph': [webSiteRef] },
    staticH1: 'Page not found',
    staticSummary: "That path isn't in our archive yet.",
    staticLinks: [
      { href: '/', label: 'Return Home' },
      { href: '/discover', label: 'Explore Discoveries' },
    ],
    indexable: false,
    priority: '0.0',
    changefreq: 'monthly',
    lastmod: DEFAULT_LASTMOD,
  };
}

/**
 * Returns every unique canonical indexable route across the entire SIDEQUEST site.
 */
export function getAllIndexablePaths(): string[] {
  const paths: string[] = [
    '/',
    '/discover',
    ...CATEGORIES.map((c) => c.route),
    ...DISCOVERIES.map((d) => getDiscoveryPath(d)),
    '/events',
    ...EVENTS.map((ev) => getEventPath(ev)),
    '/trips',
    '/trips/group-trips',
    '/trips/weekend-getaways',
    '/trips/organised-tours',
    ...TRIPS.map((t) => getTripPath(t)),
    '/collections',
    ...COLLECTIONS.map((c) => getCollectionPath(c.title)),
    '/journal',
    ...JOURNAL.map((j) => getJournalPath(j)),
    '/about',
    '/locations',
  ];

  for (const [country, cData] of Object.entries(LOCATIONS)) {
    paths.push(getCountryPath(country));
    for (const [st, sData] of Object.entries(cData.states)) {
      paths.push(getStatePath(country, st));
      for (const ci of sData.cities) {
        paths.push(getCityPath(country, st, ci.name));
      }
    }
  }

  return Array.from(new Set(paths));
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Applies the resolved PageSEO directly to document <head> during SPA navigation.
 */
export function applyDocumentSEO(seo: PageSEO): void {
  document.title = seo.title;
  upsertMeta('name', 'description', seo.description);
  upsertMeta('name', 'keywords', seo.keywords.join(', '));
  upsertMeta('name', 'robots', seo.robots);
  upsertMeta('name', 'author', SITE_NAME);
  upsertMeta('name', 'application-name', SITE_NAME);
  upsertMeta('name', 'theme-color', '#F4F1EA');
  upsertMeta('property', 'og:type', seo.ogType);
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:locale', 'en_IN');
  upsertMeta('property', 'og:title', seo.title);
  upsertMeta('property', 'og:description', seo.description);
  upsertMeta('property', 'og:url', seo.canonicalUrl);
  upsertMeta('property', 'og:image', seo.ogImage);
  upsertMeta('property', 'og:image:alt', seo.ogImageAlt);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', seo.title);
  upsertMeta('name', 'twitter:description', seo.description);
  upsertMeta('name', 'twitter:image', seo.ogImage);
  upsertMeta('name', 'twitter:image:alt', seo.ogImageAlt);

  let canon = document.querySelector('link[rel="canonical"]');
  if (!canon) {
    canon = document.createElement('link');
    canon.setAttribute('rel', 'canonical');
    document.head.appendChild(canon);
  }
  canon.setAttribute('href', seo.canonicalUrl);

  let ldEl = document.getElementById('sq-jsonld');
  if (!ldEl) {
    ldEl = document.createElement('script');
    ldEl.setAttribute('type', 'application/ld+json');
    ldEl.setAttribute('id', 'sq-jsonld');
    document.head.appendChild(ldEl);
  }
  ldEl.textContent = JSON.stringify(seo.schema);
}
