import type {
  EventChangeEntry,
  EventItem,
  EventLifecycleStatus,
  EventPriceType,
  FreshnessLabel,
} from '../src/types';
import { isSafeHttpUrl, slugifyEventTitle } from './types';

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: '₹',
  USD: '$',
  GBP: '£',
  EUR: '€',
  SGD: 'S$',
  AED: 'AED ',
  THB: '฿',
  IDR: 'Rp ',
  JPY: '¥',
  AUD: 'A$',
  CAD: 'C$',
};

export function formatCurrencyAmount(amount: number, currency: string): string {
  const code = (currency || 'INR').toUpperCase();
  const sym = CURRENCY_SYMBOLS[code] || `${code} `;
  const formatted =
    code === 'INR'
      ? Math.round(amount).toLocaleString('en-IN')
      : Number.isInteger(amount)
        ? amount.toLocaleString('en-US')
        : amount.toFixed(2);
  return `${sym}${formatted}`;
}

export function buildPriceInfo(
  minPrice: number | null | undefined,
  maxPrice: number | null | undefined,
  priceType: EventPriceType | undefined,
  currency: string
): { priceInfo: string; budgetTier: string; normalizedType: EventPriceType } {
  const code = (currency || 'INR').toUpperCase();

  if (priceType === 'free') {
    return {
      priceInfo: 'Free — confirmed free entry',
      budgetTier: 'free',
      normalizedType: 'free',
    };
  }

  const hasMin = typeof minPrice === 'number' && Number.isFinite(minPrice) && minPrice >= 0;
  const hasMax = typeof maxPrice === 'number' && Number.isFinite(maxPrice) && maxPrice >= 0;

  if (!hasMin && !hasMax) {
    return {
      priceInfo: 'See official listing for current pricing',
      budgetTier: 'unknown',
      normalizedType: 'unavailable',
    };
  }

  if (hasMin && hasMax && maxPrice! > minPrice!) {
    const label = `${formatCurrencyAmount(minPrice!, code)}–${formatCurrencyAmount(maxPrice!, code)}`;
    return {
      priceInfo: label,
      budgetTier: deriveBudgetTier(minPrice!, code),
      normalizedType: 'range',
    };
  }

  const amt = hasMin ? minPrice! : maxPrice!;
  if (priceType === 'fixed') {
    return {
      priceInfo: formatCurrencyAmount(amt, code),
      budgetTier: deriveBudgetTier(amt, code),
      normalizedType: 'fixed',
    };
  }

  return {
    priceInfo: `From ${formatCurrencyAmount(amt, code)}`,
    budgetTier: deriveBudgetTier(amt, code),
    normalizedType: 'starting-from',
  };
}

function deriveBudgetTier(amount: number, currency: string): string {
  if (amount === 0) return 'free';
  if (currency !== 'INR') return 'flexible';
  if (amount < 500) return 'under-500';
  if (amount <= 1000) return '500-1000';
  if (amount <= 2500) return '1000-2500';
  return '2500-plus';
}

export interface ValidationResult {
  valid: boolean;
  reasons: string[];
}

export function validateIncomingEvent(ev: EventItem): ValidationResult {
  const reasons: string[] = [];
  if (!ev.title || ev.title.trim().length < 3) reasons.push('Missing or invalid event title');
  if (!ev.sourceName || !ev.sourceName.trim()) reasons.push('Missing event source identifier');
  const safeOfficial = isSafeHttpUrl(ev.officialUrl);
  if (!safeOfficial) reasons.push('Missing or unsafe official event URL');
  if (!ev.city || !ev.city.trim()) reasons.push('Missing event city');
  if (!ev.country || !ev.country.trim()) reasons.push('Missing event country');
  if (ev.startDate && !/^\d{4}-\d{2}-\d{2}$/.test(ev.startDate)) {
    reasons.push('Invalid startDate format');
  }
  if (ev.endDate && !/^\d{4}-\d{2}-\d{2}$/.test(ev.endDate)) {
    reasons.push('Invalid endDate format');
  }
  if (ev.startDate && ev.endDate && ev.endDate < ev.startDate) {
    reasons.push('endDate precedes startDate');
  }
  if (!ev.currency || !/^[A-Z]{3}$/.test(ev.currency.toUpperCase())) {
    reasons.push('Missing or invalid ISO currency code');
  }
  return { valid: reasons.length === 0, reasons };
}

