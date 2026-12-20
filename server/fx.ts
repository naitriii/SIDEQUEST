import type { FxRatesData } from '../src/types';

const FX_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const SUPPORTED_QUOTES = ['USD', 'GBP', 'EUR', 'SGD', 'AED', 'THB', 'IDR', 'JPY', 'AUD', 'CAD'];

export const EMPTY_FX_RATES: FxRatesData = {
  available: false,
  base: 'INR',
  date: null,
  source: 'Frankfurter API v2 (European Central Bank & global central banks)',
  fetchedAt: null,
  rates: {},
};

/**
 * Fetches genuine reference exchange rates from Frankfurter (free, no API key required).
 * Never falls back to fabricated or hardcoded conversion rates.
 */
export async function refreshFxRatesIfStale(
  current: FxRatesData,
  force = false
): Promise<FxRatesData> {
  const now = Date.now();
  if (
    !force &&
    current.available &&
    current.fetchedAt &&
    now - new Date(current.fetchedAt).getTime() < FX_CACHE_TTL_MS
  ) {
    return current;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const quotes = SUPPORTED_QUOTES.join(',');
    // Try v2 endpoint first, fall back to v1 if needed
    const v2Url = `https://api.frankfurter.dev/v2/rates?base=INR&quotes=${encodeURIComponent(quotes)}`;
    let response = await fetch(v2Url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (response.ok) {
      const payload = (await response.json()) as unknown;
      const rates: Record<string, number> = { INR: 1 };
      let rateDate: string | null = null;

      // v2 returns an array of { date, base, quote, rate }
      if (Array.isArray(payload)) {
        for (const row of payload) {
          if (
            row &&
            typeof row === 'object' &&
            typeof (row as { quote?: unknown }).quote === 'string' &&
            typeof (row as { rate?: unknown }).rate === 'number' &&
            Number.isFinite((row as { rate: number }).rate) &&
            (row as { rate: number }).rate > 0
          ) {
            const r = row as { date?: string; quote: string; rate: number };
            rates[r.quote.toUpperCase()] = r.rate;
            if (r.date && !rateDate) rateDate = r.date;
          }
        }
      } else if (
        payload &&
        typeof payload === 'object' &&
        'rates' in payload &&
        payload.rates &&
        typeof payload.rates === 'object'
      ) {
        for (const [k, v] of Object.entries(payload.rates as Record<string, unknown>)) {
          if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
            rates[k.toUpperCase()] = v;
          }
        }
        const maybeDate = (payload as { date?: unknown }).date;
        if (typeof maybeDate === 'string') rateDate = maybeDate;
      }

      if (Object.keys(rates).length > 1) {
        return {
          available: true,
          base: 'INR',
          date: rateDate,
          source: 'Frankfurter API v2 (https://api.frankfurter.dev)',
          fetchedAt: new Date().toISOString(),
          rates,
        };
      }
    }

    // Fallback to Frankfurter v1 endpoint (still live ECB reference data, no key)
    const v1Url = `https://api.frankfurter.app/latest?from=INR&to=${encodeURIComponent(quotes)}`;
    response = await fetch(v1Url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Frankfurter FX HTTP ${response.status}`);
    }
    const v1 = (await response.json()) as { date?: string; rates?: Record<string, number> };
    const rates: Record<string, number> = { INR: 1 };
    if (v1.rates && typeof v1.rates === 'object') {
      for (const [k, v] of Object.entries(v1.rates)) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
          rates[k.toUpperCase()] = v;
        }
      }
    }
    if (Object.keys(rates).length <= 1) {
      throw new Error('Frankfurter response contained no usable currency rates');
    }
    return {
      available: true,
      base: 'INR',
      date: typeof v1.date === 'string' ? v1.date : null,
      source: 'Frankfurter API (ECB reference rates)',
      fetchedAt: new Date().toISOString(),
      rates,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to fetch live FX rates';
    // Retain last known valid FX snapshot if available; never fabricate rates.
    if (current.available && Object.keys(current.rates).length > 1) {
      return { ...current, error: `Refresh failed (showing last valid rates): ${msg}` };
    }
    return {
      ...EMPTY_FX_RATES,
      error: msg,
    };
  } finally {
    clearTimeout(timer);
  }
}
