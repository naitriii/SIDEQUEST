import type {
  EventItem,
  FxRatesData,
  ProviderConnectionStatus,
  ProviderStatusInfo,
  SyncRunLog,
} from '../src/types';

export interface TargetCityQuery {
  city: string;
  state: string;
  country: string;
  countryCode: string; // ISO-2
  timezone: string;
}

export interface FetchEventsContext {
  cities: TargetCityQuery[];
  urgentOnly: boolean;
  nowIso: string;
  timeoutMs: number;
  specificProviderEventIds?: string[];
}

export interface AdapterFetchResult {
  events: EventItem[];
  status: ProviderConnectionStatus;
  rateLimitErrors: number;
  errorCount: number;
  message: string;
  lastError?: string | null;
}

export interface EventProviderAdapter {
  id: string;
  name: string;
  type: ProviderStatusInfo['type'];
  role: 'official' | 'ticketing' | 'aggregator' | 'editorial';
  coverageSummary: string;
  pricingTier: string;
  rateLimitNote: string;
  docsUrl: string;
  attributionRequired: string;
  defaultIntervalHours: number;
  hasCredentials: () => boolean;
  fetchEvents: (ctx: FetchEventsContext) => Promise<AdapterFetchResult>;
}

export interface StoredProviderState {
  id: string;
  enabled: boolean;
  syncIntervalHours: number;
  connectionStatus: ProviderConnectionStatus;
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
  nextScheduledSyncAt: string | null;
  eventsRetrievedLastRun: number;
  totalErrors: number;
  rateLimitErrors: number;
  lastError: string | null;
}

export interface ServerDbSchema {
  version: number;
  createdAt: string;
  updatedAt: string;
  lastSuccessfulSync: string | null;
  nextScheduledSync: string | null;
  syncIntervalHours: number;
  urgentWindowMinutes: number;
  events: EventItem[];
  providers: Record<string, StoredProviderState>;
  syncLogs: SyncRunLog[];
  fxRates: FxRatesData;
}

export const TARGET_CITIES: TargetCityQuery[] = [
  // India
  { city: 'Mumbai', state: 'Maharashtra', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Pune', state: 'Maharashtra', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Bengaluru', state: 'Karnataka', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'New Delhi', state: 'Delhi', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Hyderabad', state: 'Telangana', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Chennai', state: 'Tamil Nadu', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Kolkata', state: 'West Bengal', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Panaji', state: 'Goa', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Ahmedabad', state: 'Gujarat', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Jaipur', state: 'Rajasthan', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Kochi', state: 'Kerala', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Chandigarh', state: 'Chandigarh', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Lucknow', state: 'Uttar Pradesh', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Indore', state: 'Madhya Pradesh', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Nagpur', state: 'Maharashtra', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Surat', state: 'Gujarat', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Nashik', state: 'Maharashtra', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Dehradun', state: 'Uttarakhand', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Shillong', state: 'Meghalaya', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  { city: 'Guwahati', state: 'Assam', country: 'India', countryCode: 'IN', timezone: 'Asia/Kolkata' },
  // International
  { city: 'London', state: 'England', country: 'United Kingdom', countryCode: 'GB', timezone: 'Europe/London' },
  { city: 'New York', state: 'New York', country: 'United States', countryCode: 'US', timezone: 'America/New_York' },
  { city: 'Los Angeles', state: 'California', country: 'United States', countryCode: 'US', timezone: 'America/Los_Angeles' },
  { city: 'Dubai', state: 'Dubai', country: 'United Arab Emirates', countryCode: 'AE', timezone: 'Asia/Dubai' },
  { city: 'Singapore', state: 'Central Region', country: 'Singapore', countryCode: 'SG', timezone: 'Asia/Singapore' },
  { city: 'Bangkok', state: 'Bangkok', country: 'Thailand', countryCode: 'TH', timezone: 'Asia/Bangkok' },
  { city: 'Bali', state: 'Bali', country: 'Indonesia', countryCode: 'ID', timezone: 'Asia/Makassar' },
  { city: 'Paris', state: 'Île-de-France', country: 'France', countryCode: 'FR', timezone: 'Europe/Paris' },
  { city: 'Amsterdam', state: 'North Holland', country: 'Netherlands', countryCode: 'NL', timezone: 'Europe/Amsterdam' },
  { city: 'Tokyo', state: 'Kanto', country: 'Japan', countryCode: 'JP', timezone: 'Asia/Tokyo' },
];

export const INTEREST_KEYWORDS = [
  'workshop',
  'exhibition',
  'art',
  'pottery',
  'ceramics',
  'photography',
  'flea market',
  'festival',
  'literature',
  'book fair',
  'theatre',
  'comedy',
  'film',
  'design',
  'immersive',
  'food festival',
  'cultural',
  'music',
  'walking tour',
];

export function isSafeHttpUrl(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function slugifyEventTitle(title: string): string {
  return String(title || 'event')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || 'event';
}