export function deriveLifecycleStatus(
  ev: EventItem,
  nowIso = new Date().toISOString()
): EventLifecycleStatus {
  if (ev.eventStatus === 'cancelled' || ev.ticketAvailability === 'cancelled') return 'cancelled';
  if (ev.eventStatus === 'postponed' || ev.ticketAvailability === 'postponed') return 'postponed';
  if (ev.eventStatus === 'rescheduled' || ev.ticketAvailability === 'rescheduled') return 'rescheduled';
  if (!ev.startDate && !ev.startDateTime) return 'date-unconfirmed';

  const nowMs = new Date(nowIso).getTime();
  const todayIso = nowIso.slice(0, 10);

  if (ev.endDateTime) {
    const endMs = new Date(ev.endDateTime).getTime();
    if (Number.isFinite(endMs) && endMs < nowMs) return 'expired';
  } else if (ev.endDate && ev.endDate < todayIso) {
    return 'expired';
  } else if (ev.verificationStatus === 'Past Event') {
    return 'expired';
  }

  if (ev.startDate && ev.endDate && ev.startDate <= todayIso && ev.endDate >= todayIso) {
    return 'live';
  }

  return 'scheduled';
}

export function deriveFreshnessLabel(ev: EventItem, nowIso = new Date().toISOString()): FreshnessLabel {
  const lifecycle = deriveLifecycleStatus(ev, nowIso);
  if (lifecycle === 'cancelled') return 'Cancelled';
  if (lifecycle === 'postponed') return 'Postponed';
  if (lifecycle === 'expired' || ev.verificationStatus === 'Past Event') return 'Past Event';
  if (lifecycle === 'date-unconfirmed') return 'Date Not Confirmed';

  const isLiveProvider =
    ev.sourceName &&
    ev.sourceName !== 'sidequest-verified' &&
    ev.sourceName !== 'editorial';

  if (isLiveProvider && ev.lastCheckedAt) {
    const ageHours = (new Date(nowIso).getTime() - new Date(ev.lastCheckedAt).getTime()) / 3600000;
    if (ageHours <= 12) return 'Live Data';
    if (ageHours <= 72) return 'Recently Updated';
  }

  if (ev.priceType === 'unavailable' && ev.verificationStatus !== 'Verified') {
    return 'Price Not Available';
  }

  return 'Verified Listing';
}

function normalizeTextForCompare(raw: string): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(the|a|an|in|at|of|and|with|for|presents|edition|live|official)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenJaccard(a: string, b: string): number {
  const setA = new Set(a.split(' ').filter((w) => w.length > 1));
  const setB = new Set(b.split(' ').filter((w) => w.length > 1));
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const w of setA) {
    if (setB.has(w)) intersection += 1;
  }
  return intersection / (setA.size + setB.size - intersection);
}

function sourcePriority(sourceName: string | undefined): number {
  switch (sourceName) {
    case 'sidequest-verified':
      return 4; // Curated official-site verified baseline
    case 'ticketmaster':
      return 3; // Primary ticketing source
    case 'eventbrite':
      return 3; // Official organiser / ticketing source
    case 'mumbai2go':
      return 2; // Local partner feed
    case 'allevents':
      return 1; // Aggregator
    default:
      return 1;
  }
}

function normalizeUrlForCompare(raw: string | undefined): string {
  if (!raw) return '';
  try {
    const u = new URL(raw);
    return `${u.hostname.replace(/^www\./, '').toLowerCase()}${u.pathname.replace(/\/+$/, '').toLowerCase()}`;
  } catch {
    return '';
  }
}

/**
 * Finds whether an incoming event matches an existing record conservatively.
 * Never merges two distinct events simply because their titles are similar.
 */
