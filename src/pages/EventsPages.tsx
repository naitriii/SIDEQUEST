import { useMemo, useState } from 'react';
import { Bookmark, Calendar, ExternalLink, MapPin } from 'lucide-react';
import { ArchivalImage } from '../components/ArchivalImage';
import { useEvents } from '../context/EventsContext';
import { DISCOVERIES } from '../data/content';
import { getEventPath, TODAY_ISO } from '../data/events';
import { LOCATIONS } from '../data/locations';
import type { EventItem, SavedItemType, UserLocation } from '../types';
import { getCityPath, getDiscoveryPath, getStatePath } from '../utils/seo';

interface EventCardProps {
  event: EventItem;
  saved: boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
}

function getFreshnessBadgeClasses(label: string): string {
  if (label === 'Live Data') return 'border-deep-burgundy bg-deep-burgundy text-warm-ivory';
  if (label === 'Cancelled' || label === 'Postponed') {
    return 'border-deep-burgundy text-deep-burgundy bg-light-surface-container';
  }
  if (label === 'Past Event') {
    return 'border-soft-warm-grey text-olive-ink bg-light-surface-container';
  }
  if (label === 'Date Not Confirmed' || label === 'Price Not Available') {
    return 'border-olive-ink/40 text-olive-ink';
  }
  return 'border-deep-burgundy/40 text-deep-burgundy';
}

export function EventCard({ event: e, saved, onToggleSave }: EventCardProps) {
  const { isUpcoming, convertPriceApprox } = useEvents();
  const upcoming = isUpcoming(e);
  const badgeLabel = e.freshnessLabel || e.verificationStatus;
  const approxInr = e.currency !== 'INR' ? convertPriceApprox(e, 'INR') : null;

  return (
    <article className="group flex flex-col border border-soft-warm-grey bg-ivory-elevated rounded-none overflow-hidden transition-colors duration-state-change hover:border-near-black h-full">
      <a
        href={getEventPath(e)}
        className="block aspect-[16/10] w-full overflow-hidden bg-light-surface-container relative"
      >
        <ArchivalImage
          src={e.image}
          alt={e.imageAlt}
          plateKicker={e.category}
          plateTitle={e.title}
          plateLocation={`${e.city}, ${e.state}`}
          plateStatus={badgeLabel}
          className="w-full h-full object-cover"
        />
      </a>
      <div className="p-gutter-lg flex flex-col gap-gutter-sm flex-1 justify-between">
        <div>
          <div className="flex items-center justify-between gap-gutter-xs mb-gutter-xs">
            <span className="font-label text-label-sm uppercase text-deep-burgundy truncate">
              {e.category}
            </span>
            <span
              className={`font-label text-label-sm uppercase px-1.5 py-0.5 border shrink-0 ${getFreshnessBadgeClasses(badgeLabel)}`}
            >
              {badgeLabel}
            </span>
          </div>
          <h3 className="font-headline text-headline-sm text-near-black mb-gutter-xs">
            <a
              href={getEventPath(e)}
              className="hover:text-deep-burgundy transition-colors duration-state-change"
            >
              {e.title}
            </a>
          </h3>
          <p className="font-body text-body-sm text-olive-ink flex items-center gap-1.5 mb-1">
            <Calendar className="w-3.5 h-3.5 shrink-0 text-deep-burgundy" aria-hidden="true" />
            <span className="truncate">{e.dateDisplay}</span>
          </p>
          <p className="font-body text-body-sm text-olive-ink flex items-center gap-1.5 mb-gutter-xs">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-olive-ink" aria-hidden="true" />
            <span className="truncate">
              {e.city}, {e.state}
              {e.country !== 'India' ? `, ${e.country}` : ''}
            </span>
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant line-clamp-2">
            {e.shortIntro}
          </p>
          {e.priceInfo && (
            <p className="font-label text-label-sm text-near-black mt-2 truncate">
              {e.priceInfo}
              {approxInr ? ` (${approxInr})` : ''}
            </p>
          )}
        </div>
        <div className="pt-gutter-md mt-gutter-sm border-t border-soft-warm-grey flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-sm text-near-black truncate">
              {e.eventStatus === 'cancelled'
                ? 'Cancelled · Check Official Source'
                : upcoming
                  ? e.organizerName
                  : 'Concluded · Archive Record'}
            </span>
            <span className="font-label text-label-sm text-olive-ink/80 truncate">
              {e.sourceName && e.sourceName !== 'sidequest-verified'
                ? `Source: ${e.sourceName} · `
                : ''}
              Checked {e.lastVerified}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onToggleSave('event', e.id, e.title)}
            aria-label={saved ? 'Remove event from saved' : 'Save event'}
            className={`inline-flex items-center justify-center w-9 h-9 border shrink-0 transition-colors duration-state-change cursor-pointer ${
              saved
                ? 'border-deep-burgundy bg-deep-burgundy text-warm-ivory'
                : 'border-soft-warm-grey bg-light-surface text-near-black hover:border-deep-burgundy'
            }`}
          >
            <Bookmark
              className="w-[17px] h-[17px]"
              fill={saved ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </article>
  );
}

