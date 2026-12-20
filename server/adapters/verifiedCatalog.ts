import { EVENTS as CURATED_EVENTS } from '../../src/data/events';
import type { EventItem } from '../../src/types';
import { deriveFreshnessLabel, deriveLifecycleStatus } from '../dedupe';
import type { AdapterFetchResult, EventProviderAdapter, FetchEventsContext } from '../types';

/**
 * Curated official-website verified baseline adapter.
 * Re-checks lifecycle expiration on every sync so expired records automatically
 * transition to Past Event without fabricating live external API status.
 */
export const verifiedCatalogAdapter: EventProviderAdapter = {
  id: 'sidequest-verified',
  name: 'SIDEQUEST Verified Baseline',
  type: 'verified-baseline',
  role: 'official',
  coverageSummary: 'Manually verified real-world Indian and international festivals, biennales, book fairs, and exhibitions.',
  pricingTier: 'Built-in (Official website references)',
  rateLimitNote: 'No external rate limits.',
  docsUrl: 'https://sidequest.app/about',
  attributionRequired: 'Official organiser URLs preserved on every listing.',
  defaultIntervalHours: 6,
  hasCredentials: () => true,
  async fetchEvents(ctx: FetchEventsContext): Promise<AdapterFetchResult> {
    const events: EventItem[] = CURATED_EVENTS.map((ev) => {
      const isFree = /free/i.test(ev.priceInfo) && ev.budgetTier === 'free';
      const item: EventItem = {
        ...ev,
        providerEventId: ev.id,
        sourceName: 'sidequest-verified',
        sourceReferences: ev.sourceUrls.map((u) => ({
          provider: 'sidequest-verified',
          providerEventId: ev.id,
          url: u,
          fetchedAt: ev.lastVerified ? `${ev.lastVerified}T00:00:00.000Z` : ctx.nowIso,
          role: 'official',
        })),
        timezone: ev.country === 'India' ? 'Asia/Kolkata' : ev.timezone || 'UTC',
        startDateTime: ev.startDateTime ?? (ev.startDate ? `${ev.startDate}T00:00:00+05:30` : null),
        endDateTime: ev.endDateTime ?? (ev.endDate ? `${ev.endDate}T23:59:59+05:30` : null),
        priceType: isFree ? 'free' : 'unavailable',
        minPrice: isFree ? 0 : null,
        maxPrice: null,
        firstDiscoveredAt: ev.lastVerified ? `${ev.lastVerified}T00:00:00.000Z` : ctx.nowIso,
        lastSourceUpdateAt: ev.lastVerified ? `${ev.lastVerified}T00:00:00.000Z` : ctx.nowIso,
        lastCheckedAt: ctx.nowIso,
        changeHistory: [],
        isHidden: false,
      };
      item.eventStatus = deriveLifecycleStatus(item, ctx.nowIso);
      item.freshnessLabel = deriveFreshnessLabel(item, ctx.nowIso);
      return item;
    });

    return {
      events,
      status: 'connected',
      rateLimitErrors: 0,
      errorCount: 0,
      message: `Validated ${events.length} curated official-source records (lifecycle & expiration sweep complete).`,
      lastError: null,
    };
  },
};
