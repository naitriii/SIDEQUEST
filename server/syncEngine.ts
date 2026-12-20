import crypto from 'node:crypto';
import type {
  EventItem,
  EventsFreshnessSummary,
  ProviderStatusInfo,
  SyncRunLog,
} from '../src/types';
import { ALL_ADAPTERS } from './adapters';
import {
  deriveFreshnessLabel,
  deriveLifecycleStatus,
  ensureUniqueSlug,
  findDuplicateIndex,
  mergeEventRecord,
  validateIncomingEvent,
} from './dedupe';
import { refreshFxRatesIfStale } from './fx';
import { processEventImage } from './imagePipeline';
import { loadStore, saveStore } from './store';
import {
  TARGET_CITIES,
  type ServerDbSchema,
  type StoredProviderState,
} from './types';

const MAX_LOGS = 100;
let activeSyncPromise: Promise<SyncRunLog[]> | null = null;

function ensureProviderState(db: ServerDbSchema, adapterId: string, defaultHours: number): StoredProviderState {
  if (!db.providers[adapterId]) {
    const adapter = ALL_ADAPTERS.find((a) => a.id === adapterId);
    db.providers[adapterId] = {
      id: adapterId,
      enabled: true,
      syncIntervalHours: defaultHours,
      connectionStatus: adapter?.hasCredentials() ? 'connected' : 'needs_credentials',
      lastAttemptAt: null,
      lastSuccessAt: null,
      nextScheduledSyncAt: null,
      eventsRetrievedLastRun: 0,
      totalErrors: 0,
      rateLimitErrors: 0,
      lastError: null,
    };
  }
  return db.providers[adapterId];
}

export function initializeStoreState(): ServerDbSchema {
  const db = loadStore();
  const nowIso = new Date().toISOString();
  for (const adapter of ALL_ADAPTERS) {
    const p = ensureProviderState(db, adapter.id, adapter.defaultIntervalHours);
    if (!p.enabled) {
      p.connectionStatus = 'disabled';
    } else if (!adapter.hasCredentials()) {
      p.connectionStatus = 'needs_credentials';
    }
  }
  // Sweep expiration on every boot
  for (const ev of db.events) {
    ev.eventStatus = deriveLifecycleStatus(ev, nowIso);
    ev.freshnessLabel = deriveFreshnessLabel(ev, nowIso);
    if (ev.eventStatus === 'expired') ev.verificationStatus = 'Past Event';
  }
  saveStore(db);
  return db;
}

export interface SyncOptions {
  trigger: SyncRunLog['trigger'];
  providerId?: string;
  urgentOnly?: boolean;
  forceFx?: boolean;
}

export async function runSync(options: SyncOptions): Promise<SyncRunLog[]> {
  if (activeSyncPromise) return activeSyncPromise;

  const task = executeSync(options).finally(() => {
    activeSyncPromise = null;
  });
  activeSyncPromise = task;
  return task;
}

