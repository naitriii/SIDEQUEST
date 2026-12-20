import type { EventItem, EventLifecycleStatus, EventTicketAvailability } from '../../src/types';
import { buildPriceInfo, deriveFreshnessLabel, deriveLifecycleStatus } from '../dedupe';
import {
  type AdapterFetchResult,
  type EventProviderAdapter,
  type FetchEventsContext,
  isSafeHttpUrl,
  slugifyEventTitle,
} from '../types';

const EB_API_BASE = 'https://www.eventbriteapi.com/v3';

interface EbEvent {
  id?: string;
  name?: { text?: string };
  description?: { text?: string };
  url?: string;
  start?: { timezone?: string; local?: string; utc?: string };
  end?: { timezone?: string; local?: string; utc?: string };
  status?: string;
  is_free?: boolean;
  online_event?: boolean;
  currency?: string;
  logo?: { url?: string };
  venue?: {
    name?: string;
    address?: {
      localized_address_display?: string;
      city?: string;
      region?: string;
      country?: string;
      latitude?: string;
      longitude?: string;
    };
  };
  organizer?: {
    name?: string;
    url?: string;
  };
}

function mapEbStatus(status: string | undefined): {
  eventStatus: EventLifecycleStatus;
  ticketAvailability: EventTicketAvailability;
} {
  const s = (status || '').toLowerCase();
  if (s === 'canceled' || s === 'cancelled') {
    return { eventStatus: 'cancelled', ticketAvailability: 'cancelled' };
  }
  if (s === 'postponed') {
    return { eventStatus: 'postponed', ticketAvailability: 'postponed' };
  }
  if (s === 'ended' || s === 'completed') {
    return { eventStatus: 'expired', ticketAvailability: 'unknown' };
  }
  if (s === 'started') {
    return { eventStatus: 'live', ticketAvailability: 'available' };
  }
  return { eventStatus: 'scheduled', ticketAvailability: 'available' };
}

function normalizeEbEvent(ev: EbEvent, nowIso: string): EventItem | null {
  const title = ev.name?.text?.trim() || '';
  const officialUrl = isSafeHttpUrl(ev.url);
  if (!ev.id || !title || !officialUrl) return null;

  const startLocal = ev.start?.local || '';
  const endLocal = ev.end?.local || startLocal;
  const startDate = startLocal ? startLocal.slice(0, 10) : '';
  const endDate = endLocal ? endLocal.slice(0, 10) : startDate;
  const timezone = ev.start?.timezone || 'UTC';
  const city = ev.venue?.address?.city || (ev.online_event ? 'Online' : '');
  const state = ev.venue?.address?.region || (ev.online_event ? 'Global' : '');
  const country = ev.venue?.address?.country || (ev.online_event ? 'Global' : '');
  if (!city || !country) return null;

  const currency = (ev.currency || 'USD').toUpperCase();
  const isFree = ev.is_free === true;
  const builtPrice = buildPriceInfo(
    isFree ? 0 : null,
    null,
    isFree ? 'free' : 'unavailable',
    currency
  );
  const statusInfo = mapEbStatus(ev.status);
  const latNum = ev.venue?.address?.latitude ? Number(ev.venue.address.latitude) : NaN;
  const lngNum = ev.venue?.address?.longitude ? Number(ev.venue.address.longitude) : NaN;
  const image = isSafeHttpUrl(ev.logo?.url);

  const item: EventItem = {
    id: `eb-${ev.id}`,
    providerEventId: ev.id,
    sourceName: 'eventbrite',
    sourceReferences: [
      {
        provider: 'eventbrite',
        providerEventId: ev.id,
        url: officialUrl,
        fetchedAt: nowIso,
        role: 'ticketing',
      },
    ],
    title,
    slug: slugifyEventTitle(`${title}-${city}-${ev.id.slice(-5)}`),
    category: 'Workshops & Community',
    organizerName: ev.organizer?.name || 'Eventbrite Organiser',
    organizerUrl: isSafeHttpUrl(ev.organizer?.url) || undefined,
    venueName: ev.venue?.name || (ev.online_event ? 'Online Event' : `${city} Venue`),
    shortIntro: (ev.description?.text || `${title} in ${city}.`).slice(0, 180),
    description: ev.description?.text?.trim() || `${title} published via Eventbrite.`,
    address: ev.venue?.address?.localized_address_display || `${city}, ${country}`,
    city,
    state,
    country,
    lat: Number.isFinite(latNum) ? latNum : null,
    lng: Number.isFinite(lngNum) ? lngNum : null,
    startDate,
    endDate,
    startDateTime: ev.start?.utc || null,
    endDateTime: ev.end?.utc || null,
    timezone,
    dateDisplay: startDate ? (endDate !== startDate ? `${startDate} – ${endDate}` : startDate) : 'Date not confirmed yet',
    timeDisplay: startLocal.length >= 16 ? `${startLocal.slice(11, 16)} (${timezone})` : 'See official listing for timings',
    officialUrl,
    ticketUrl: officialUrl,
    priceInfo: builtPrice.priceInfo,
    minPrice: isFree ? 0 : null,
    maxPrice: null,
    priceType: builtPrice.normalizedType,
    ticketAvailability: statusInfo.ticketAvailability,
    budgetTier: builtPrice.budgetTier,
    currency,
    isOnline: Boolean(ev.online_event),
    indoorOutdoor: ev.online_event ? 'Online' : 'Indoor',
    durationBucket: '2-3-hours',
    tags: [city.toLowerCase(), 'eventbrite', isFree ? 'free' : 'ticketed'],
    sourceUrls: [officialUrl],
    verificationStatus: startDate ? 'Verified' : 'Unverified',
    eventStatus: statusInfo.eventStatus,
    lastVerified: nowIso.slice(0, 10),
    firstDiscoveredAt: nowIso,
    lastSourceUpdateAt: nowIso,
    lastCheckedAt: nowIso,
    availabilityNote: 'Retrieved via scoped Eventbrite API v3 organiser/venue endpoint.',
    changeHistory: [],
    isHidden: false,
    image,
    imageAlt: `${title} in ${city}`,
    hasVerifiedPhoto: Boolean(image),
    seoTitle: `${title} in ${city} — Dates & Registration | SIDEQUEST`,
    metaDescription: `${title} hosted by ${ev.organizer?.name || 'verified organiser'}. Official details via Eventbrite on SIDEQUEST.`,
  };

  item.eventStatus = deriveLifecycleStatus(item, nowIso);
  item.freshnessLabel = deriveFreshnessLabel(item, nowIso);
  return item;
}