export function findDuplicateIndex(existing: EventItem[], incoming: EventItem): number {
  // 1. Exact provider + providerEventId match
  if (incoming.sourceName && incoming.providerEventId) {
    const idx = existing.findIndex(
      (e) =>
        e.sourceName === incoming.sourceName &&
        e.providerEventId === incoming.providerEventId
    );
    if (idx >= 0) return idx;
    // Also match inside merged sourceReferences
    const refIdx = existing.findIndex((e) =>
      (e.sourceReferences || []).some(
        (r) =>
          r.provider === incoming.sourceName &&
          r.providerEventId === incoming.providerEventId
      )
    );
    if (refIdx >= 0) return refIdx;
  }

  // 2. Exact official URL + same startDate (different platforms listing the exact same URL)
  const inUrl = normalizeUrlForCompare(incoming.officialUrl);
  if (inUrl && incoming.startDate) {
    const urlIdx = existing.findIndex(
      (e) =>
        e.startDate === incoming.startDate &&
        normalizeUrlForCompare(e.officialUrl) === inUrl
    );
    if (urlIdx >= 0) return urlIdx;
  }

  // 3. Conservative fuzzy match: MUST share city + startDate AND venue/organizer match AND high title similarity
  if (incoming.city && incoming.startDate) {
    const inCity = incoming.city.toLowerCase().trim();
    const inTitle = normalizeTextForCompare(incoming.title);
    const inVenue = normalizeTextForCompare(incoming.venueName);
    const inOrg = normalizeTextForCompare(incoming.organizerName);

    for (let i = 0; i < existing.length; i += 1) {
      const e = existing[i];
      if (e.city.toLowerCase().trim() !== inCity) continue;
      if (e.startDate !== incoming.startDate) continue;

      const eTitle = normalizeTextForCompare(e.title);
      const titleSim = tokenJaccard(inTitle, eTitle);
      if (titleSim < 0.72) continue;

      const eVenue = normalizeTextForCompare(e.venueName);
      const eOrg = normalizeTextForCompare(e.organizerName);
      const venueMatch = inVenue && eVenue && tokenJaccard(inVenue, eVenue) >= 0.5;
      const orgMatch = inOrg && eOrg && tokenJaccard(inOrg, eOrg) >= 0.6;
      const exactTitleAndTime = titleSim >= 0.92 && e.timeDisplay === incoming.timeDisplay;

      if (venueMatch || orgMatch || exactTitleAndTime) {
        return i;
      }
    }
  }

  return -1;
}

export interface MergeResult {
  merged: EventItem;
  changed: boolean;
  wasCrossProviderMerge: boolean;
}

