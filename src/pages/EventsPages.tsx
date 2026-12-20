import { useMemo, useState } from 'react';
import { Bookmark, Calendar, ExternalLink, MapPin } from 'lucide-react';
import { ArchivalImage } from '../components/ArchivalImage';
import { DISCOVERIES } from '../data/content';
import {
  EVENT_CATEGORIES,
  EVENTS,
  getEventPath,
  getPastEvents,
  getUpcomingEvents,
  isEventUpcoming,
  TODAY_ISO,
} from '../data/events';
import { LOCATIONS } from '../data/locations';
import type { EventItem, SavedItemType, UserLocation } from '../types';
import { getCityPath, getDiscoveryPath, getStatePath } from '../utils/seo';

interface EventCardProps {
  event: EventItem;
  saved: boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
}

export function EventCard({ event: e, saved, onToggleSave }: EventCardProps) {
  const upcoming = isEventUpcoming(e);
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
          plateStatus={e.verificationStatus}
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
              className={`font-label text-label-sm uppercase px-1.5 py-0.5 border shrink-0 ${
                e.verificationStatus === 'Past Event'
                  ? 'border-soft-warm-grey text-olive-ink bg-light-surface-container'
                  : e.verificationStatus === 'Unverified'
                    ? 'border-olive-ink/40 text-olive-ink'
                    : 'border-deep-burgundy/40 text-deep-burgundy'
              }`}
            >
              {e.verificationStatus}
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
            </span>
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant line-clamp-2">
            {e.shortIntro}
          </p>
        </div>
        <div className="pt-gutter-md mt-gutter-sm border-t border-soft-warm-grey flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-sm text-near-black truncate">
              {upcoming ? e.organizerName : 'Concluded · Archive Record'}
            </span>
            <span className="font-label text-label-sm text-olive-ink/80 truncate">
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
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [category, setCategory] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [dateWindow, setDateWindow] = useState('all');
  const [budget, setBudget] = useState('all');
  const [indoorOutdoor, setIndoorOutdoor] = useState('all');

  const upcoming = useMemo(() => getUpcomingEvents(), []);
  const past = useMemo(() => getPastEvents(), []);
  const sourceList = tab === 'upcoming' ? upcoming : past;

  const availableStates = useMemo(
    () => Array.from(new Set(EVENTS.map((e) => e.state))).sort(),
    []
  );
  const availableCities = useMemo(
    () =>
      Array.from(
        new Set(
          EVENTS.filter((e) => stateFilter === 'all' || e.state === stateFilter).map(
            (e) => e.city
          )
        )
      ).sort(),
    [stateFilter]
  );

  const filtered = useMemo(() => {
    return sourceList.filter((e) => {
      if (category !== 'all' && e.category !== category) return false;
      if (stateFilter !== 'all' && e.state !== stateFilter) return false;
      if (cityFilter !== 'all' && e.city !== cityFilter) return false;
      if (budget !== 'all' && e.budgetTier !== budget) return false;
      if (indoorOutdoor !== 'all' && e.indoorOutdoor !== indoorOutdoor && e.indoorOutdoor !== 'Both')
        return false;
      if (tab === 'upcoming' && dateWindow !== 'all') {
        if (dateWindow === 'ongoing' && !(e.startDate <= TODAY_ISO && e.endDate >= TODAY_ISO))
          return false;
        if (dateWindow === 'jan-2027' && !(e.startDate <= '2027-01-31' && e.endDate >= '2027-01-01'))
          return false;
        if (dateWindow === 'feb-2027' && !(e.startDate <= '2027-02-28' && e.endDate >= '2027-02-01'))
          return false;
      }
      return true;
    });
  }, [sourceList, category, stateFilter, cityFilter, budget, indoorOutdoor, dateWindow, tab]);

  const localNote =
    !location.isGlobal && upcoming.some((e) => e.city === location.city)
      ? `Showing verified festivals and events across India. ${
          upcoming.filter((e) => e.city === location.city).length
        } currently listed in ${location.city}.`
      : 'SIDEQUEST lists verified upcoming festivals, exhibitions, and literary gatherings. Events are never fabricated to fill city views.';

  const resetFilters = () => {
    setCategory('all');
    setStateFilter('all');
    setCityFilter('all');
    setDateWindow('all');
    setBudget('all');
    setIndoorOutdoor('all');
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
            Verified Events Calendar · Reference Date {TODAY_ISO}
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
          {/* Upcoming vs Past Archive tabs */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
            <div className="inline-flex border border-near-black bg-ivory-elevated">
              <button
                type="button"
                onClick={() => setTab('upcoming')}
                className={`px-gutter-lg py-2.5 font-label text-label-sm uppercase cursor-pointer whitespace-nowrap ${
                  tab === 'upcoming'
                    ? 'bg-deep-burgundy text-warm-ivory'
                    : 'text-near-black hover:bg-light-surface-container'
                }`}
              >
                Upcoming &amp; Live ({upcoming.length})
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
                Past Events Archive ({past.length})
              </button>
            </div>
            <span className="font-label text-label-sm uppercase text-olive-ink tabular-nums">
              {filtered.length} {filtered.length === 1 ? 'event' : 'events'} shown
            </span>
          </div>

          {/* Filter bar */}
          <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg mb-gutter-xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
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
                  {EVENT_CATEGORIES.map((c) => (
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
                  State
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
                  <option value="all">All States</option>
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
                    <option value="ongoing">Happening Now</option>
                    <option value="jan-2027">January 2027</option>
                    <option value="feb-2027">February 2027</option>
                  </select>
                </div>
              )}
              <div>
                <label
                  htmlFor="ev-budget"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Entry / Budget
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
                  <option value="1000-2500">₹1,000–₹2,500</option>
                  <option value="2500-plus">₹2,500+ / Packages</option>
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
                </select>
              </div>
            </div>
            <div className="mt-gutter-md pt-gutter-md border-t border-soft-warm-grey flex justify-end">
              <button
                type="button"
                onClick={resetFilters}
                className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 cursor-pointer"
              >
                Clear event filters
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
                Show All {tab === 'upcoming' ? 'Upcoming' : 'Past'} Events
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
  const e = EVENTS.find((item) => item.slug === slug);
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

  const upcoming = isEventUpcoming(e);
  const saved = isSaved('event', e.id);
  const linkedVenue = e.venueDiscoveryId
    ? DISCOVERIES.find((d) => d.id === e.venueDiscoveryId)
    : undefined;
  const hasCityPage = Boolean(
    LOCATIONS[e.country]?.states[e.state]?.cities.some((c) => c.name === e.city)
  );
  const otherEvents = getUpcomingEvents()
    .filter((item) => item.id !== e.id)
    .slice(0, 3);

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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pb-section-sm border-b border-soft-warm-grey">
          <div className="lg:col-span-6">
            <div className="aspect-[16/10] w-full overflow-hidden border border-soft-warm-grey bg-light-surface-container">
              <ArchivalImage
                src={e.image}
                alt={e.imageAlt}
                plateKicker={e.category}
                plateTitle={e.title}
                plateLocation={`${e.city}, ${e.state}, ${e.country}`}
                plateStatus={e.verificationStatus}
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
                </span>
                <span className="font-label text-label-sm uppercase px-2 py-0.5 border border-near-black text-near-black">
                  {e.verificationStatus}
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
                    Timing
                  </span>
                  <span className="font-body text-body-sm text-near-black">{e.timeDisplay}</span>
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
                  <span className="font-body text-body-sm text-near-black">{e.priceInfo}</span>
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
            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg">
              <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-2">
                Availability &amp; Platform Notice
              </h2>
              <p className="font-body text-body-sm text-near-black mb-2">{e.availabilityNote}</p>
              <p className="font-body text-body-sm text-olive-ink">
                SIDEQUEST is a discovery platform and is not affiliated with or operating this event.
              </p>
            </div>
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
                  Status: {e.verificationStatus} · Last verified {e.lastVerified}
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