export const eventbriteAdapter: EventProviderAdapter = {
  id: 'eventbrite',
  name: 'Eventbrite API v3 (Scoped)',
  type: 'scoped-api',
  role: 'ticketing',
  coverageSummary: 'Scoped to authorised organiser IDs and venue IDs only. Global /v3/events/search/ was shut down by Eventbrite in Feb 2020.',
  pricingTier: 'Free OAuth Private Token (scoped endpoints)',
  rateLimitNote: 'Standard Eventbrite API v3 per-token hourly limits.',
  docsUrl: 'https://www.eventbrite.com/platform/api/',
  attributionRequired: 'Link directly to official Eventbrite event URL.',
  defaultIntervalHours: 6,
  hasCredentials: () =>
    Boolean(
      (process.env.EVENTBRITE_TOKEN || '').trim() &&
        ((process.env.EVENTBRITE_ORG_IDS || '').trim() ||
          (process.env.EVENTBRITE_VENUE_IDS || '').trim())
    ),
  async fetchEvents(ctx: FetchEventsContext): Promise<AdapterFetchResult> {
    const token = (process.env.EVENTBRITE_TOKEN || '').trim();
    const orgIds = (process.env.EVENTBRITE_ORG_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s));
    const venueIds = (process.env.EVENTBRITE_VENUE_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s));

    if (!token || (orgIds.length === 0 && venueIds.length === 0)) {
      return {
        events: [],
        status: 'needs_credentials',
        rateLimitErrors: 0,
        errorCount: 0,
        message: 'Waiting for EVENTBRITE_TOKEN plus scoped EVENTBRITE_ORG_IDS or EVENTBRITE_VENUE_IDS (public search was deprecated by Eventbrite in 2020).',
        lastError: null,
      };
    }

    const targets = [
      ...orgIds.map((id) => `${EB_API_BASE}/organizations/${id}/events/?expand=venue,organizer&status=live,started,canceled,postponed`),
      ...venueIds.map((id) => `${EB_API_BASE}/venues/${id}/events/?expand=venue,organizer&status=live,started,canceled,postponed`),
    ];

    const events: EventItem[] = [];
    let rateLimitErrors = 0;
    let errorCount = 0;
    let lastError: string | null = null;

    for (const url of targets) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), ctx.timeoutMs);
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.status === 429) {
          rateLimitErrors += 1;
          lastError = 'Eventbrite rate limit reached';
          continue;
        }
        if (!res.ok) {
          errorCount += 1;
          lastError = `Eventbrite HTTP ${res.status}`;
          continue;
        }
        const json = (await res.json()) as { events?: EbEvent[] };
        for (const row of json.events || []) {
          const item = normalizeEbEvent(row, ctx.nowIso);
          if (item) events.push(item);
        }
      } catch (err) {
        errorCount += 1;
        lastError = err instanceof Error ? err.message : 'Eventbrite request failed';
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
      message: `Retrieved ${events.length} events from ${targets.length} authorised Eventbrite organiser/venue feeds.`,
      lastError,
    };
  },
};
