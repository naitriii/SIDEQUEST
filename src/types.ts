export interface CityInfo {
  name: string;
  lat: number;
  lng: number;
  intro?: string;
}

export interface StateData {
  cities: CityInfo[];
}

export interface CountryData {
  currency: string;
  symbol: string;
  states: Record<string, StateData>;
}

export type LocationsMap = Record<string, CountryData>;

export interface UserLocation {
  country: string;
  state: string;
  city: string;
  isGlobal: boolean;
}

export type CategoryId =
  | 'experiences'
  | 'hidden-worlds'
  | 'niche-interests'
  | 'creative-experiments'
  | 'digital-rabbit-holes';

export interface Category {
  id: CategoryId;
  num: string;
  name: string;
  route: string;
  tagline: string;
  image: string;
  imageAlt: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export type VerificationStatus =
  | 'Verified'
  | 'Estimated'
  | 'Unverified'
  | 'Past Event';

export interface Discovery {
  id: string;
  title: string;
  slug: string;
  category: CategoryId;
  subcategory?: string;
  shortIntro: string;
  description: string;
  whyInteresting: string;
  whatToExpect: string;
  howToExperience: string;
  address?: string;
  country: string;
  state: string;
  city: string;
  lat: number | null;
  lng: number | null;
  isOnline: boolean;
  timeRequired: string;
  durationBucket: string;
  budgetRange: string;
  budgetTier: string;
  currency: string;
  difficulty: string;
  ageRestrictions: string;
  accessibility: string;
  materials: string;
  bestTime: string;
  openingHours?: string;
  provider: string;
  officialWebsite?: string;
  socialUrl?: string;
  contactInfo?: string;
  availableActivities?: string[];
  bookingInfo: string;
  organizerNote?: string;
  sourceUrls?: string[];
  tags: string[];
  indoorOutdoor: string;
  companions: string[];
  vibe: string[];
  timePeriods: string[];
  relatedIds: string[];
  faq: FaqItem[];
  seoTitle: string;
  metaDescription: string;
  image: string;
  imageAlt: string;
  hasVerifiedPhoto?: boolean;
  photoCredit?: string;
  verificationStatus: VerificationStatus;
  lastChecked: string;
}

export type EventPriceType =
  | 'free'
  | 'fixed'
  | 'range'
  | 'starting-from'
  | 'unavailable';

export type EventTicketAvailability =
  | 'available'
  | 'limited'
  | 'sold-out'
  | 'cancelled'
  | 'postponed'
  | 'rescheduled'
  | 'unknown';

export type EventLifecycleStatus =
  | 'scheduled'
  | 'live'
  | 'postponed'
  | 'rescheduled'
  | 'cancelled'
  | 'expired'
  | 'date-unconfirmed';

export type FreshnessLabel =
  | 'Live Data'
  | 'Recently Updated'
  | 'Verified Listing'
  | 'Price Not Available'
  | 'Date Not Confirmed'
  | 'Cancelled'
  | 'Postponed'
  | 'Past Event';

export interface EventSourceReference {
  provider: string;
  providerEventId: string;
  url: string;
  fetchedAt: string;
  role: 'official' | 'ticketing' | 'aggregator' | 'editorial';
}

export interface EventChangeEntry {
  at: string;
  field: string;
  from: string;
  to: string;
  source: string;
}

export interface EventItem {
  id: string;
  providerEventId?: string;
  sourceName?: string;
  sourceReferences?: EventSourceReference[];
  title: string;
  slug: string;
  category: string;
  subcategory?: string;
  organizerName: string;
  organizerUrl?: string;
  venueName: string;
  venueDiscoveryId?: string;
  shortIntro: string;
  description: string;
  address: string;
  city: string;
  state: string;
  country: string;
  lat: number | null;
  lng: number | null;
  startDate: string; // YYYY-MM-DD (or '' if unconfirmed)
  endDate: string; // YYYY-MM-DD (or '' if unconfirmed)
  startDateTime?: string | null; // ISO 8601 timezone-aware
  endDateTime?: string | null; // ISO 8601 timezone-aware
  timezone?: string; // IANA timezone e.g. Asia/Kolkata
  dateDisplay: string;
  timeDisplay: string;
  officialUrl: string;
  ticketUrl?: string;
  priceInfo: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  priceType?: EventPriceType;
  bookingFeeNote?: string;
  ticketAvailability?: EventTicketAvailability;
  budgetTier: string;
  currency: string;
  isOnline: boolean;
  indoorOutdoor: string;
  durationBucket: string;
  accessibility?: string;
  ageRestrictions?: string;
  tags: string[];
  sourceUrls: string[];
  verificationStatus: VerificationStatus;
  eventStatus?: EventLifecycleStatus;
  freshnessLabel?: FreshnessLabel;
  lastVerified: string;
  firstDiscoveredAt?: string;
  lastSourceUpdateAt?: string;
  lastCheckedAt?: string;
  nextCheckAt?: string;
  availabilityNote: string;
  changeHistory?: EventChangeEntry[];
  isHidden?: boolean;
  image: string;
  imageAlt: string;
  hasVerifiedPhoto: boolean;
  imageMetadata?: {
    originalUrl: string;
    optimizedUrl: string;
    source: string;
    format: 'webp' | 'avif' | 'jpeg';
    originalSizeKb?: number;
    optimizedSizeKb: number;
    width: number;
    height: number;
    aspectRatio: string;
    altText: string;
    processedAt: string;
    verifiedRelevant: boolean;
  };
  seoTitle: string;
  metaDescription: string;
}

export interface ImageMetadata {
  originalUrl: string;
  optimizedUrl: string;
  source: string;
  format: 'webp' | 'avif' | 'jpeg';
  originalSizeKb?: number;
  optimizedSizeKb: number;
  width: number;
  height: number;
  aspectRatio: string;
  altText: string;
  processedAt: string;
  verifiedRelevant: boolean;
}

export type ProviderConnectionStatus =
  | 'connected'
  | 'needs_credentials'
  | 'disabled'
  | 'degraded'
  | 'error'
  | 'rate_limited';

export interface ProviderStatusInfo {
  id: string;
  name: string;
  type: 'live-api' | 'scoped-api' | 'partner-api' | 'verified-baseline';
  enabled: boolean;
  hasCredentials: boolean;
  connectionStatus: ProviderConnectionStatus;
  coverageSummary: string;
  pricingTier: string;
  rateLimitNote: string;
  docsUrl: string;
  attributionRequired: string;
  syncIntervalHours: number;
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
  nextScheduledSyncAt: string | null;
  eventsRetrievedLastRun: number;
  totalErrors: number;
  rateLimitErrors: number;
  lastError: string | null;
}

export interface SyncRunLog {
  id: string;
  startedAt: string;
  finishedAt: string;
  trigger: 'scheduled' | 'urgent-72h' | 'manual' | 'cron-endpoint' | 'provider-retry';
  providerId: string;
  status: 'success' | 'partial' | 'skipped' | 'error';
  retrieved: number;
  added: number;
  updated: number;
  duplicatesMerged: number;
  expired: number;
  cancelled: number;
  awaitingVerification: number;
  rateLimitErrors: number;
  errorCount: number;
  message: string;
}

export interface FxRatesData {
  available: boolean;
  base: string;
  date: string | null;
  source: string;
  fetchedAt: string | null;
  rates: Record<string, number>;
  error?: string;
}

export interface EventsFreshnessSummary {
  source: 'backend-db' | 'static-fallback';
  lastSuccessfulSync: string | null;
  nextScheduledSync: string | null;
  syncIntervalHours: number;
  urgentWindowMinutes: number;
  totalEvents: number;
  upcomingEvents: number;
  liveApiEvents: number;
  verifiedBaselineEvents: number;
  pastEvents: number;
  cancelledEvents: number;
  postponedEvents: number;
  unverifiedEvents: number;
  connectedLiveProviders: number;
  totalProviders: number;
  fxAvailable: boolean;
  fxUpdatedAt: string | null;
}

export interface ItineraryStep {
  day: string;
  title: string;
  detail: string;
}

export interface Trip {
  id: string;
  title: string;
  slug: string;
  destination: string;
  country: string;
  state: string;
  city: string;
  departureCity: string;
  tripCategory: string;
  tags: string[];
  organiserName: string;
  organiserUrl: string;
  departureDate: string;
  returnDate: string;
  days: number;
  nights: number;
  travelMode: string;
  pricePerPerson: string;
  currency: string;
  included: string[];
  excluded: string[];
  accommodation: string;
  meals: string;
  transportation: string;
  ageReq: string;
  groupSize: string;
  soloSuitable: boolean;
  coupleSuitable: boolean;
  groupSuitable: boolean;
  difficulty: string;
  fitnessReq: string;
  restrictions: string;
  bookingUrl: string;
  cancellationPolicy: string;
  verificationStatus: string;
  source: string;
  lastVerified: string;
  editorialNote: string;
  itinerary: ItineraryStep[];
  image: string;
  imageAlt: string;
}

export interface Collection {
  id: string;
  title: string;
  subtitle: string;
  discoveryIds: string[];
}

export interface JournalSection {
  h2?: string;
  h3?: string;
  body: string;
}

export interface JournalArticle {
  id: string;
  title: string;
  slug: string;
  readTime: string;
  date: string;
  category: string;
  seoTitle: string;
  metaDescription: string;
  image: string;
  imageAlt: string;
  excerpt: string;
  sections: JournalSection[];
  relatedDiscoveryIds: string[];
}

export type CompassMood = 'Tactile' | 'Hidden' | 'Nocturnal' | 'Digital';

export interface MicroQuest {
  mood: CompassMood;
  prompt: string;
}

export type SavedItemType = 'discovery' | 'event' | 'trip' | 'collection' | 'journal';

export interface SavedItem {
  type: SavedItemType;
  id: string;
}

export interface GeneratorState {
  where: string;
  mood: string;
  time: string;
  budget: string;
  who: string;
  kind: string;
  results: Array<{ d: Discovery; score: number; reasons: string[] }> | null;
}

export interface FilterState {
  category: string;
  locationScope: string;
  budget: string;
  duration: string;
  indoorOutdoor: string;
  companion: string;
  vibe: string;
  timePeriod: string;
  radiusKm: string;
}