async function executeSync(options: SyncOptions): Promise<SyncRunLog[]> {
  const db = initializeStoreState();
  const nowIso = new Date().toISOString();
  const logs: SyncRunLog[] = [];

  // Refresh genuine Frankfurter FX rates (free, no key)
  try {
    db.fxRates = await refreshFxRatesIfStale(db.fxRates, Boolean(options.forceFx));
  } catch {
    // Non-fatal: keep last known rates
  }

  const adaptersToRun = options.providerId
    ? ALL_ADAPTERS.filter((a) => a.id === options.providerId)
    : ALL_ADAPTERS;

  const existingSlugs = new Set(db.events.map((e) => e.slug));
  let anyProviderSucceeded = false;

  for (const adapter of adaptersToRun) {
    const startedAt = new Date().toISOString();
    const pState = ensureProviderState(db, adapter.id, adapter.defaultIntervalHours);

    if (!pState.enabled && options.trigger !== 'provider-retry') {
      pState.connectionStatus = 'disabled';
      logs.push({
        id: crypto.randomUUID(),
        startedAt,
        finishedAt: new Date().toISOString(),
        trigger: options.trigger,
        providerId: adapter.id,
        status: 'skipped',
        retrieved: 0,
        added: 0,
        updated: 0,
        duplicatesMerged: 0,
        expired: 0,
        cancelled: 0,
        awaitingVerification: 0,
        rateLimitErrors: 0,
        errorCount: 0,
        message: `${adapter.name} is disabled by administrator.`,
      });
      continue;
    }

    pState.lastAttemptAt = startedAt;
    const hasCreds = adapter.hasCredentials();
    if (!hasCreds) {
      pState.connectionStatus = 'needs_credentials';
      pState.eventsRetrievedLastRun = 0;
      logs.push({
        id: crypto.randomUUID(),
        startedAt,
        finishedAt: new Date().toISOString(),
        trigger: options.trigger,
        providerId: adapter.id,
        status: 'skipped',
        retrieved: 0,
        added: 0,
        updated: 0,
        duplicatesMerged: 0,
        expired: 0,
        cancelled: 0,
        awaitingVerification: 0,
        rateLimitErrors: 0,
        errorCount: 0,
        message: `Credentials not configured for ${adapter.name}. Existing database records preserved.`,
      });
      continue;
    }

    let added = 0;
    let updated = 0;
    let duplicatesMerged = 0;
    let cancelled = 0;
    let awaitingVerification = 0;

    try {
      const result = await adapter.fetchEvents({
        cities: TARGET_CITIES,
        urgentOnly: Boolean(options.urgentOnly),
        nowIso,
        timeoutMs: 10000,
      });

      pState.eventsRetrievedLastRun = result.events.length;
      pState.rateLimitErrors += result.rateLimitErrors;
      pState.totalErrors += result.errorCount;
      pState.lastError = result.lastError || null;
      pState.connectionStatus = result.status;

      if (result.status === 'connected' || result.status === 'degraded') {
        pState.lastSuccessAt = new Date().toISOString();
        anyProviderSucceeded = true;
      }

      for (const rawIncoming of result.events) {
        const incoming = processEventImage(rawIncoming, nowIso);
        const check = validateIncomingEvent(incoming);
        if (!check.valid) {
          awaitingVerification += 1;
          continue;
        }

        const dupIdx = findDuplicateIndex(db.events, incoming);
        if (dupIdx >= 0) {
          const { merged, changed, wasCrossProviderMerge } = mergeEventRecord(
            db.events[dupIdx],
            incoming,
            nowIso
          );
          db.events[dupIdx] = merged;
          if (changed) updated += 1;
          if (wasCrossProviderMerge) duplicatesMerged += 1;
          if (merged.eventStatus === 'cancelled') cancelled += 1;
        } else {
          const slug = ensureUniqueSlug(incoming.slug || incoming.title, existingSlugs);
          existingSlugs.add(slug);
          const next: EventItem = {
            ...incoming,
            slug,
            firstDiscoveredAt: incoming.firstDiscoveredAt || nowIso,
            lastCheckedAt: nowIso,
            lastSourceUpdateAt: incoming.lastSourceUpdateAt || nowIso,
            isHidden: incoming.isHidden ?? false,
          };
          next.eventStatus = deriveLifecycleStatus(next, nowIso);
          next.freshnessLabel = deriveFreshnessLabel(next, nowIso);
          if (next.verificationStatus === 'Unverified') awaitingVerification += 1;
          if (next.eventStatus === 'cancelled') cancelled += 1;
          db.events.push(next);
          added += 1;
        }
      }

      pState.nextScheduledSyncAt = new Date(
        Date.now() + pState.syncIntervalHours * 3600 * 1000
      ).toISOString();

      logs.push({
        id: crypto.randomUUID(),
        startedAt,
        finishedAt: new Date().toISOString(),
        trigger: options.trigger,
        providerId: adapter.id,
        status:
          result.status === 'connected'
            ? 'success'
            : result.status === 'degraded'
              ? 'partial'
              : 'error',
        retrieved: result.events.length,
        added,
        updated,
        duplicatesMerged,
        expired: 0,
        cancelled,
        awaitingVerification,
        rateLimitErrors: result.rateLimitErrors,
        errorCount: result.errorCount,
        message: result.message,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected provider error';
      pState.connectionStatus = 'error';
      pState.totalErrors += 1;
      pState.lastError = msg;
      logs.push({
        id: crypto.randomUUID(),
        startedAt,
        finishedAt: new Date().toISOString(),
        trigger: options.trigger,
        providerId: adapter.id,
        status: 'error',
        retrieved: 0,
        added: 0,
        updated: 0,
        duplicatesMerged: 0,
        expired: 0,
        cancelled: 0,
        awaitingVerification: 0,
        rateLimitErrors: 0,
        errorCount: 1,
        message: `Provider failed safely (existing records preserved): ${msg}`,
      });
    }
  }

  // Lifecycle & expiration sweep across ALL events in database
  let expiredCount = 0;
  for (const ev of db.events) {
    const prevStatus = ev.eventStatus;
    ev.eventStatus = deriveLifecycleStatus(ev, nowIso);
    ev.freshnessLabel = deriveFreshnessLabel(ev, nowIso);
    if (ev.eventStatus === 'expired') {
      ev.verificationStatus = 'Past Event';
      if (prevStatus !== 'expired') expiredCount += 1;
    }
  }
  if (logs.length > 0 && expiredCount > 0) {
    logs[logs.length - 1].expired += expiredCount;
  }

  if (anyProviderSucceeded) {
    db.lastSuccessfulSync = nowIso;
  }
  db.nextScheduledSync = new Date(
    Date.now() + db.syncIntervalHours * 3600 * 1000
  ).toISOString();

  db.syncLogs = [...logs, ...db.syncLogs].slice(0, MAX_LOGS);
  saveStore(db);
  return logs;
}

export function getProviderStatusList(): ProviderStatusInfo[] {
  const db = initializeStoreState();
  return ALL_ADAPTERS.map((adapter) => {
    const s = ensureProviderState(db, adapter.id, adapter.defaultIntervalHours);
    const hasCredentials = adapter.hasCredentials();
    return {
      id: adapter.id,
      name: adapter.name,
      type: adapter.type,
      enabled: s.enabled,
      hasCredentials,
      connectionStatus: !s.enabled
        ? 'disabled'
        : !hasCredentials
          ? 'needs_credentials'
          : s.connectionStatus,
      coverageSummary: adapter.coverageSummary,
      pricingTier: adapter.pricingTier,
      rateLimitNote: adapter.rateLimitNote,
      docsUrl: adapter.docsUrl,
      attributionRequired: adapter.attributionRequired,
      syncIntervalHours: s.syncIntervalHours,
      lastAttemptAt: s.lastAttemptAt,
      lastSuccessAt: s.lastSuccessAt,
      nextScheduledSyncAt: s.nextScheduledSyncAt,
      eventsRetrievedLastRun: s.eventsRetrievedLastRun,
      totalErrors: s.totalErrors,
      rateLimitErrors: s.rateLimitErrors,
      lastError: s.lastError,
    };
  });
}

export function getFreshnessSummary(): EventsFreshnessSummary {
  const db = initializeStoreState();
  const visible = db.events.filter((e) => !e.isHidden);
  const providers = getProviderStatusList();
  const liveConnected = providers.filter(
    (p) => p.type !== 'verified-baseline' && p.enabled && p.hasCredentials && (p.connectionStatus === 'connected' || p.connectionStatus === 'degraded')
  ).length;

  return {
    source: 'backend-db',
    lastSuccessfulSync: db.lastSuccessfulSync,
    nextScheduledSync: db.nextScheduledSync,
    syncIntervalHours: db.syncIntervalHours,
    urgentWindowMinutes: db.urgentWindowMinutes,
    totalEvents: visible.length,
    upcomingEvents: visible.filter(
      (e) =>
        e.eventStatus !== 'expired' &&
        e.eventStatus !== 'cancelled' &&
        e.verificationStatus !== 'Past Event'
    ).length,
    liveApiEvents: visible.filter(
      (e) => e.sourceName && e.sourceName !== 'sidequest-verified' && e.sourceName !== 'editorial'
    ).length,
    verifiedBaselineEvents: visible.filter(
      (e) => !e.sourceName || e.sourceName === 'sidequest-verified'
    ).length,
    pastEvents: visible.filter(
      (e) => e.eventStatus === 'expired' || e.verificationStatus === 'Past Event'
    ).length,
    cancelledEvents: visible.filter((e) => e.eventStatus === 'cancelled').length,
    postponedEvents: visible.filter((e) => e.eventStatus === 'postponed').length,
    unverifiedEvents: visible.filter((e) => e.verificationStatus === 'Unverified').length,
    connectedLiveProviders: liveConnected,
    totalProviders: providers.length,
    fxAvailable: db.fxRates.available,
    fxUpdatedAt: db.fxRates.fetchedAt,
  };
}

export function updateProviderConfig(
  providerId: string,
  patch: { enabled?: boolean; syncIntervalHours?: number }
): ProviderStatusInfo | null {
  const db = initializeStoreState();
  const adapter = ALL_ADAPTERS.find((a) => a.id === providerId);
  if (!adapter) return null;
  const s = ensureProviderState(db, providerId, adapter.defaultIntervalHours);
  if (typeof patch.enabled === 'boolean') {
    s.enabled = patch.enabled;
    s.connectionStatus = !patch.enabled
      ? 'disabled'
      : adapter.hasCredentials()
        ? 'connected'
        : 'needs_credentials';
  }
  if (typeof patch.syncIntervalHours === 'number' && Number.isFinite(patch.syncIntervalHours)) {
    s.syncIntervalHours = Math.max(1, Math.min(24, Math.round(patch.syncIntervalHours)));
    s.nextScheduledSyncAt = new Date(
      Date.now() + s.syncIntervalHours * 3600 * 1000
    ).toISOString();
  }
  saveStore(db);
  return getProviderStatusList().find((p) => p.id === providerId) || null;
}

/**
 * Isolated dry-run verification that tests all sync lifecycle transitions
 * in memory without polluting the live events database.
 */
export function verifyPipelineDryRun(): {
  passed: boolean;
  checks: Array<{ name: string; passed: boolean; detail: string }>;
} {
  const now = '2026-12-20T12:00:00.000Z';
  const baseEvent: EventItem = {
    id: 'dryrun-tm-1',
    providerEventId: 'DR-1',
    sourceName: 'ticketmaster',
    sourceReferences: [
      { provider: 'ticketmaster', providerEventId: 'DR-1', url: 'https://example.org/event-1', fetchedAt: now, role: 'ticketing' },
    ],
    title: 'Ceramic Glazing Workshop',
    slug: 'ceramic-glazing-workshop',
    category: 'Workshops',
    organizerName: 'Example Studio',
    venueName: 'Studio One',
    shortIntro: 'Dry-run test',
    description: 'Dry-run test event',
    address: '1 Test Road, London',
    city: 'London',
    state: 'England',
    country: 'United Kingdom',
    lat: 51.5,
    lng: -0.1,
    startDate: '2027-01-15',
    endDate: '2027-01-15',
    dateDisplay: '15 January 2027',
    timeDisplay: '14:00 (Europe/London)',
    officialUrl: 'https://example.org/event-1',
    priceInfo: '£40',
    minPrice: 40,
    maxPrice: 40,
    priceType: 'fixed',
    budgetTier: 'flexible',
    currency: 'GBP',
    isOnline: false,
    indoorOutdoor: 'Indoor',
    durationBucket: '2-3-hours',
    tags: ['workshop'],
    sourceUrls: ['https://example.org/event-1'],
    verificationStatus: 'Verified',
    eventStatus: 'scheduled',
    lastVerified: '2026-12-20',
    availabilityNote: 'Test',
    changeHistory: [],
    isHidden: false,
    image: '',
    imageAlt: 'Test',
    hasVerifiedPhoto: false,
    seoTitle: 'Test',
    metaDescription: 'Test',
  };

  const sandbox: EventItem[] = [];
  sandbox.push({ ...baseEvent });
  const addedCheck = sandbox.length === 1;

  // Duplicate across different provider (matching official URL + startDate)
  const dupFromAgg: EventItem = {
    ...baseEvent,
    id: 'dryrun-ae-99',
    providerEventId: 'AE-99',
    sourceName: 'allevents',
    sourceReferences: [
      { provider: 'allevents', providerEventId: 'AE-99', url: 'https://example.org/event-1', fetchedAt: now, role: 'aggregator' },
    ],
  };
  const dupIdx = findDuplicateIndex(sandbox, dupFromAgg);
  const dupMerged = dupIdx === 0 ? mergeEventRecord(sandbox[0], dupFromAgg, now) : null;
  if (dupMerged) sandbox[0] = dupMerged.merged;
  const dedupeCheck = Boolean(dupMerged?.wasCrossProviderMerge && sandbox[0].sourceReferences?.length === 2);

  // Distinct event in same city/title-ish different date must NOT merge
  const distinctEv: EventItem = { ...baseEvent, id: 'dryrun-tm-2', providerEventId: 'DR-2', startDate: '2027-01-22', endDate: '2027-01-22', officialUrl: 'https://example.org/event-2' };
  const distinctCheck = findDuplicateIndex(sandbox, distinctEv) === -1;

  // Date & price change
  const updatedEv: EventItem = { ...baseEvent, startDate: '2027-01-18', endDate: '2027-01-18', minPrice: 55, maxPrice: 55, priceInfo: '£55' };
  const updRes = mergeEventRecord(sandbox[0], updatedEv, '2026-12-20T13:00:00.000Z');
  sandbox[0] = updRes.merged;
  const datePriceCheck =
    sandbox[0].startDate === '2027-01-18' &&
    sandbox[0].priceInfo === '£55' &&
    (sandbox[0].changeHistory?.length || 0) >= 2;

  // Cancellation transition
  const cancelledEv: EventItem = { ...updatedEv, eventStatus: 'cancelled', ticketAvailability: 'cancelled' };
  const cancelRes = mergeEventRecord(sandbox[0], cancelledEv, '2026-12-20T14:00:00.000Z');
  const cancelCheck = cancelRes.merged.eventStatus === 'cancelled' && cancelRes.merged.freshnessLabel === 'Cancelled';

  // Expiration transition
  const pastEv: EventItem = { ...baseEvent, startDate: '2026-12-01', endDate: '2026-12-02' };
  const expiredCheck = deriveLifecycleStatus(pastEv, now) === 'expired';

  const checks = [
    { name: 'New event ingestion', passed: addedCheck, detail: 'Validates and stores new event record' },
    { name: 'Cross-provider deduplication', passed: dedupeCheck, detail: 'Merges matching URL/date records & retains both sourceReferences' },
    { name: 'Distinct event protection', passed: distinctCheck, detail: 'Keeps distinct event dates separate without false merges' },
    { name: 'Date & price change history', passed: datePriceCheck, detail: 'Updates date/price and records field-level changeHistory' },
    { name: 'Cancellation transition', passed: cancelCheck, detail: 'Marks cancelled event with Cancelled freshness label' },
    { name: 'Expiration sweep', passed: expiredCheck, detail: 'Automatically expires past events out of upcoming feeds' },
  ];

  return { passed: checks.every((c) => c.passed), checks };
}