export function mergeEventRecord(
  existing: EventItem,
  incoming: EventItem,
  nowIso: string
): MergeResult {
  const existingPrio = sourcePriority(existing.sourceName);
  const incomingPrio = sourcePriority(incoming.sourceName);
  const sameSource =
    existing.sourceName === incoming.sourceName &&
    existing.providerEventId === incoming.providerEventId;
  const preferIncoming = sameSource || incomingPrio >= existingPrio;

  const history: EventChangeEntry[] = [...(existing.changeHistory || [])];
  const recordChange = (field: string, fromVal: string, toVal: string) => {
    if (fromVal !== toVal) {
      history.push({
        at: nowIso,
        field,
        from: fromVal.slice(0, 140),
        to: toVal.slice(0, 140),
        source: incoming.sourceName || 'sync',
      });
    }
  };

  const nextStart = preferIncoming && incoming.startDate ? incoming.startDate : existing.startDate;
  const nextEnd = preferIncoming && incoming.endDate ? incoming.endDate : existing.endDate;
  const nextStartDt =
    preferIncoming && incoming.startDateTime ? incoming.startDateTime : existing.startDateTime;
  const nextEndDt =
    preferIncoming && incoming.endDateTime ? incoming.endDateTime : existing.endDateTime;

  const nextMinPrice =
    preferIncoming && incoming.minPrice !== undefined && incoming.minPrice !== null
      ? incoming.minPrice
      : existing.minPrice;
  const nextMaxPrice =
    preferIncoming && incoming.maxPrice !== undefined && incoming.maxPrice !== null
      ? incoming.maxPrice
      : existing.maxPrice;
  const nextPriceType =
    preferIncoming && incoming.priceType && incoming.priceType !== 'unavailable'
      ? incoming.priceType
      : existing.priceType || incoming.priceType;
  const nextPriceInfo =
    preferIncoming && incoming.priceInfo && incoming.priceInfo !== 'See official listing for current pricing'
      ? incoming.priceInfo
      : existing.priceInfo;
  const nextCurrency =
    preferIncoming && incoming.currency ? incoming.currency : existing.currency;
  const nextStatus =
    incoming.eventStatus === 'cancelled' ||
    incoming.eventStatus === 'postponed' ||
    incoming.eventStatus === 'rescheduled'
      ? incoming.eventStatus
      : preferIncoming && incoming.eventStatus
        ? incoming.eventStatus
        : existing.eventStatus;

  recordChange('startDate', existing.startDate || '', nextStart || '');
  recordChange('endDate', existing.endDate || '', nextEnd || '');
  recordChange('priceInfo', existing.priceInfo || '', nextPriceInfo || '');
  recordChange('eventStatus', existing.eventStatus || 'scheduled', nextStatus || 'scheduled');
  recordChange('timeDisplay', existing.timeDisplay || '', preferIncoming && incoming.timeDisplay ? incoming.timeDisplay : existing.timeDisplay);

  const refs = [...(existing.sourceReferences || [])];
  const incomingRefs = incoming.sourceReferences || [
    {
      provider: incoming.sourceName || 'external',
      providerEventId: incoming.providerEventId || incoming.id,
      url: incoming.officialUrl,
      fetchedAt: nowIso,
      role: 'aggregator' as const,
    },
  ];
  for (const r of incomingRefs) {
    if (!refs.some((x) => x.provider === r.provider && x.providerEventId === r.providerEventId)) {
      refs.push(r);
    } else {
      const i = refs.findIndex((x) => x.provider === r.provider && x.providerEventId === r.providerEventId);
      refs[i] = { ...refs[i], fetchedAt: nowIso, url: r.url || refs[i].url };
    }
  }

  const allSourceUrls = Array.from(
    new Set([...(existing.sourceUrls || []), ...(incoming.sourceUrls || [])].filter(Boolean))
  );

  const changed = history.length > (existing.changeHistory?.length || 0);

  const merged: EventItem = {
    ...existing,
    // Keep permanent internal ID & slug so URLs never break
    id: existing.id,
    slug: existing.slug || slugifyEventTitle(existing.title),
    startDate: nextStart,
    endDate: nextEnd,
    startDateTime: nextStartDt ?? existing.startDateTime ?? null,
    endDateTime: nextEndDt ?? existing.endDateTime ?? null,
    timeDisplay: preferIncoming && incoming.timeDisplay ? incoming.timeDisplay : existing.timeDisplay,
    dateDisplay: preferIncoming && incoming.dateDisplay ? incoming.dateDisplay : existing.dateDisplay,
    minPrice: nextMinPrice ?? null,
    maxPrice: nextMaxPrice ?? null,
    priceType: nextPriceType || 'unavailable',
    priceInfo: nextPriceInfo,
    currency: nextCurrency,
    budgetTier: preferIncoming && incoming.budgetTier !== 'unknown' ? incoming.budgetTier : existing.budgetTier,
    ticketUrl: incoming.ticketUrl || existing.ticketUrl,
    ticketAvailability:
      incoming.ticketAvailability && incoming.ticketAvailability !== 'unknown'
        ? incoming.ticketAvailability
        : existing.ticketAvailability,
    accessibility: existing.accessibility || incoming.accessibility,
    ageRestrictions: existing.ageRestrictions || incoming.ageRestrictions,
    description:
      incoming.description && incoming.description.length > (existing.description || '').length
        ? incoming.description
        : existing.description,
    image: existing.hasVerifiedPhoto && existing.image ? existing.image : incoming.image || existing.image,
    imageAlt: existing.hasVerifiedPhoto && existing.image ? existing.imageAlt : incoming.imageAlt || existing.imageAlt,
    hasVerifiedPhoto: Boolean(existing.hasVerifiedPhoto || incoming.hasVerifiedPhoto),
    sourceUrls: allSourceUrls,
    sourceReferences: refs,
    eventStatus: nextStatus,
    verificationStatus:
      nextStatus === 'expired'
        ? 'Past Event'
        : existing.verificationStatus === 'Verified' || incoming.verificationStatus === 'Verified'
          ? 'Verified'
          : incoming.verificationStatus,
    lastCheckedAt: nowIso,
    lastSourceUpdateAt: changed ? nowIso : existing.lastSourceUpdateAt || nowIso,
    lastVerified: nowIso.slice(0, 10),
    changeHistory: history.slice(-30),
  };

  merged.eventStatus = deriveLifecycleStatus(merged, nowIso);
  merged.freshnessLabel = deriveFreshnessLabel(merged, nowIso);
  if (merged.eventStatus === 'expired') merged.verificationStatus = 'Past Event';

  return {
    merged,
    changed,
    wasCrossProviderMerge: !sameSource,
  };
}

export function ensureUniqueSlug(desired: string, existingSlugs: Set<string>): string {
  const base = slugifyEventTitle(desired);
  if (!existingSlugs.has(base)) return base;
  let n = 2;
  while (existingSlugs.has(`${base}-${n}`) && n < 50) n += 1;
  return `${base}-${n}`;
}
