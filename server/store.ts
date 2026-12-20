import fs from 'node:fs';
import path from 'node:path';
import { EVENTS as CURATED_EVENTS } from '../src/data/events';
import type { EventItem } from '../src/types';
import { deriveFreshnessLabel, deriveLifecycleStatus } from './dedupe';
import { EMPTY_FX_RATES } from './fx';
import { processEventImage } from './imagePipeline';
import type { ServerDbSchema } from './types';

const STORE_DIR = path.resolve(process.cwd(), 'server-data');
const STORE_PATH = path.join(STORE_DIR, 'events-store.json');

let memoryStore: ServerDbSchema | null = null;

function inferTimezone(country: string): string {
  switch (country) {
    case 'India':
      return 'Asia/Kolkata';
    case 'United Kingdom':
      return 'Europe/London';
    case 'United States':
      return 'America/New_York';
    case 'France':
      return 'Europe/Paris';
    case 'Portugal':
      return 'Europe/Lisbon';
    case 'Singapore':
      return 'Asia/Singapore';
    case 'Japan':
      return 'Asia/Tokyo';
    case 'Australia':
      return 'Australia/Melbourne';
    default:
      return 'UTC';
  }
}

function hydrateBaselineEvents(nowIso: string): EventItem[] {
  return CURATED_EVENTS.map((ev) => {
    const isFree = /free/i.test(ev.priceInfo) && ev.budgetTier === 'free';
    const base: EventItem = {
      ...ev,
      providerEventId: ev.id,
      sourceName: 'sidequest-verified',
      sourceReferences: ev.sourceUrls.map((u) => ({
        provider: 'sidequest-verified',
        providerEventId: ev.id,
        url: u,
        fetchedAt: ev.lastVerified ? `${ev.lastVerified}T00:00:00.000Z` : nowIso,
        role: 'official',
      })),
      timezone: ev.timezone || inferTimezone(ev.country),
      startDateTime: ev.startDateTime ?? (ev.startDate ? `${ev.startDate}T00:00:00+05:30` : null),
      endDateTime: ev.endDateTime ?? (ev.endDate ? `${ev.endDate}T23:59:59+05:30` : null),
      priceType: isFree ? 'free' : 'unavailable',
      minPrice: isFree ? 0 : null,
      maxPrice: null,
      ticketAvailability: ev.verificationStatus === 'Past Event' ? 'unknown' : 'unknown',
      firstDiscoveredAt: ev.lastVerified ? `${ev.lastVerified}T00:00:00.000Z` : nowIso,
      lastSourceUpdateAt: ev.lastVerified ? `${ev.lastVerified}T00:00:00.000Z` : nowIso,
      lastCheckedAt: ev.lastVerified ? `${ev.lastVerified}T00:00:00.000Z` : nowIso,
      changeHistory: [],
      isHidden: false,
    };
    base.eventStatus = deriveLifecycleStatus(base, nowIso);
    base.freshnessLabel = deriveFreshnessLabel(base, nowIso);
    return processEventImage(base, nowIso);
  });
}

function createInitialStore(): ServerDbSchema {
  const nowIso = new Date().toISOString();
  const intervalHours = Math.max(1, Number(process.env.SYNC_INTERVAL_HOURS) || 6);
  const urgentMinutes = Math.max(15, Number(process.env.URGENT_SYNC_MINUTES) || 60);
  return {
    version: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
    lastSuccessfulSync: null,
    nextScheduledSync: new Date(Date.now() + intervalHours * 3600 * 1000).toISOString(),
    syncIntervalHours: intervalHours,
    urgentWindowMinutes: urgentMinutes,
    events: hydrateBaselineEvents(nowIso),
    providers: {},
    syncLogs: [],
    fxRates: EMPTY_FX_RATES,
  };
}

export function loadStore(): ServerDbSchema {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as ServerDbSchema;
      if (parsed && Array.isArray(parsed.events) && parsed.providers) {
        memoryStore = parsed;
        return memoryStore;
      }
    }
  } catch (err) {
    console.warn('[store] Failed reading events-store.json, initializing fresh baseline:', err);
  }
  const initial = createInitialStore();
  memoryStore = initial;
  saveStore(initial);
  return initial;
}

export function saveStore(db: ServerDbSchema): void {
  db.updatedAt = new Date().toISOString();
  memoryStore = db;
  try {
    fs.mkdirSync(STORE_DIR, { recursive: true });
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    // Serverless read-only environments fall back to in-memory cleanly
    console.warn('[store] Could not persist events-store.json to disk:', err instanceof Error ? err.message : err);
  }
}

export function getStorePath(): string {
  return STORE_PATH;
}
