import type { EventItem } from '../../src/types';
import { buildPriceInfo, deriveFreshnessLabel, deriveLifecycleStatus } from '../dedupe';
import {
  type AdapterFetchResult,
  type EventProviderAdapter,
  type FetchEventsContext,
  isSafeHttpUrl,
  slugifyEventTitle,
} from '../types';

const DEFAULT_ALLEVENTS_BASE = 'https://api.allevents.in/events/list/';

interface AeEventRow {
  event_id?: string | number;
  eventname?: string;
  eventname_raw?: string;
  event_url?: string;
  share_url?: string;
  description?: string;
  banner_url?: string;
  thumb_url_large?: string;
  start_time?: number;
  end_time?: number;
  start_time_display?: string;
  end_time_display?: string;
  location?: string;
  venue?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    latitude?: number | string;
    longitude?: number | string;
    full_address?: string;
  };
  tickets?: {
    has_tickets?: boolean;
    ticket_url?: string;
    ticket_currency?: string;
    min_ticket_price?: number;
    max_ticket_price?: number;
  };
  categories?: string[];
  label?: string;
  organizer?: {
    name?: string;
    url?: string;
  };
}

function currencyForCountry(countryCode: string): string {
  switch (countryCode) {
    case 'IN': return 'INR';
    case 'GB': return 'GBP';
    case 'US': return 'USD';
    case 'AE': return 'AED';
    case 'SG': return 'SGD';
    case 'TH': return 'THB';
    case 'ID': return 'IDR';
    case 'FR':
    case 'NL': return 'EUR';
    case 'JP': return 'JPY';
    default: return 'USD';
  }
}

function normalizeAllEventsRow(
  row: AeEventRow,
  nowIso: string,
  target: { city: string; state: string; country: string; countryCode: string; timezone: string }
): EventItem | null {
  const idStr = row.event_id ? String(row.event_id) : '';
  const title = (row.eventname_raw || row.eventname || '').trim();
  const officialUrl = isSafeHttpUrl(row.event_url || row.share_url);
  if (!idStr || !title || !officialUrl) return null;

  const startMs = typeof row.start_time === 'number' ? row.start_time * 1000 : NaN;
  const endMs = typeof row.end_time === 'number' ? row.end_time * 1000 : startMs;
  const startDateTime = Number.isFinite(startMs) ? new Date(startMs).toISOString() : null;
  const endDateTime = Number.isFinite(endMs) ? new Date(endMs).toISOString() : startDateTime;
  const startDate = startDateTime ? startDateTime.slice(0, 10) : '';
  const endDate = endDateTime ? endDateTime.slice(0, 10) : startDate;

  const currency = (row.tickets?.ticket_currency || currencyForCountry(target.countryCode)).toUpperCase();
  const minPrice = typeof row.tickets?.min_ticket_price === 'number' ? row.tickets.min_ticket_price : null;
  const maxPrice = typeof row.tickets?.max_ticket_price === 'number' ? row.tickets.max_ticket_price : null;
  const priceType =
    minPrice === 0 && (maxPrice === 0 || maxPrice === null)
      ? 'free'
      : minPrice !== null && maxPrice !== null && maxPrice > minPrice
        ? 'range'
        : minPrice !== null
          ? 'starting-from'
          : 'unavailable';
  const builtPrice = buildPriceInfo(minPrice, maxPrice, priceType, currency);

  const city = row.venue?.city || target.city;
  const state = row.venue?.state || target.state;
  const country = row.venue?.country || target.country;
  const latNum = row.venue?.latitude !== undefined ? Number(row.venue.latitude) : NaN;
  const lngNum = row.venue?.longitude !== undefined ? Number(row.venue.longitude) : NaN;
  const image = isSafeHttpUrl(row.banner_url || row.thumb_url_large);
  const category = row.categories?.[0] || 'Workshops & Community';

  const item: EventItem = {
    id: `ae-${idStr}`,
    providerEventId: idStr,
    sourceName: 'allevents',
    sourceReferences: [
      {
        provider: 'allevents',
        providerEventId: idStr,
        url: officialUrl,
        fetchedAt: nowIso,
        role: 'aggregator',
      },
    ],
    title,
    slug: slugifyEventTitle(`${title}-${city}-${idStr.slice(-5)}`),
    category,
    organizerName: row.organizer?.name || `${city} Event Organiser`,
    organizerUrl: isSafeHttpUrl(row.organizer?.url) || undefined,
    venueName: row.location || row.venue?.street || `${city} Venue`,
    shortIntro: (row.description || `${title} in ${city}.`).replace(/<[^>]+>/g, '').slice(0, 180),
    description:
      (row.description || `${title} in ${city}. Verified via AllEvents API.`).replace(/<[^>]+>/g, '').trim(),
    address: row.venue?.full_address || [row.location, city, state, country].filter(Boolean).join(', '),
    city,
    state,
    country,
    lat: Number.isFinite(latNum) ? latNum : null,
    lng: Number.isFinite(lngNum) ? lngNum : null,
    startDate,
    endDate,
    startDateTime,
    endDateTime,
    timezone: target.timezone,
    dateDisplay: row.start_time_display || (startDate || 'Date not confirmed yet'),
    timeDisplay: row.start_time_display || 'See official listing for timings',
    officialUrl,
    ticketUrl: isSafeHttpUrl(row.tickets?.ticket_url) || officialUrl,
    priceInfo: builtPrice.priceInfo,
    minPrice,
    maxPrice,
    priceType: builtPrice.normalizedType,
    ticketAvailability: row.tickets?.has_tickets ? 'available' : 'unknown',
    budgetTier: builtPrice.budgetTier,
    currency,
    isOnline: /online|virtual|webinar/i.test(`${row.location || ''} ${title}`),
    indoorOutdoor: 'Check venue details',
    durationBucket: '2-3-hours',
    tags: [...(row.categories || []).map((c) => c.toLowerCase()), city.toLowerCase(), 'allevents'],
    sourceUrls: [officialUrl],
    verificationStatus: startDate ? 'Verified' : 'Unverified',
    eventStatus: startDate ? 'scheduled' : 'date-unconfirmed',
    lastVerified: nowIso.slice(0, 10),
    firstDiscoveredAt: nowIso,
    lastSourceUpdateAt: nowIso,
    lastCheckedAt: nowIso,
    availabilityNote: 'Retrieved via authorised AllEvents API.',
    changeHistory: [],
    isHidden: false,
    image,
    imageAlt: `${title} in ${city}`,
    hasVerifiedPhoto: Boolean(image),
    seoTitle: `${title} in ${city} — Dates & Details | SIDEQUEST`,
    metaDescription: `${title} in ${city}. Schedule, venue and registration link aggregated via AllEvents on SIDEQUEST.`,
  };

  item.eventStatus = deriveLifecycleStatus(item, nowIso);
  item.freshnessLabel = deriveFreshnessLabel(item, nowIso);
  return item;
}

