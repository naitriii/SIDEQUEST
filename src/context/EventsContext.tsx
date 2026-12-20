import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { EVENTS as STATIC_EVENTS, TODAY_ISO } from '../data/events';
import type { EventItem, EventsFreshnessSummary, FxRatesData } from '../types';

export interface EventsContextValue {
  events: EventItem[];
  upcomingEvents: EventItem[];
  pastEvents: EventItem[];
  cancelledEvents: EventItem[];
  categories: string[];
  loading: boolean;
  fxRates: FxRatesData;
  freshness: EventsFreshnessSummary;
  refresh: () => Promise<void>;
  isUpcoming: (ev: EventItem) => boolean;
  isInDateWindow: (ev: EventItem, windowKey: string, customStart?: string, customEnd?: string) => boolean;
  formatLocalDateTime: (ev: EventItem) => string;
  convertPriceApprox: (ev: EventItem, targetCurrency: string) => string | null;
}

const DEFAULT_FX: FxRatesData = {
  available: false,
  base: 'INR',
  date: null,
  source: 'Frankfurter API v2 (ECB reference rates)',
  fetchedAt: null,
  rates: {},
};

function hydrateStaticBaseline(): EventItem[] {
  return STATIC_EVENTS.map((ev) => {
    const isPast = ev.verificationStatus === 'Past Event' || (ev.endDate && ev.endDate < TODAY_ISO);
    const isFree = /free/i.test(ev.priceInfo) && ev.budgetTier === 'free';
    return {
      ...ev,
      providerEventId: ev.id,
      sourceName: ev.sourceName || 'sidequest-verified',
      priceType: ev.priceType || (isFree ? 'free' : 'unavailable'),
      minPrice: ev.minPrice ?? (isFree ? 0 : null),
      maxPrice: ev.maxPrice ?? null,
      eventStatus: ev.eventStatus || (isPast ? 'expired' : 'scheduled'),
      freshnessLabel: ev.freshnessLabel || (isPast ? 'Past Event' : 'Verified Listing'),
      timezone: ev.timezone || (ev.country === 'India' ? 'Asia/Kolkata' : 'UTC'),
      isHidden: false,
    };
  });
}

function buildStaticFreshness(list: EventItem[]): EventsFreshnessSummary {
  const past = list.filter((e) => e.eventStatus === 'expired' || e.verificationStatus === 'Past Event');
  const cancelled = list.filter((e) => e.eventStatus === 'cancelled');
  const postponed = list.filter((e) => e.eventStatus === 'postponed');
  const unverified = list.filter((e) => e.verificationStatus === 'Unverified');
  return {
    source: 'static-fallback',
    lastSuccessfulSync: null,
    nextScheduledSync: null,
    syncIntervalHours: 6,
    urgentWindowMinutes: 60,
    totalEvents: list.length,
    upcomingEvents: list.length - past.length - cancelled.length,
    liveApiEvents: 0,
    verifiedBaselineEvents: list.length,
    pastEvents: past.length,
    cancelledEvents: cancelled.length,
    postponedEvents: postponed.length,
    unverifiedEvents: unverified.length,
    connectedLiveProviders: 0,
    totalProviders: 5,
    fxAvailable: false,
    fxUpdatedAt: null,
  };
}

function getDateWindowBounds(windowKey: string, now = new Date()): { start: string; end: string } | null {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = startOfDay.getUTCDay();

  if (windowKey === 'today') {
    const d = iso(startOfDay);
    return { start: d, end: d };
  }
  if (windowKey === 'tomorrow') {
    const t = new Date(startOfDay.getTime() + 86400000);
    const d = iso(t);
    return { start: d, end: d };
  }
  if (windowKey === 'this-week') {
    return { start: iso(startOfDay), end: iso(new Date(startOfDay.getTime() + 7 * 86400000)) };
  }
  if (windowKey === 'this-weekend') {
    const daysUntilSat = day === 0 ? 0 : (6 - day + 7) % 7;
    const sat = new Date(startOfDay.getTime() + daysUntilSat * 86400000);
    const sun = new Date(sat.getTime() + (day === 0 ? 0 : 86400000));
    return { start: iso(sat), end: iso(sun) };
  }
  if (windowKey === 'next-weekend') {
    const daysUntilNextSat = ((6 - day + 7) % 7) + 7;
    const sat = new Date(startOfDay.getTime() + daysUntilNextSat * 86400000);
    const sun = new Date(sat.getTime() + 86400000);
    return { start: iso(sat), end: iso(sun) };
  }
  if (windowKey === 'jan-2027') return { start: '2027-01-01', end: '2027-01-31' };
  if (windowKey === 'feb-2027') return { start: '2027-02-01', end: '2027-02-28' };
  return null;
}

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

const EventsContext = createContext<EventsContextValue | null>(null);

