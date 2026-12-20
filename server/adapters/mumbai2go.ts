import type { EventItem } from '../../src/types';
import { buildPriceInfo, deriveFreshnessLabel, deriveLifecycleStatus } from '../dedupe';
import {
  type AdapterFetchResult,
  type EventProviderAdapter,
  type FetchEventsContext,
  isSafeHttpUrl,
  slugifyEventTitle,
} from '../types';

interface M2GEventRow {
  id?: string | number;
  title?: string;
  description?: string;
  url?: string;
  ticket_url?: string;
  category?: string;
  organizer?: string;
  venue?: string;
  address?: string;
  start_date?: string;
  end_date?: string;
  time_display?: string;
  min_price?: number;
  max_price?: number;
  currency?: string;
  image?: string;
  lat?: number;
  lng?: number;
  status?: string;
  sponsored?: boolean;
}

export const mumbai2goAdapter: EventProviderAdapter = {
  id: 'mumbai2go',
  name: 'Mumbai2Go Partner API',
  type: 'partner-api',
  role: 'aggregator',
  coverageSummary: 'Mumbai-specific events, workshops, pop-ups and cultural listings (requires direct partner onboarding).',
  pricingTier: 'Partner-issued API credentials (no self-serve public spec)',
  rateLimitNote: 'Defined per partner agreement.',
  docsUrl: 'https://mumbai2go.in/',
  attributionRequired: 'Preserve Mumbai2Go partner attribution and any sponsor labelling.',
  defaultIntervalHours: 6,
  hasCredentials: () =>
    Boolean(
      (process.env.MUMBAI2GO_API_KEY || '').trim() &&
        (process.env.MUMBAI2GO_API_URL || '').trim()
    ),
  async fetchEvents(ctx: FetchEventsContext): Promise<AdapterFetchResult> {
    const apiKey = (process.env.MUMBAI2GO_API_KEY || '').trim();
    const rawUrl = (process.env.MUMBAI2GO_API_URL || '').trim();
    if (!apiKey || !rawUrl) {
      return {
        events: [],
        status: 'needs_credentials',
        rateLimitErrors: 0,
        errorCount: 0,
        message: 'Waiting for MUMBAI2GO_API_KEY and MUMBAI2GO_API_URL from Mumbai2Go partner onboarding.',
        lastError: null,
      };
    }

    const safeUrl = isSafeHttpUrl(rawUrl);
    if (!safeUrl || !safeUrl.startsWith('https://')) {
      return {
        events: [],
        status: 'error',
        rateLimitErrors: 0,
        errorCount: 1,
        message: 'MUMBAI2GO_API_URL must be a valid HTTPS endpoint.',
        lastError: 'Invalid MUMBAI2GO_API_URL',
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ctx.timeoutMs);
    try {
      const res = await fetch(safeUrl, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'X-API-Key': apiKey,
        },
      });
      if (res.status === 429) {
        return {
          events: [],
          status: 'rate_limited',
          rateLimitErrors: 1,
          errorCount: 0,
          message: 'Mumbai2Go rate limit reached.',
          lastError: 'HTTP 429',
        };
      }
      if (!res.ok) {
        return {
          events: [],
          status: 'error',
          rateLimitErrors: 0,
          errorCount: 1,
          message: `Mumbai2Go returned HTTP ${res.status}.`,
          lastError: `HTTP ${res.status}`,
        };
      }

      const payload = (await res.json()) as { events?: M2GEventRow[]; data?: M2GEventRow[] };
      const rows = payload.events || payload.data || [];
      const events: EventItem[] = [];

      for (const row of rows) {
        const idStr = row.id ? String(row.id) : '';
        const title = (row.title || '').trim();
        const officialUrl = isSafeHttpUrl(row.url);
        if (!idStr || !title || !officialUrl) continue;

        const currency = (row.currency || 'INR').toUpperCase();
        const minPrice = typeof row.min_price === 'number' ? row.min_price : null;
        const maxPrice = typeof row.max_price === 'number' ? row.max_price : null;
        const priceType =
          minPrice === 0 && (maxPrice === 0 || maxPrice === null)
            ? 'free'
            : minPrice !== null && maxPrice !== null && maxPrice > minPrice
              ? 'range'
              : minPrice !== null
                ? 'starting-from'
                : 'unavailable';
        const builtPrice = buildPriceInfo(minPrice, maxPrice, priceType, currency);
        const startDate = row.start_date && /^\d{4}-\d{2}-\d{2}$/.test(row.start_date) ? row.start_date : '';
        const endDate = row.end_date && /^\d{4}-\d{2}-\d{2}$/.test(row.end_date) ? row.end_date : startDate;
        const image = isSafeHttpUrl(row.image);

        const item: EventItem = {
          id: `m2g-${idStr}`,
          providerEventId: idStr,
          sourceName: 'mumbai2go',
          sourceReferences: [
            {
              provider: 'mumbai2go',
              providerEventId: idStr,
              url: officialUrl,
              fetchedAt: ctx.nowIso,
              role: 'aggregator',
            },
          ],
          title,
          slug: slugifyEventTitle(`${title}-mumbai-${idStr.slice(-5)}`),
          category: row.category || 'Mumbai Cultural',
          organizerName: row.organizer || 'Mumbai2Go Partner Listing',
          venueName: row.venue || 'Mumbai Venue',
          shortIntro: (row.description || `${title} in Mumbai.`).slice(0, 180),
          description: row.description || `${title} in Mumbai via Mumbai2Go.`,
          address: row.address || 'Mumbai, Maharashtra, India',
          city: 'Mumbai',
          state: 'Maharashtra',
          country: 'India',
          lat: typeof row.lat === 'number' && Number.isFinite(row.lat) ? row.lat : null,
          lng: typeof row.lng === 'number' && Number.isFinite(row.lng) ? row.lng : null,
          startDate,
          endDate,
          startDateTime: startDate ? `${startDate}T00:00:00+05:30` : null,
          endDateTime: endDate ? `${endDate}T23:59:59+05:30` : null,
          timezone: 'Asia/Kolkata',
          dateDisplay: startDate ? (endDate !== startDate ? `${startDate} – ${endDate}` : startDate) : 'Date not confirmed yet',
          timeDisplay: row.time_display || 'See official listing for timings',
          officialUrl,
          ticketUrl: isSafeHttpUrl(row.ticket_url) || officialUrl,
          priceInfo: builtPrice.priceInfo,
          minPrice,
          maxPrice,
          priceType: builtPrice.normalizedType,
          ticketAvailability: row.status === 'cancelled' ? 'cancelled' : 'unknown',
          budgetTier: builtPrice.budgetTier,
          currency,
          isOnline: false,
          indoorOutdoor: 'Check venue details',
          durationBucket: '2-3-hours',
          tags: ['mumbai', 'mumbai2go', row.sponsored ? 'sponsored' : ''].filter(Boolean),
          sourceUrls: [officialUrl],
          verificationStatus: startDate ? 'Verified' : 'Unverified',
          eventStatus: row.status === 'cancelled' ? 'cancelled' : startDate ? 'scheduled' : 'date-unconfirmed',
          lastVerified: ctx.nowIso.slice(0, 10),
          firstDiscoveredAt: ctx.nowIso,
          lastSourceUpdateAt: ctx.nowIso,
          lastCheckedAt: ctx.nowIso,
          availabilityNote: row.sponsored
            ? 'Sponsored partner listing via Mumbai2Go.'
            : 'Partner feed listing via Mumbai2Go.',
          changeHistory: [],
          isHidden: false,
          image,
          imageAlt: `${title} in Mumbai`,
          hasVerifiedPhoto: Boolean(image),
          seoTitle: `${title} in Mumbai — Dates & Details | SIDEQUEST`,
          metaDescription: `${title} in Mumbai. Live details and booking link via Mumbai2Go on SIDEQUEST.`,
        };

        item.eventStatus = deriveLifecycleStatus(item, ctx.nowIso);
        item.freshnessLabel = deriveFreshnessLabel(item, ctx.nowIso);
        events.push(item);
      }

      return {
        events,
        status: 'connected',
        rateLimitErrors: 0,
        errorCount: 0,
        message: `Retrieved ${events.length} Mumbai events from Mumbai2Go.`,
        lastError: null,
      };
    } catch (err) {
      return {
        events: [],
        status: 'error',
        rateLimitErrors: 0,
        errorCount: 1,
        message: 'Failed connecting to Mumbai2Go partner feed.',
        lastError: err instanceof Error ? err.message : 'Request failed',
      };
    } finally {
      clearTimeout(timer);
    }
  },
};