export const allEventsAdapter: EventProviderAdapter = {
  id: 'allevents',
  name: 'AllEvents API',
  type: 'live-api',
  role: 'aggregator',
  coverageSummary: 'Broad global and Indian city-level event discovery (workshops, flea markets, meetups, festivals).',
  pricingTier: 'Commercial API (starts ~$500/month; trial restricted)',
  rateLimitNote: 'Plan-dependent; enforced per X-API-Key tier.',
  docsUrl: 'https://developer.allevents.in/',
  attributionRequired: 'Attribute AllEvents and link back to official event URL.',
  defaultIntervalHours: 6,
  hasCredentials: () => Boolean((process.env.ALLEVENTS_API_KEY || '').trim()),
  async fetchEvents(ctx: FetchEventsContext): Promise<AdapterFetchResult> {
    const apiKey = (process.env.ALLEVENTS_API_KEY || '').trim();
    if (!apiKey) {
      return {
        events: [],
        status: 'needs_credentials',
        rateLimitErrors: 0,
        errorCount: 0,
        message: 'Waiting for ALLEVENTS_API_KEY (commercial subscription required at developer.allevents.in).',
        lastError: null,
      };
    }

    const baseRaw = (process.env.ALLEVENTS_API_BASE_URL || DEFAULT_ALLEVENTS_BASE).trim();
    const safeBase = isSafeHttpUrl(baseRaw);
    if (!safeBase || !safeBase.startsWith('https://')) {
      return {
        events: [],
        status: 'error',
        rateLimitErrors: 0,
        errorCount: 1,
        message: 'ALLEVENTS_API_BASE_URL must be a valid HTTPS URL.',
        lastError: 'Invalid ALLEVENTS_API_BASE_URL',
      };
    }

    const events: EventItem[] = [];
    let rateLimitErrors = 0;
    let errorCount = 0;
    let lastError: string | null = null;

    for (const target of ctx.cities) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), ctx.timeoutMs);
      try {
        const res = await fetch(safeBase, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-API-Key': apiKey,
          },
          body: JSON.stringify({
            city: target.city,
            state: target.state,
            country: target.country,
            page: 1,
            rows: ctx.urgentOnly ? 15 : 25,
          }),
        });
        if (res.status === 429) {
          rateLimitErrors += 1;
          lastError = `Rate limited on ${target.city}`;
          continue;
        }
        if (!res.ok) {
          errorCount += 1;
          lastError = `HTTP ${res.status} for ${target.city}`;
          continue;
        }
        const json = (await res.json()) as { data?: AeEventRow[] };
        for (const row of json.data || []) {
          const item = normalizeAllEventsRow(row, ctx.nowIso, target);
          if (item) events.push(item);
        }
      } catch (err) {
        errorCount += 1;
        lastError = err instanceof Error ? err.message : `Failed fetching ${target.city}`;
      } finally {
        clearTimeout(timer);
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
      message: `Retrieved ${events.length} events across ${ctx.cities.length} target cities from AllEvents.`,
      lastError,
    };
  },
};