export function EventsProvider({ children }: { children: ReactNode }) {
  const initialEvents = useMemo(() => hydrateStaticBaseline(), []);
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [fxRates, setFxRates] = useState<FxRatesData>(DEFAULT_FX);
  const [freshness, setFreshness] = useState<EventsFreshnessSummary>(() =>
    buildStaticFreshness(initialEvents)
  );
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/events', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) throw new Error('Static host response');
      const data = (await res.json()) as {
        events?: EventItem[];
        freshness?: EventsFreshnessSummary;
        fxRates?: FxRatesData;
      };
      if (Array.isArray(data.events) && data.events.length > 0) {
        setEvents(data.events);
      }
      if (data.freshness) setFreshness(data.freshness);
      if (data.fxRates) setFxRates(data.fxRates);
    } catch {
      // Static hosting fallback: retain verified baseline cleanly without throwing
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const isUpcoming = useCallback((ev: EventItem) => {
    const today = new Date().toISOString().slice(0, 10);
    if (ev.eventStatus === 'expired' || ev.eventStatus === 'cancelled') return false;
    if (ev.verificationStatus === 'Past Event') return false;
    if (ev.endDate && ev.endDate < today) return false;
    return true;
  }, []);

  const isInDateWindow = useCallback(
    (ev: EventItem, windowKey: string, customStart = '', customEnd = '') => {
      if (!windowKey || windowKey === 'all') return true;
      const today = new Date().toISOString().slice(0, 10);
      if (windowKey === 'ongoing') {
        return ev.eventStatus === 'live' || Boolean(ev.startDate && ev.endDate && ev.startDate <= today && ev.endDate >= today);
      }
      if (windowKey === 'custom') {
        if (customStart && (!ev.endDate || ev.endDate < customStart)) return false;
        if (customEnd && (!ev.startDate || ev.startDate > customEnd)) return false;
        return true;
      }
      const bounds = getDateWindowBounds(windowKey);
      if (!bounds || !ev.startDate) return false;
      const evEnd = ev.endDate || ev.startDate;
      return evEnd >= bounds.start && ev.startDate <= bounds.end;
    },
    []
  );

  const formatLocalDateTime = useCallback((ev: EventItem) => {
    if (!ev.startDateTime || !ev.timezone) return ev.timeDisplay;
    try {
      const dt = new Date(ev.startDateTime);
      if (Number.isNaN(dt.getTime())) return ev.timeDisplay;
      const localStr = new Intl.DateTimeFormat('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: ev.timezone,
        timeZoneName: 'short',
      }).format(dt);
      return `${localStr} (${ev.timezone})`;
    } catch {
      return ev.timeDisplay;
    }
  }, []);

  const convertPriceApprox = useCallback(
    (ev: EventItem, targetCurrency: string): string | null => {
      if (!fxRates.available || !fxRates.rates) return null;
      const src = (ev.currency || 'INR').toUpperCase();
      const dst = targetCurrency.toUpperCase();
      if (src === dst) return null;
      if (typeof ev.minPrice !== 'number' || !Number.isFinite(ev.minPrice) || ev.minPrice <= 0) {
        return null;
      }
      const rateSrc = src === fxRates.base ? 1 : fxRates.rates[src];
      const rateDst = dst === fxRates.base ? 1 : fxRates.rates[dst];
      if (!rateSrc || !rateDst) return null;

      const convertedMin = (ev.minPrice / rateSrc) * rateDst;
      const sym = CURRENCY_SYMBOLS[dst] || `${dst} `;
      const fmt = (n: number) =>
        dst === 'INR'
          ? Math.round(n).toLocaleString('en-IN')
          : Math.round(n).toLocaleString('en-US');

      if (typeof ev.maxPrice === 'number' && ev.maxPrice > ev.minPrice) {
        const convertedMax = (ev.maxPrice / rateSrc) * rateDst;
        return `approx. ${sym}${fmt(convertedMin)}–${sym}${fmt(convertedMax)}`;
      }
      return `approx. ${sym}${fmt(convertedMin)}`;
    },
    [fxRates]
  );

  const value = useMemo<EventsContextValue>(() => {
    const visible = events.filter((e) => !e.isHidden);
    const upcomingEvents = visible
      .filter((e) => isUpcoming(e))
      .sort((a, b) => (a.startDate || '9999-99-99').localeCompare(b.startDate || '9999-99-99'));
    const pastEvents = visible
      .filter((e) => e.eventStatus === 'expired' || e.verificationStatus === 'Past Event')
      .sort((a, b) => (b.endDate || '').localeCompare(a.endDate || ''));
    const cancelledEvents = visible.filter((e) => e.eventStatus === 'cancelled');
    const categories = Array.from(new Set(visible.map((e) => e.category))).sort();

    return {
      events: visible,
      upcomingEvents,
      pastEvents,
      cancelledEvents,
      categories,
      loading,
      fxRates,
      freshness,
      refresh,
      isUpcoming,
      isInDateWindow,
      formatLocalDateTime,
      convertPriceApprox,
    };
  }, [
    events,
    loading,
    fxRates,
    freshness,
    refresh,
    isUpcoming,
    isInDateWindow,
    formatLocalDateTime,
    convertPriceApprox,
  ]);

  return <EventsContext.Provider value={value}>{children}</EventsContext.Provider>;
}

export function useEvents(): EventsContextValue {
  const ctx = useContext(EventsContext);
  if (!ctx) {
    throw new Error('useEvents must be used inside EventsProvider');
  }
  return ctx;
}