interface EventsPageProps {
  location: UserLocation;
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
}

export function EventsPage({ location, isSaved, onToggleSave }: EventsPageProps) {
  const {
    events,
    upcomingEvents,
    pastEvents,
    cancelledEvents,
    categories,
    freshness,
    fxRates,
    isInDateWindow,
  } = useEvents();

  const [tab, setTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');
  const [category, setCategory] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [dateWindow, setDateWindow] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [budget, setBudget] = useState('all');
  const [currencyFilter, setCurrencyFilter] = useState('all');
  const [freeOnly, setFreeOnly] = useState(false);
  const [indoorOutdoor, setIndoorOutdoor] = useState('all');
  const [durationFilter, setDurationFilter] = useState('all');
  const [accessibilityOnly, setAccessibilityOnly] = useState(false);

  const sourceList =
    tab === 'upcoming' ? upcomingEvents : tab === 'past' ? pastEvents : cancelledEvents;

  const availableCountries = useMemo(
    () => Array.from(new Set(events.map((e) => e.country))).sort(),
    [events]
  );
  const availableStates = useMemo(
    () =>
      Array.from(
        new Set(
          events
            .filter((e) => countryFilter === 'all' || e.country === countryFilter)
            .map((e) => e.state)
            .filter(Boolean)
        )
      ).sort(),
    [events, countryFilter]
  );
  const availableCities = useMemo(
    () =>
      Array.from(
        new Set(
          events
            .filter(
              (e) =>
                (countryFilter === 'all' || e.country === countryFilter) &&
                (stateFilter === 'all' || e.state === stateFilter)
            )
            .map((e) => e.city)
        )
      ).sort(),
    [events, countryFilter, stateFilter]
  );
  const availableCurrencies = useMemo(
    () => Array.from(new Set(events.map((e) => e.currency))).sort(),
    [events]
  );

  const filtered = useMemo(() => {
    return sourceList.filter((e) => {
      if (category !== 'all' && e.category !== category) return false;
      if (countryFilter !== 'all' && e.country !== countryFilter) return false;
      if (stateFilter !== 'all' && e.state !== stateFilter) return false;
      if (cityFilter !== 'all' && e.city !== cityFilter) return false;
      if (budget !== 'all' && e.budgetTier !== budget) return false;
      if (currencyFilter !== 'all' && e.currency !== currencyFilter) return false;
      if (freeOnly && e.priceType !== 'free' && e.budgetTier !== 'free') return false;
      if (
        indoorOutdoor !== 'all' &&
        !e.indoorOutdoor.toLowerCase().includes(indoorOutdoor.toLowerCase()) &&
        e.indoorOutdoor !== 'Both'
      ) {
        return false;
      }
      if (durationFilter !== 'all' && e.durationBucket !== durationFilter) return false;
      if (accessibilityOnly && !e.accessibility) return false;
      if (tab === 'upcoming' && !isInDateWindow(e, dateWindow, customStart, customEnd)) {
        return false;
      }
      return true;
    });
  }, [
    sourceList,
    category,
    countryFilter,
    stateFilter,
    cityFilter,
    budget,
    currencyFilter,
    freeOnly,
    indoorOutdoor,
    durationFilter,
    accessibilityOnly,
    dateWindow,
    customStart,
    customEnd,
    tab,
    isInDateWindow,
  ]);

  const localNote =
    !location.isGlobal && upcomingEvents.some((e) => e.city === location.city)
      ? `Showing real, verifiable festivals and live-synced events. ${
          upcomingEvents.filter((e) => e.city === location.city).length
        } currently listed in ${location.city}.`
      : 'SIDEQUEST combines verified official-source listings with automated event API adapters. Events are never fabricated to fill city views.';

  const resetFilters = () => {
    setCategory('all');
    setCountryFilter('all');
    setStateFilter('all');
    setCityFilter('all');
    setDateWindow('all');
    setCustomStart('');
    setCustomEnd('');
    setBudget('all');
    setCurrencyFilter('all');
    setFreeOnly(false);
    setIndoorOutdoor('all');
    setDurationFilter('all');
    setAccessibilityOnly(false);
  };

  return (
    <div className="sq-anim-stamp">
      <section className="bg-dark-surface text-warm-ivory border-b border-charcoal-elevated">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-section-sm lg:py-section-md">
          <nav
            aria-label="Breadcrumb"
            className="font-label text-label-sm uppercase text-soft-warm-grey mb-gutter-md"
          >
            <a href="/" className="hover:text-warm-ivory">
              Home
            </a>{' '}
            / <span className="text-warm-ivory">Events</span>
          </nav>
          <span className="font-label text-label-sm uppercase text-soft-warm-grey">
            Live &amp; Verified Events Calendar · Reference Date {TODAY_ISO}
          </span>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-warm-ivory mt-1 mb-gutter-sm">
            Real Events &amp; Festivals
          </h1>
          <p className="font-body text-body-lg text-dark-on-surface-variant max-w-2xl mb-gutter-md">
            {localNote}
          </p>
          <p className="font-body text-body-sm text-soft-warm-grey border-l-2 border-deep-burgundy pl-3 max-w-2xl">
            SIDEQUEST is a discovery platform, not the event organiser or ticket seller. Always
            verify schedules, entry policies, and ticket availability on the official organiser
            website.
          </p>
        </div>
      </section>

      <section className="bg-light-surface py-section-sm">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          {/* Data freshness transparency bar */}
          <div className="border border-soft-warm-grey bg-ivory-elevated px-gutter-lg py-3 mb-gutter-lg flex flex-wrap items-center justify-between gap-gutter-sm font-label text-label-sm text-olive-ink">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                Data Mode:{' '}
                <strong className="text-near-black uppercase">
                  {freshness.source === 'backend-db' ? 'Live Sync Engine' : 'Verified Baseline'}
                </strong>
              </span>
              <span>
                Live APIs Active:{' '}
                <strong className="text-near-black">
                  {freshness.connectedLiveProviders} / {Math.max(1, freshness.totalProviders - 1)}
                </strong>
              </span>
              <span>
                Last Sync:{' '}
                <strong className="text-near-black">
                  {freshness.lastSuccessfulSync
                    ? new Date(freshness.lastSuccessfulSync).toLocaleString()
                    : `Verified ${TODAY_ISO}`}
                </strong>
              </span>
            </div>
            <span>
              {fxRates.available
                ? `FX: Frankfurter ECB (${fxRates.date || 'latest'})`
                : 'Prices shown in original published currency'}
            </span>
          </div>

          {/* Upcoming vs Past vs Cancelled tabs */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
            <div className="inline-flex flex-wrap border border-near-black bg-ivory-elevated">
              <button
                type="button"
                onClick={() => setTab('upcoming')}
                className={`px-gutter-lg py-2.5 font-label text-label-sm uppercase cursor-pointer whitespace-nowrap ${
                  tab === 'upcoming'
                    ? 'bg-deep-burgundy text-warm-ivory'
                    : 'text-near-black hover:bg-light-surface-container'
                }`}
              >
                Upcoming &amp; Live ({upcomingEvents.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('past')}
                className={`px-gutter-lg py-2.5 font-label text-label-sm uppercase cursor-pointer whitespace-nowrap ${
                  tab === 'past'
                    ? 'bg-near-black text-warm-ivory'
                    : 'text-near-black hover:bg-light-surface-container'
                }`}
              >
                Past Archive ({pastEvents.length})
              </button>
              {cancelledEvents.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTab('cancelled')}
                  className={`px-gutter-lg py-2.5 font-label text-label-sm uppercase cursor-pointer whitespace-nowrap ${
                    tab === 'cancelled'
                      ? 'bg-near-black text-warm-ivory'
                      : 'text-near-black hover:bg-light-surface-container'
                  }`}
                >
                  Cancelled ({cancelledEvents.length})
                </button>
              )}
            </div>
            <span className="font-label text-label-sm uppercase text-olive-ink tabular-nums">
              {filtered.length} {filtered.length === 1 ? 'event' : 'events'} shown
            </span>
          </div>

          {/* Filter bar */}
          <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg mb-gutter-xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-gutter-md">
              <div>
                <label
                  htmlFor="ev-country"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Country
                </label>
                <select
                  id="ev-country"
                  value={countryFilter}
                  onChange={(e) => {
                    setCountryFilter(e.target.value);
                    setStateFilter('all');
                    setCityFilter('all');
                  }}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">All Countries</option>
                  {availableCountries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ev-state"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  State / Region
                </label>
                <select
                  id="ev-state"
                  value={stateFilter}
                  onChange={(e) => {
                    setStateFilter(e.target.value);
                    setCityFilter('all');
                  }}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">All Regions</option>
                  {availableStates.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ev-city"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  City
                </label>
                <select
                  id="ev-city"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">All Cities</option>
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ev-cat"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Category
                </label>
                <select
                  id="ev-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              {tab === 'upcoming' && (
                <div>
                  <label
                    htmlFor="ev-date"
                    className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                  >
                    Date Window
                  </label>
                  <select
                    id="ev-date"
                    value={dateWindow}
                    onChange={(e) => setDateWindow(e.target.value)}
                    className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                  >
                    <option value="all">All Upcoming</option>
                    <option value="today">Today</option>
                    <option value="tomorrow">Tomorrow</option>
                    <option value="this-week">This Week</option>
                    <option value="this-weekend">This Weekend</option>
                    <option value="next-weekend">Next Weekend</option>
                    <option value="ongoing">Happening Now</option>
                    <option value="jan-2027">January 2027</option>
                    <option value="feb-2027">February 2027</option>
                    <option value="custom">Custom Date Range</option>
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="ev-budget"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Budget
                </label>
                <select
                  id="ev-budget"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">Any Budget</option>
                  <option value="free">Free</option>
                  <option value="under-500">Under ₹500</option>
                  <option value="500-1000">₹500–₹1,000</option>
                  <option value="1000-2500">₹1,000–₹2,500</option>
                  <option value="2500-plus">₹2,500+ / Packages</option>
                  <option value="flexible">International / Flexible</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="ev-currency"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Currency
                </label>
                <select
                  id="ev-currency"
                  value={currencyFilter}
                  onChange={(e) => setCurrencyFilter(e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">All Currencies</option>
                  {availableCurrencies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ev-env"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Setting
                </label>
                <select
                  id="ev-env"
                  value={indoorOutdoor}
                  onChange={(e) => setIndoorOutdoor(e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">Indoor &amp; Outdoor</option>
                  <option value="Indoor">Indoor</option>
                  <option value="Outdoor">Outdoor</option>
                  <option value="Online">Online</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="ev-dur"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Duration
                </label>
                <select
                  id="ev-dur"
                  value={durationFilter}
                  onChange={(e) => setDurationFilter(e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">Any Duration</option>
                  <option value="1-2-hours">1–2 Hours</option>
                  <option value="2-3-hours">2–3 Hours</option>
                  <option value="half-day">Half Day</option>
                  <option value="full-day">Full Day / Multi-Day</option>
                </select>
              </div>
              <div className="flex flex-col justify-end gap-1.5">
                <label className="inline-flex items-center gap-2 font-body text-body-sm text-near-black cursor-pointer">
                  <input
                    type="checkbox"
                    checked={freeOnly}
                    onChange={(e) => setFreeOnly(e.target.checked)}
                    className="accent-deep-burgundy"
                  />
                  <span>Free entry only</span>
                </label>
                <label className="inline-flex items-center gap-2 font-body text-body-sm text-near-black cursor-pointer">
                  <input
                    type="checkbox"
                    checked={accessibilityOnly}
                    onChange={(e) => setAccessibilityOnly(e.target.checked)}
                    className="accent-deep-burgundy"
                  />
                  <span>Accessibility info listed</span>
                </label>
              </div>
            </div>

            {tab === 'upcoming' && dateWindow === 'custom' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md mt-gutter-md pt-gutter-md border-t border-soft-warm-grey">
                <div>
                  <label htmlFor="ev-start" className="block font-label text-label-sm uppercase text-olive-ink mb-1">
                    From Date
                  </label>
                  <input
                    id="ev-start"
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="ev-end" className="block font-label text-label-sm uppercase text-olive-ink mb-1">
                    To Date
                  </label>
                  <input
                    id="ev-end"
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2"
                  />
                </div>
              </div>
            )}

            <div className="mt-gutter-md pt-gutter-md border-t border-soft-warm-grey flex justify-end">
              <button
                type="button"
                onClick={resetFilters}
                className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 cursor-pointer"
              >
                Clear all event filters
              </button>
            </div>
          </div>

          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              {filtered.map((e) => (
                <EventCard
                  key={e.id}
                  event={e}
                  saved={isSaved('event', e.id)}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          ) : (
            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-xl text-center">
              <h2 className="font-headline text-headline-md text-near-black mb-2">
                No verified events match these filters
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-lg">
                We only publish real, verifiable events with confirmed organiser details.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-gutter-lg py-2.5 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase cursor-pointer"
              >
                Show All {tab === 'upcoming' ? 'Upcoming' : tab === 'past' ? 'Past' : 'Cancelled'} Events
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

interface EventDetailPageProps {
  slug: string;
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
}

export function EventDetailPage({ slug, isSaved, onToggleSave }: EventDetailPageProps) {
  const { events, upcomingEvents, isUpcoming, formatLocalDateTime, convertPriceApprox, fxRates } =
    useEvents();

  const e = events.find((item) => item.slug === slug);
  if (!e) {
    return (
      <section className="bg-light-surface py-section-lg text-center sq-anim-unfold">
        <div className="max-w-xl mx-auto px-gutter-md">
          <h1 className="font-headline text-headline-lg text-near-black mb-gutter-md">
            Event not found
          </h1>
          <a
            href="/events"
            className="inline-block px-gutter-lg py-3 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase"
          >
            Back to Events
          </a>
        </div>
      </section>
    );
  }

  const upcoming = isUpcoming(e);
  const saved = isSaved('event', e.id);
  const badgeLabel = e.freshnessLabel || e.verificationStatus;
  const approxInr = e.currency !== 'INR' ? convertPriceApprox(e, 'INR') : null;
  const linkedVenue = e.venueDiscoveryId
    ? DISCOVERIES.find((d) => d.id === e.venueDiscoveryId)
    : undefined;
  const hasCityPage = Boolean(
    LOCATIONS[e.country]?.states[e.state]?.cities.some((c) => c.name === e.city)
  );
  const otherEvents = upcomingEvents.filter((item) => item.id !== e.id).slice(0, 3);
  const mapUrl =
    e.lat != null && e.lng != null
      ? `https://www.openstreetmap.org/?mlat=${e.lat}&mlon=${e.lng}#map=15/${e.lat}/${e.lng}`
      : null;

  return (
    <article className="bg-light-surface sq-anim-dossier">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-gutter-lg">
        <nav
          aria-label="Breadcrumb"
          className="font-label text-label-sm uppercase text-olive-ink mb-gutter-lg"
        >
          <a href="/" className="hover:text-deep-burgundy">
            Home
          </a>{' '}
          /{' '}
          <a href="/events" className="hover:text-deep-burgundy">
            Events
          </a>{' '}
          / <span className="text-near-black">{e.title}</span>
        </nav>

        {(e.eventStatus === 'cancelled' ||
          e.eventStatus === 'postponed' ||
          e.eventStatus === 'expired') && (
          <div className="border border-deep-burgundy bg-ivory-elevated p-gutter-md mb-gutter-lg font-body text-body-sm text-near-black">
            <strong className="text-deep-burgundy uppercase font-label text-label-sm mr-2">
              {e.eventStatus === 'cancelled'
                ? 'Cancelled'
                : e.eventStatus === 'postponed'
                  ? 'Postponed'
                  : 'Past Event Archive'}
            </strong>
            {e.eventStatus === 'cancelled'
              ? 'This event has been marked cancelled by its source. Do not travel without confirming directly with the organiser.'
              : e.eventStatus === 'postponed'
                ? 'This event has been postponed. Check the official organiser link for revised dates.'
                : 'This event has concluded and is retained for reference only.'}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pb-section-sm border-b border-soft-warm-grey">
          <div className="lg:col-span-6">
            <div className="aspect-[16/10] w-full overflow-hidden border border-soft-warm-grey bg-light-surface-container">
              <ArchivalImage
                src={e.image}
                alt={e.imageAlt}
                plateKicker={e.category}
                plateTitle={e.title}
                plateLocation={`${e.city}, ${e.state}, ${e.country}`}
                plateStatus={badgeLabel}
                className="w-full h-full object-cover"
                loading="eager"
              />
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between gap-gutter-md">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-gutter-sm">
                <span className="font-label text-label-sm uppercase text-deep-burgundy">
                  {e.category}
                  {e.subcategory ? ` · ${e.subcategory}` : ''}
                </span>
                <span
                  className={`font-label text-label-sm uppercase px-2 py-0.5 border ${getFreshnessBadgeClasses(badgeLabel)}`}
                >
                  {badgeLabel}
                </span>
              </div>
              <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-near-black mb-gutter-sm">
                {e.title}
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-variant mb-gutter-md">
                {e.shortIntro}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md border-y border-soft-warm-grey py-gutter-md">
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Published Dates
                  </span>
                  <span className="font-body text-body-sm text-near-black font-bold">
                    {e.dateDisplay}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Local Timing
                  </span>
                  <span className="font-body text-body-sm text-near-black">
                    {formatLocalDateTime(e)}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Third-Party Organiser
                  </span>
                  <span className="font-body text-body-sm text-near-black font-bold">
                    {e.organizerName}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Published Price
                  </span>
                  <span className="font-body text-body-sm text-near-black">
                    {e.priceInfo}
                    {approxInr ? ` (${approxInr})` : ''}
                  </span>
                  {approxInr && fxRates.date && (
                    <span className="block font-label text-label-sm text-olive-ink">
                      Converted via Frankfurter ECB ({fxRates.date})
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <a
                href={e.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-gutter-lg py-3 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase tracking-widest hover:bg-near-black transition-colors duration-state-change"
              >
                <span>Official Website</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
              {e.ticketUrl && e.ticketUrl !== e.officialUrl && upcoming && (
                <a
                  href={e.ticketUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-gutter-md py-3 border border-near-black text-near-black font-label text-label-lg uppercase"
                >
                  Registration ↗
                </a>
              )}
              <button
                type="button"
                onClick={() => onToggleSave('event', e.id, e.title)}
                className="px-gutter-md py-3 border border-soft-warm-grey bg-ivory-elevated text-near-black font-label text-label-lg uppercase hover:border-near-black cursor-pointer"
              >
                {saved ? 'Saved' : 'Save Event'}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl py-section-sm">
          <div className="lg:col-span-8 space-y-gutter-lg max-w-prose">
            <div>
              <h2 className="font-headline text-headline-md text-near-black mb-2">
                About This Event
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {e.description}
              </p>
            </div>

            {(e.accessibility || e.ageRestrictions || e.bookingFeeNote) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                {e.ageRestrictions && (
                  <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-md">
                    <h3 className="font-label text-label-sm uppercase text-olive-ink mb-1">
                      Age Suitability
                    </h3>
                    <p className="font-body text-body-sm text-near-black">{e.ageRestrictions}</p>
                  </div>
                )}
                {e.accessibility && (
                  <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-md">
                    <h3 className="font-label text-label-sm uppercase text-olive-ink mb-1">
                      Accessibility Notes
                    </h3>
                    <p className="font-body text-body-sm text-near-black">{e.accessibility}</p>
                  </div>
                )}
                {e.bookingFeeNote && (
                  <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-md sm:col-span-2">
                    <h3 className="font-label text-label-sm uppercase text-olive-ink mb-1">
                      Booking &amp; Fees Note
                    </h3>
                    <p className="font-body text-body-sm text-near-black">{e.bookingFeeNote}</p>
                  </div>
                )}
              </div>
            )}

            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg">
              <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-2">
                Availability &amp; Platform Notice
              </h2>
              <p className="font-body text-body-sm text-near-black mb-2">{e.availabilityNote}</p>
              <p className="font-body text-body-sm text-olive-ink">
                SIDEQUEST is a discovery platform and is not affiliated with or operating this event.
              </p>
            </div>

            {(e.changeHistory || []).length > 0 && (
              <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg">
                <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-2">
                  Recent Change Log
                </h2>
                <ul className="space-y-1 font-body text-body-sm text-near-black">
                  {e.changeHistory?.slice(-5).reverse().map((c, idx) => (
                    <li key={`${c.at}-${idx}`}>
                      <span className="text-olive-ink">{new Date(c.at).toLocaleDateString()}:</span>{' '}
                      <strong>{c.field}</strong> updated from &ldquo;{c.from}&rdquo; to &ldquo;{c.to}&rdquo;
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-gutter-md">
            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg space-y-gutter-md">
              <h2 className="font-label text-label-sm uppercase text-deep-burgundy">
                Venue &amp; Verification
              </h2>
              <div>
                <span className="block font-label text-label-sm uppercase text-olive-ink">
                  Venue
                </span>
                <p className="font-body text-body-sm text-near-black font-bold">{e.venueName}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                  {e.address}
                </p>
                {mapUrl && (
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-1.5 font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4"
                  >
                    Open Map Coordinates ↗
                  </a>
                )}
              </div>
              {linkedVenue && (
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Connected Place Guide
                  </span>
                  <a
                    href={getDiscoveryPath(linkedVenue)}
                    className="font-body text-body-sm text-deep-burgundy underline underline-offset-2"
                  >
                    {linkedVenue.title} →
                  </a>
                </div>
              )}
              {hasCityPage && (
                <div className="flex flex-wrap gap-3">
                  <a
                    href={getCityPath(e.country, e.state, e.city)}
                    className="font-label text-label-sm uppercase text-near-black underline underline-offset-4"
                  >
                    {e.city} Guide
                  </a>
                  <a
                    href={getStatePath(e.country, e.state)}
                    className="font-label text-label-sm uppercase text-olive-ink underline underline-offset-4"
                  >
                    {e.state}
                  </a>
                </div>
              )}
              <div className="pt-gutter-sm border-t border-soft-warm-grey">
                <span className="block font-label text-label-sm uppercase text-olive-ink">
                  Verification Sources
                </span>
                <ul className="space-y-1 mt-1">
                  {e.sourceUrls.map((url) => (
                    <li key={url}>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-body text-body-sm text-deep-burgundy underline break-all"
                      >
                        {url}
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="font-label text-label-sm text-olive-ink mt-2">
                  Source: {e.sourceName || 'sidequest-verified'} · Last checked {e.lastVerified}
                </p>
              </div>
            </div>
          </aside>
        </div>

        {otherEvents.length > 0 && (
          <div className="pt-section-sm border-t border-soft-warm-grey">
            <h2 className="font-headline text-headline-lg text-near-black mb-gutter-lg">
              More Upcoming Events
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {otherEvents.map((item) => (
                <EventCard
                  key={item.id}
                  event={item}
                  saved={isSaved('event', item.id)}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
