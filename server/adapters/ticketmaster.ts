import type {
  EventItem,
  EventLifecycleStatus,
  EventTicketAvailability,
} from '../../src/types';
import { buildPriceInfo, deriveFreshnessLabel, deriveLifecycleStatus } from '../dedupe';
import {
  type AdapterFetchResult,
  type EventProviderAdapter,
  type FetchEventsContext,
  isSafeHttpUrl,
  slugifyEventTitle,
} from '../types';

const TM_BASE_URL = 'https://app.ticketmaster.com/discovery/v2/events.json';
const SUPPORTED_COUNTRIES = new Set([
  'US', 'CA', 'MX', 'GB', 'IE', 'FR', 'DE', 'NL', 'ES', 'IT', 'PT',
  'BE', 'AT', 'CH', 'PL', 'SE', 'NO', 'DK', 'FI', 'AU', 'NZ', 'SG',
  'JP', 'AE',
]);

interface TmImage {
  url?: string;
  width?: number;
  height?: number;
  ratio?: string;
}

interface TmEvent {
  id?: string;
  name?: string;
  url?: string;
  info?: string;
  pleaseNote?: string;
  images?: TmImage[];
  dates?: {
    start?: {
      localDate?: string;
      localTime?: string;
      dateTime?: string;
      dateTBD?: boolean;
      dateTBA?: boolean;
      timeTBA?: boolean;
      noSpecificTime?: boolean;
    };
    end?: {
      localDate?: string;
      localTime?: string;
      dateTime?: string;
    };
    timezone?: string;
    status?: {
      code?: string;
    };
  };
  priceRanges?: Array<{
    type?: string;
    currency?: string;
    min?: number;
    max?: number;
  }>;
  classifications?: Array<{
    segment?: { name?: string };
    genre?: { name?: string };
    subGenre?: { name?: string };
  }>;
  accessibility?: { info?: string };
  ageRestrictions?: { legalAgeEnforced?: boolean; ageRuleDescription?: string };
  promoter?: { name?: string };
  _embedded?: {
    venues?: Array<{
      name?: string;
      address?: { line1?: string; line2?: string };
      city?: { name?: string };
      state?: { name?: string; stateCode?: string };
      country?: { name?: string; countryCode?: string };
      postalCode?: string;
      location?: { longitude?: string; latitude?: string };
      timezone?: string;
      url?: string;
      accessibleSeatingDetail?: string;
    }>;
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(url: string, timeoutMs: number): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error(`HTTP ${res.status}`);
        const retryAfter = Number(res.headers.get('retry-after')) || 0;
        const waitMs = Math.max(retryAfter * 1000, 400 * 2 ** attempt);
        if (attempt < 2) {
          await sleep(waitMs);
          continue;
        }
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < 2) {
        await sleep(350 * 2 ** attempt);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Ticketmaster request failed');
}

function mapCategory(ev: TmEvent): { category: string; subcategory?: string } {
  const seg = ev.classifications?.[0]?.segment?.name || '';
  const genre = ev.classifications?.[0]?.genre?.name || '';
  const combined = `${seg} ${genre}`.toLowerCase();
  if (combined.includes('art') || combined.includes('theatre') || combined.includes('theater')) {
    return { category: 'Art & Theatre', subcategory: genre || seg };
  }
  if (combined.includes('music') || combined.includes('concert')) {
    return { category: 'Live Music', subcategory: genre || seg };
  }
  if (combined.includes('comedy')) {
    return { category: 'Comedy & Performance', subcategory: genre || seg };
  }
  if (combined.includes('film') || combined.includes('cinema')) {
    return { category: 'Film & Screening', subcategory: genre || seg };
  }
  if (combined.includes('sport')) {
    return { category: 'Outdoor & Adventure', subcategory: genre || seg };
  }
  return { category: seg || 'Cultural Events', subcategory: genre || undefined };
}

function mapStatus(code: string | undefined): {
  eventStatus: EventLifecycleStatus;
  ticketAvailability: EventTicketAvailability;
} {
  const c = (code || '').toLowerCase();
  if (c === 'cancelled' || c === 'canceled') {
    return { eventStatus: 'cancelled', ticketAvailability: 'cancelled' };
  }
  if (c === 'postponed') {
    return { eventStatus: 'postponed', ticketAvailability: 'postponed' };
  }
  if (c === 'rescheduled') {
    return { eventStatus: 'rescheduled', ticketAvailability: 'rescheduled' };
  }
  if (c === 'offsale') {
    return { eventStatus: 'scheduled', ticketAvailability: 'sold-out' };
  }
  if (c === 'onsale') {
    return { eventStatus: 'scheduled', ticketAvailability: 'available' };
  }
  return { eventStatus: 'scheduled', ticketAvailability: 'unknown' };
}

function pickBestImage(images: TmImage[] | undefined): string {
  if (!Array.isArray(images) || images.length === 0) return '';
  const wide = images
    .filter((i) => i.url && (i.width || 0) >= 640 && i.ratio === '16_9')
    .sort((a, b) => (b.width || 0) - (a.width || 0));
  const best = wide[0] || images.sort((a, b) => (b.width || 0) - (a.width || 0))[0];
  return isSafeHttpUrl(best?.url);
}

function normalizeTmEvent(ev: TmEvent, nowIso: string, fallbackCountry: string, fallbackState: string, fallbackCity: string, fallbackTz: string): EventItem | null {
  if (!ev.id || !ev.name) return null;
  const officialUrl = isSafeHttpUrl(ev.url);
  if (!officialUrl) return null;

  const venue = ev._embedded?.venues?.[0];
  const city = venue?.city?.name || fallbackCity;
  const state = venue?.state?.name || venue?.state?.stateCode || fallbackState;
  const country = venue?.country?.name || fallbackCountry;
  const timezone = ev.dates?.timezone || venue?.timezone || fallbackTz;

  const unconfirmedDate = Boolean(ev.dates?.start?.dateTBD || ev.dates?.start?.dateTBA);
  const startDate = unconfirmedDate ? '' : ev.dates?.start?.localDate || '';
  const endDate = unconfirmedDate ? '' : ev.dates?.end?.localDate || startDate;
  const startDateTime = ev.dates?.start?.dateTime || null;
  const endDateTime = ev.dates?.end?.dateTime || null;

  const priceRange = ev.priceRanges?.[0];
  const currency = (priceRange?.currency || 'USD').toUpperCase();
  const minPrice = typeof priceRange?.min === 'number' ? priceRange.min : null;
  const maxPrice = typeof priceRange?.max === 'number' ? priceRange.max : null;
  const priceType =
    minPrice === 0 && (maxPrice === 0 || maxPrice === null)
      ? 'free'
      : minPrice !== null && maxPrice !== null && maxPrice > minPrice
        ? 'range'
        : minPrice !== null
          ? 'starting-from'
          : 'unavailable';
  const builtPrice = buildPriceInfo(minPrice, maxPrice, priceType, currency);

  const { category, subcategory } = mapCategory(ev);
  const statusInfo = mapStatus(ev.dates?.status?.code);

  const latNum = venue?.location?.latitude ? Number(venue.location.latitude) : NaN;
  const lngNum = venue?.location?.longitude ? Number(venue.location.longitude) : NaN;
  const lat = Number.isFinite(latNum) ? latNum : null;
  const lng = Number.isFinite(lngNum) ? lngNum : null;

  const addressParts = [
    venue?.address?.line1,
    venue?.address?.line2,
    city,
    state,
    venue?.postalCode,
    country,
  ].filter(Boolean);

  const timeDisplay = ev.dates?.start?.timeTBA
    ? 'Time TBA'
    : ev.dates?.start?.noSpecificTime
      ? 'See official listing for timings'
      : ev.dates?.start?.localTime
        ? `${ev.dates.start.localTime.slice(0, 5)} (${timezone})`
        : 'See official listing for timings';

  const dateDisplay = unconfirmedDate || !startDate
    ? 'Date not confirmed yet'
    : endDate && endDate !== startDate
      ? `${startDate} – ${endDate}`
      : startDate;

  const desc = [ev.info, ev.pleaseNote].filter(Boolean).join(' ').trim();
  const shortIntro = (ev.info || `${ev.name} at ${venue?.name || city}.`).slice(0, 180);
  const image = pickBestImage(ev.images);
  const ageRestrictions = ev.ageRestrictions?.ageRuleDescription
    ? ev.ageRestrictions.ageRuleDescription
    : ev.ageRestrictions?.legalAgeEnforced
      ? 'Age restrictions enforced — check official listing'
      : undefined;

  const item: EventItem = {
    id: `tm-${ev.id}`,
    providerEventId: ev.id,
    sourceName: 'ticketmaster',
    sourceReferences: [
      {
        provider: 'ticketmaster',
        providerEventId: ev.id,
        url: officialUrl,
        fetchedAt: nowIso,
        role: 'ticketing',
      },
    ],
    title: ev.name.trim(),
    slug: slugifyEventTitle(`${ev.name}-${city}-${ev.id.slice(-5)}`),
    category,
    subcategory,
    organizerName: ev.promoter?.name || venue?.name || 'Ticketmaster Verified Organiser',
    organizerUrl: isSafeHttpUrl(venue?.url) || undefined,
    venueName: venue?.name || `${city} Venue`,
    shortIntro,
    description: desc || `${ev.name} hosted at ${venue?.name || city}. Verified via Ticketmaster Discovery API.`,
    address: addressParts.join(', ') || `${city}, ${country}`,
    city,
    state,
    country,
    lat,
    lng,
    startDate,
    endDate,
    startDateTime,
    endDateTime,
    timezone,
    dateDisplay,
    timeDisplay,
    officialUrl,
    ticketUrl: officialUrl,
    priceInfo: builtPrice.priceInfo,
    minPrice,
    maxPrice,
    priceType: builtPrice.normalizedType,
    bookingFeeNote: 'Ticket prices exclude platform fees/taxes unless stated on Ticketmaster.',
    ticketAvailability: statusInfo.ticketAvailability,
    budgetTier: builtPrice.budgetTier,
    currency,
    isOnline: false,
    indoorOutdoor: 'Check venue details',
    durationBucket: '2-3-hours',
    accessibility: ev.accessibility?.info || venue?.accessibleSeatingDetail || undefined,
    ageRestrictions,
    tags: [category.toLowerCase(), subcategory?.toLowerCase() || '', city.toLowerCase(), 'ticketmaster'].filter(Boolean),
    sourceUrls: [officialUrl],
    verificationStatus: unconfirmedDate ? 'Unverified' : 'Verified',
    eventStatus: unconfirmedDate ? 'date-unconfirmed' : statusInfo.eventStatus,
    lastVerified: nowIso.slice(0, 10),
    firstDiscoveredAt: nowIso,
    lastSourceUpdateAt: nowIso,
    lastCheckedAt: nowIso,
    availabilityNote:
      statusInfo.eventStatus === 'cancelled'
        ? 'Cancelled according to Ticketmaster.'
        : statusInfo.eventStatus === 'postponed'
          ? 'Postponed according to Ticketmaster.'
          : 'Live listing from Ticketmaster Discovery API v2.',
    changeHistory: [],
    isHidden: false,
    image,
    imageAlt: `${ev.name} in ${city}`,
    hasVerifiedPhoto: Boolean(image),
    seoTitle: `${ev.name} in ${city} — Dates & Tickets | SIDEQUEST`,
    metaDescription: `${ev.name} at ${venue?.name || city}. Live schedule, venue details and official ticket link via SIDEQUEST.`,
  };

  item.eventStatus = deriveLifecycleStatus(item, nowIso);
  item.freshnessLabel = deriveFreshnessLabel(item, nowIso);
  return item;
}

export const ticketmasterAdapter: EventProviderAdapter = {
  id: 'ticketmaster',
  name: 'Ticketmaster Discovery API v2',
  type: 'live-api',
  role: 'ticketing',
  coverageSummary: 'Strong US, UK, EU, Canada, Australia, Singapore & Japan coverage. No native domestic India catalog.',
  pricingTier: 'Free Developer Key (5,000 req/day, 5 req/sec)',
  rateLimitNote: '5 req/sec burst, 5,000 requests/day quota.',
  docsUrl: 'https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/',
  attributionRequired: 'Link directly to official Ticketmaster event page.',
  defaultIntervalHours: 6,
  hasCredentials: () => Boolean((process.env.TICKETMASTER_API_KEY || '').trim()),
  async fetchEvents(ctx: FetchEventsContext): Promise<AdapterFetchResult> {
    const apiKey = (process.env.TICKETMASTER_API_KEY || '').trim();
    if (!apiKey) {
      return {
        events: [],
        status: 'needs_credentials',
        rateLimitErrors: 0,
        errorCount: 0,
        message: 'Waiting for TICKETMASTER_API_KEY in server environment variables.',
        lastError: null,
      };
    }

    const eligibleCities = ctx.cities.filter((c) => SUPPORTED_COUNTRIES.has(c.countryCode));
    const events: EventItem[] = [];
    let rateLimitErrors = 0;
    let errorCount = 0;
    let lastError: string | null = null;

    const startDateTime = ctx.nowIso.replace(/\.\d{3}Z$/, 'Z');
    const endHorizonMs = ctx.urgentOnly
      ? Date.now() + 72 * 3600 * 1000
      : Date.now() + 120 * 24 * 3600 * 1000;
    const endDateTime = new Date(endHorizonMs).toISOString().replace(/\.\d{3}Z$/, 'Z');

    for (const target of eligibleCities) {
      const params = new URLSearchParams({
        apikey: apiKey,
        city: target.city,
        countryCode: target.countryCode,
        startDateTime,
        endDateTime,
        size: ctx.urgentOnly ? '15' : '25',
        sort: 'date,asc',
      });
      const url = `${TM_BASE_URL}?${params.toString()}`;
      try {
        const res = await fetchWithRetry(url, ctx.timeoutMs);
        if (res.status === 429) {
          rateLimitErrors += 1;
          lastError = `Rate limited while fetching ${target.city}`;
          continue;
        }
        if (!res.ok) {
          errorCount += 1;
          lastError = `HTTP ${res.status} for ${target.city}`;
          continue;
        }
        const json = (await res.json()) as { _embedded?: { events?: TmEvent[] } };
        const rows = json._embedded?.events || [];
        for (const row of rows) {
          const normalized = normalizeTmEvent(
            row,
            ctx.nowIso,
            target.country,
            target.state,
            target.city,
            target.timezone
          );
          if (normalized) events.push(normalized);
        }
        // Respect 5 req/sec ceiling gently (~250ms spacing)
        await sleep(260);
      } catch (err) {
        errorCount += 1;
        lastError = err instanceof Error ? err.message : `Failed fetching ${target.city}`;
      }
    }

    const status =
      rateLimitErrors > 0 && events.length === 0
        ? 'rate_limited'
        : errorCount > 0 && events.length === 0
          ? 'error'
          : errorCount > 0 || rateLimitErrors > 0
            ? 'degraded'
            : 'connected';

    return {
      events,
      status,
      rateLimitErrors,
      errorCount,
      message: `Retrieved ${events.length} events across ${eligibleCities.length} supported international cities.`,
      lastError,
    };
  },
};
