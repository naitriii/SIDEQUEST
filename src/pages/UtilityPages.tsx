import { useEffect, useState, type FormEvent } from 'react';
import { useEvents } from '../context/EventsContext';
import { DiscoveryCard, TripCard } from '../components/Cards';
import { CATEGORIES, COLLECTIONS, DISCOVERIES, JOURNAL, TRIPS } from '../data/content';
import { getEventPath } from '../data/events';
import { LOCATIONS } from '../data/locations';
import type { SavedItem, SavedItemType, UserLocation } from '../types';
import { slugify } from '../utils/geo';
import { EventCard } from './EventsPages';

export function AboutPage() {
  const { events } = useEvents();
  return (
    <section className="bg-light-surface py-section-sm lg:py-section-lg sq-anim-unfold">
      <div className="max-w-[960px] mx-auto px-gutter-md">
        <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-olive-ink mb-gutter-md">
          <a href="/" className="hover:text-deep-burgundy">
            Home
          </a>{' '}
          / <span className="text-near-black">About</span>
        </nav>
        <span className="font-label text-label-sm uppercase text-deep-burgundy">
          About SIDEQUEST
        </span>
        <h1 className="font-headline text-display-lg-mobile lg:text-display-xl text-near-black mt-2 mb-gutter-xl">
          For the curious, not the conventional.
        </h1>
        <div className="space-y-gutter-lg max-w-prose font-body text-body-lg text-light-on-surface-variant">
          <p className="text-near-black sq-dropcap">
            SIDEQUEST exists for people who believe there is always something more interesting to
            discover.
          </p>
          <p>
            It is for people who want to try something unfamiliar, explore an overlooked place,
            find a new hobby, meet interesting people, discover a creative process or plan a
            memorable experience.
          </p>
          <p>
            The platform is built around curiosity rather than conventional recommendations. We
            refuse to invent venues, fabricate opening hours, or pretend unconfirmed dates are
            guaranteed departures. Every entry carries an explicit status:{' '}
            <strong className="text-near-black">Verified</strong> (confirmed from official sources),{' '}
            <strong className="text-near-black">Estimated</strong> (publicly indicative timing or
            cost), <strong className="text-near-black">Unverified</strong> (awaiting direct
            confirmation), or <strong className="text-near-black">Past Event</strong> (archived
            after its published end date).
          </p>
        </div>

        <div className="mt-section-sm pt-gutter-xl border-t border-near-black grid grid-cols-1 sm:grid-cols-2 gap-gutter-xl">
          <div>
            <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-sm">
              Five Worlds
            </h2>
            <ul className="divide-y divide-soft-warm-grey border-t border-soft-warm-grey">
              {CATEGORIES.map((c) => (
                <li key={c.id} className="py-2">
                  <a
                    href={c.route}
                    className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                  >
                    {c.num} · {c.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-sm">
              Explore the Archive
            </h2>
            <ul className="divide-y divide-soft-warm-grey border-t border-soft-warm-grey">
              <li className="py-2">
                <a href="/discover" className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline">
                  All {DISCOVERIES.length} Real Discoveries
                </a>
              </li>
              <li className="py-2">
                <a href="/events" className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline">
                  Events &amp; Festivals ({events.length} Listings)
                </a>
              </li>
              <li className="py-2">
                <a href="/trips" className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline">
                  Trips &amp; Weekend Getaways
                </a>
              </li>
              <li className="py-2">
                <a href="/collections" className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline">
                  Curated Collections
                </a>
              </li>
              <li className="py-2">
                <a href="/journal" className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline">
                  The SIDEQUEST Journal
                </a>
              </li>
              <li className="py-2">
                <a href="/locations" className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline">
                  Locations Directory
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

interface SavedPageProps {
  saved: SavedItem[];
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
}

export function SavedPage({ saved, onToggleSave }: SavedPageProps) {
  const { events } = useEvents();
  const items = saved
    .map((s) => {
      if (s.type === 'discovery') {
        const d = DISCOVERIES.find((x) => x.id === s.id);
        return d
          ? {
              ...s,
              title: d.title,
              meta: `${d.category} · ${d.isOnline ? 'Online' : d.city}`,
              href: `/${d.category}/${d.slug}`,
            }
          : null;
      }
      if (s.type === 'trip') {
        const t = TRIPS.find((x) => x.id === s.id);
        return t
          ? {
              ...s,
              title: t.title,
              meta: `Trip · ${t.days}D/${t.nights}N`,
              href: `/trips/${t.slug}`,
            }
          : null;
      }
      if (s.type === 'event') {
        const ev = events.find((x) => x.id === s.id);
        return ev
          ? {
              ...s,
              title: ev.title,
              meta: `Event · ${ev.city} · ${ev.dateDisplay}`,
              href: getEventPath(ev),
            }
          : null;
      }
      if (s.type === 'collection') {
        const c = COLLECTIONS.find((x) => x.id === s.id);
        return c
          ? {
              ...s,
              title: c.title,
              meta: `Collection · ${c.discoveryIds.length} entries`,
              href: `/collections/${slugify(c.title)}`,
            }
          : null;
      }
      if (s.type === 'journal') {
        const j = JOURNAL.find((x) => x.id === s.id);
        return j
          ? {
              ...s,
              title: j.title,
              meta: `Journal · ${j.readTime}`,
              href: `/journal/${j.slug}`,
            }
          : null;
      }
      return null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <section className="bg-light-surface py-section-sm sq-anim-unfold">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
        <span className="font-label text-label-sm uppercase text-deep-burgundy">Saved Locally</span>
        <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-near-black mt-1 mb-gutter-xl tabular-nums">
          Your Saved Sidequests ({items.length})
        </h1>
        {items.length > 0 ? (
          <div className="border-t border-near-black divide-y divide-soft-warm-grey">
            {items.map((item) => (
              <div
                key={`${item.type}-${item.id}`}
                className="py-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
              >
                <div>
                  <span className="font-label text-label-sm uppercase text-olive-ink">
                    {item.meta}
                  </span>
                  <h2 className="font-headline text-headline-sm text-near-black">
                    <a href={item.href} className="hover:text-deep-burgundy">
                      {item.title}
                    </a>
                  </h2>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <a
                    href={item.href}
                    className="px-gutter-md py-2 bg-deep-burgundy text-warm-ivory font-label text-label-sm uppercase"
                  >
                    Open
                  </a>
                  <button
                    type="button"
                    onClick={() => onToggleSave(item.type, item.id, item.title)}
                    className="px-gutter-md py-2 border border-soft-warm-grey font-label text-label-sm uppercase text-olive-ink hover:border-near-black cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-xl text-center">
            <h2 className="font-headline text-headline-md text-near-black mb-2">
              Your saved list is empty
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-lg">
              Bookmark discoveries, trips, collections, or essays as you explore. No account
              required.
            </p>
            <a
              href="/discover"
              className="inline-block px-gutter-lg py-3 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase tracking-widest"
            >
              Explore Discoveries
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

interface SearchPageProps {
  query: string;
  onQueryChange: (q: string) => void;
  compareTripIds: string[];
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
  onToggleCompare: (id: string) => void;
}

const SUGGESTIONS = [
  'Mumbai',
  'Pottery',
  'Jaipur',
  'Bookstore',
  'Stargazing',
  'Festival',
  'Kochi',
  'Goa',
];

export function SearchPage({
  query,
  onQueryChange,
  compareTripIds,
  isSaved,
  onToggleSave,
  onToggleCompare,
}: SearchPageProps) {
  const { events: liveEvents } = useEvents();
  const [inputVal, setInputVal] = useState(query);
  useEffect(() => {
    setInputVal(query);
  }, [query]);
  const q = query.trim();
  const ql = q.toLowerCase();

  const matchedDiscoveries = ql
    ? DISCOVERIES.filter((d) =>
        [d.title, d.shortIntro, d.category, d.city, d.state, d.country, ...d.tags]
          .join(' ')
          .toLowerCase()
          .includes(ql)
      )
    : [];

  const matchedTrips = ql
    ? TRIPS.filter((t) =>
        [t.title, t.destination, t.city, t.state, t.country, t.departureCity, t.organiserName]
          .join(' ')
          .toLowerCase()
          .includes(ql)
      )
    : [];

  const matchedEvents = ql
    ? liveEvents.filter((ev) =>
        [ev.title, ev.category, ev.organizerName, ev.venueName, ev.city, ev.state, ev.country, ...ev.tags]
          .join(' ')
          .toLowerCase()
          .includes(ql)
      )
    : [];

  const matchedJournal = ql
    ? JOURNAL.filter((j) =>
        [j.title, j.excerpt, j.category].join(' ').toLowerCase().includes(ql)
      )
    : [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onQueryChange(inputVal);
  };

  return (
    <section className="bg-light-surface py-section-sm sq-anim-unfold">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
        <span className="font-label text-label-sm uppercase text-deep-burgundy">Global Search</span>
        <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-near-black mt-1 mb-gutter-lg">
          Search SIDEQUEST
        </h1>

        <form onSubmit={handleSubmit} role="search" className="max-w-2xl mb-gutter-md">
          <div className="flex items-center border border-near-black bg-ivory-elevated">
            <input
              type="search"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Search workshops, cities, hobbies, archives, trips..."
              className="w-full bg-transparent border-0 px-gutter-md py-3.5 font-body text-body-md focus:outline-none"
            />
            <button
              type="submit"
              className="px-gutter-lg py-3.5 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase tracking-widest cursor-pointer whitespace-nowrap"
            >
              Search
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-gutter-xs mb-gutter-xl">
          <span className="font-label text-label-sm uppercase text-olive-ink mr-2">
            Suggestions:
          </span>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setInputVal(s);
                onQueryChange(s);
              }}
              className="px-3 py-1 border border-soft-warm-grey bg-ivory-elevated font-label text-label-sm uppercase hover:border-near-black cursor-pointer"
            >
              {s}
            </button>
          ))}
        </div>

        {ql && (
          <div className="space-y-gutter-xl">
            <div>
              <h2 className="font-headline text-headline-md text-near-black mb-gutter-md tabular-nums">
                Discoveries ({matchedDiscoveries.length})
              </h2>
              {matchedDiscoveries.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                  {matchedDiscoveries.map((d) => (
                    <DiscoveryCard
                      key={d.id}
                      discovery={d}
                      saved={isSaved('discovery', d.id)}
                      onToggleSave={onToggleSave}
                    />
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-md text-olive-ink">
                  No discoveries matched &ldquo;{q}&rdquo;.
                </p>
              )}
            </div>

            <div>
              <h2 className="font-headline text-headline-md text-near-black mb-gutter-md tabular-nums">
                Trips ({matchedTrips.length})
              </h2>
              {matchedTrips.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                  {matchedTrips.map((t) => (
                    <TripCard
                      key={t.id}
                      trip={t}
                      saved={isSaved('trip', t.id)}
                      inCompare={compareTripIds.includes(t.id)}
                      onToggleSave={onToggleSave}
                      onToggleCompare={onToggleCompare}
                    />
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-md text-olive-ink">
                  No trips matched &ldquo;{q}&rdquo;.
                </p>
              )}
            </div>

            <div>
              <h2 className="font-headline text-headline-md text-near-black mb-gutter-md tabular-nums">
                Events &amp; Festivals ({matchedEvents.length})
              </h2>
              {matchedEvents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                  {matchedEvents.map((ev) => (
                    <EventCard
                      key={ev.id}
                      event={ev}
                      saved={isSaved('event', ev.id)}
                      onToggleSave={onToggleSave}
                    />
                  ))}
                </div>
              ) : (
                <p className="font-body text-body-md text-olive-ink">
                  No events matched &ldquo;{q}&rdquo;.
                </p>
              )}
            </div>

            {matchedJournal.length > 0 && (
              <div>
                <h2 className="font-headline text-headline-md text-near-black mb-gutter-md tabular-nums">
                  Journal ({matchedJournal.length})
                </h2>
                <div className="space-y-2">
                  {matchedJournal.map((j) => (
                    <a
                      key={j.id}
                      href={`/journal/${j.slug}`}
                      className="block border border-soft-warm-grey bg-ivory-elevated p-gutter-md font-headline text-headline-sm hover:border-deep-burgundy"
                    >
                      {j.title}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function LocationIndexPage() {
  return (
    <section className="bg-light-surface py-section-sm sq-anim-unfold">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
        <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-olive-ink mb-gutter-md">
          <a href="/" className="hover:text-deep-burgundy">
            Home
          </a>{' '}
          / <span className="text-near-black">Locations</span>
        </nav>
        <span className="font-label text-label-sm uppercase text-deep-burgundy">
          Location Directory
        </span>
        <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-near-black mt-1 mb-gutter-xl">
          Explore India &amp; The World
        </h1>
        <div className="space-y-gutter-xl">
          {Object.entries(LOCATIONS).map(([country, cData]) => (
            <div key={country} className="border-t border-near-black pt-gutter-lg">
              <h2 className="font-headline text-headline-lg text-near-black mb-gutter-md">
                <a href={`/locations/${slugify(country)}`} className="hover:text-deep-burgundy">
                  {country}
                </a>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-gutter-lg">
                {Object.entries(cData.states).map(([st, sData]) => (
                  <div key={st}>
                    <h3 className="font-label text-label-sm uppercase text-deep-burgundy mb-2">
                      <a
                        href={`/locations/${slugify(country)}/${slugify(st)}`}
                        className="hover:underline"
                      >
                        {st}
                      </a>
                    </h3>
                    <ul className="space-y-1">
                      {sData.cities.map((ci) => (
                        <li key={ci.name}>
                          <a
                            href={`/locations/${slugify(country)}/${slugify(st)}/${slugify(
                              ci.name
                            )}`}
                            className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                          >
                            {ci.name}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

interface GeoPageCommonProps {
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
}

export function CountryPage({
  cSlug,
  isSaved,
  onToggleSave,
}: GeoPageCommonProps & { cSlug: string }) {
  const { upcomingEvents } = useEvents();
  const entry = Object.entries(LOCATIONS).find(([c]) => slugify(c) === cSlug);
  if (!entry) return <LocationIndexPage />;
  const [country, cData] = entry;
  const countryDiscoveries = DISCOVERIES.filter((d) => d.country === country);
  const countryEvents = upcomingEvents.filter((ev) => ev.country === country);

  return (
    <div className="sq-anim-curtain">
      <section className="bg-dark-surface text-warm-ivory py-section-sm border-b border-charcoal-elevated">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-soft-warm-grey mb-gutter-md">
            <a href="/" className="hover:text-warm-ivory">
              Home
            </a>{' '}
            /{' '}
            <a href="/locations" className="hover:text-warm-ivory">
              Locations
            </a>{' '}
            / <span className="text-warm-ivory">{country}</span>
          </nav>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-xl text-warm-ivory">
            {country}
          </h1>
          <p className="font-body text-body-lg text-dark-on-surface-variant mt-2 tabular-nums">
            {Object.keys(cData.states).length} states &amp; regions · {countryDiscoveries.length}{' '}
            real {countryDiscoveries.length === 1 ? 'discovery' : 'discoveries'}
            {countryEvents.length > 0 ? ` · ${countryEvents.length} upcoming events` : ''}
          </p>
        </div>
      </section>
      <section className="bg-light-surface py-section-sm">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin space-y-section-sm">
          <div className="flex flex-wrap gap-gutter-sm">
            {Object.keys(cData.states).map((st) => (
              <a
                key={st}
                href={`/locations/${cSlug}/${slugify(st)}`}
                className="px-gutter-md py-2 border border-soft-warm-grey bg-ivory-elevated font-label text-label-sm uppercase hover:border-near-black"
              >
                {st}
              </a>
            ))}
          </div>
          {countryDiscoveries.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {countryDiscoveries.map((d) => (
                <DiscoveryCard
                  key={d.id}
                  discovery={d}
                  saved={isSaved('discovery', d.id)}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          )}
          {countryEvents.length > 0 && (
            <div className="pt-section-sm border-t border-soft-warm-grey">
              <h2 className="font-headline text-headline-lg text-near-black mb-gutter-lg">
                Upcoming Events in {country}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                {countryEvents.slice(0, 6).map((ev) => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    saved={isSaved('event', ev.id)}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function StatePage({
  cSlug,
  sSlug,
  isSaved,
  onToggleSave,
}: GeoPageCommonProps & { cSlug: string; sSlug: string }) {
  const { events: liveEvents } = useEvents();
  const cEntry = Object.entries(LOCATIONS).find(([c]) => slugify(c) === cSlug);
  if (!cEntry) return <LocationIndexPage />;
  const [country, cData] = cEntry;
  const sEntry = Object.entries(cData.states).find(([s]) => slugify(s) === sSlug);
  if (!sEntry) return <CountryPage cSlug={cSlug} isSaved={isSaved} onToggleSave={onToggleSave} />;
  const [st, sData] = sEntry;
  const stateDiscoveries = DISCOVERIES.filter((d) => d.country === country && d.state === st);
  const stateEvents = liveEvents.filter(
    (ev) => ev.country === country && ev.state === st
  );

  return (
    <div className="sq-anim-curtain">
      <section className="bg-dark-surface text-warm-ivory py-section-sm border-b border-charcoal-elevated">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-soft-warm-grey mb-gutter-md">
            <a href="/" className="hover:text-warm-ivory">
              Home
            </a>{' '}
            /{' '}
            <a href={`/locations/${cSlug}`} className="hover:text-warm-ivory">
              {country}
            </a>{' '}
            / <span className="text-warm-ivory">{st}</span>
          </nav>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-xl text-warm-ivory">
            {st}
          </h1>
          <p className="font-body text-body-lg text-dark-on-surface-variant mt-2">
            {sData.cities.map((ci) => ci.name).join(' · ')}
          </p>
        </div>
      </section>
      <section className="bg-light-surface py-section-sm">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin space-y-gutter-xl">
          <div className="flex flex-wrap gap-gutter-sm">
            {sData.cities.map((ci) => (
              <a
                key={ci.name}
                href={`/locations/${cSlug}/${sSlug}/${slugify(ci.name)}`}
                className="px-gutter-md py-2 border border-near-black bg-ivory-elevated font-label text-label-sm uppercase hover:bg-near-black hover:text-warm-ivory"
              >
                {ci.name}
              </a>
            ))}
          </div>
          {stateDiscoveries.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {stateDiscoveries.map((d) => (
                <DiscoveryCard
                  key={d.id}
                  discovery={d}
                  saved={isSaved('discovery', d.id)}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          ) : (
            <p className="font-body text-body-md text-olive-ink">
              Select a city above to explore local recommendations.
            </p>
          )}
          {stateEvents.length > 0 && (
            <div className="pt-section-sm border-t border-soft-warm-grey">
              <h2 className="font-headline text-headline-lg text-near-black mb-gutter-lg">
                Events &amp; Festivals in {st}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                {stateEvents.map((ev) => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    saved={isSaved('event', ev.id)}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

interface CityPageProps extends GeoPageCommonProps {
  cSlug: string;
  sSlug: string;
  citySlug: string;
  compareTripIds: string[];
  onToggleCompare: (id: string) => void;
  onSetLocation: (loc: UserLocation) => void;
}

export function CityPage({
  cSlug,
  sSlug,
  citySlug,
  compareTripIds,
  isSaved,
  onToggleSave,
  onToggleCompare,
  onSetLocation,
}: CityPageProps) {
  const { events: liveEvents } = useEvents();
  let found: { country: string; state: string; city: { name: string; intro?: string } } | null =
    null;

  for (const [country, cData] of Object.entries(LOCATIONS)) {
    if (slugify(country) !== cSlug) continue;
    for (const [st, sData] of Object.entries(cData.states)) {
      if (slugify(st) !== sSlug) continue;
      for (const ci of sData.cities) {
        if (slugify(ci.name) === citySlug) {
          found = { country, state: st, city: ci };
          break;
        }
      }
    }
  }

  if (!found) return <LocationIndexPage />;

  const { country, state: st, city } = found;
  const cityDiscoveries = DISCOVERIES.filter((d) => d.city === city.name);
  const stateDiscoveries = DISCOVERIES.filter((d) => d.state === st && d.city !== city.name);
  const cityEvents = liveEvents.filter((ev) => ev.city === city.name);
  const departingTrips = TRIPS.filter(
    (t) => t.departureCity === city.name || t.city === city.name
  );

  return (
    <div className="sq-anim-curtain">
      <section className="bg-dark-surface text-warm-ivory py-section-sm lg:py-section-lg border-b border-charcoal-elevated">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-soft-warm-grey mb-gutter-md">
            <a href="/" className="hover:text-warm-ivory">
              Home
            </a>{' '}
            /{' '}
            <a href={`/locations/${cSlug}`} className="hover:text-warm-ivory">
              {country}
            </a>{' '}
            /{' '}
            <a href={`/locations/${cSlug}/${sSlug}`} className="hover:text-warm-ivory">
              {st}
            </a>{' '}
            / <span className="text-warm-ivory">{city.name}</span>
          </nav>
          <span className="font-label text-label-sm uppercase text-soft-warm-grey">
            {st}, {country}
          </span>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-xl text-warm-ivory mt-1 mb-gutter-md">
            {city.name} — More Than You Expect.
          </h1>
          <p className="font-body text-body-lg text-dark-on-surface-variant max-w-2xl mb-gutter-lg">
            {city.intro ||
              `Curated workshops, overlooked spaces, and weekend departures around ${city.name}.`}
          </p>
          <button
            type="button"
            onClick={() => onSetLocation({ country, state: st, city: city.name, isGlobal: false })}
            className="px-gutter-lg py-2.5 bg-deep-burgundy text-warm-ivory font-label text-label-sm uppercase tracking-widest hover:bg-warm-ivory hover:text-near-black transition-colors duration-state-change cursor-pointer"
          >
            Set {city.name} as My Exploring Location
          </button>
        </div>
      </section>

      <section className="bg-light-surface py-section-sm">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin space-y-section-sm">
          <div>
            <h2 className="font-headline text-headline-lg text-near-black mb-gutter-lg">
              Discoveries in {city.name}
            </h2>
            {cityDiscoveries.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                {cityDiscoveries.map((d) => (
                  <DiscoveryCard
                    key={d.id}
                    discovery={d}
                    saved={isSaved('discovery', d.id)}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            ) : (
              <p className="font-body text-body-md text-light-on-surface-variant">
                We are actively verifying local workshops and hidden spaces in {city.name}. Explore
                regional discoveries in {st} or online rabbit holes below.
              </p>
            )}
          </div>

          {stateDiscoveries.length > 0 && (
            <div className="pt-section-sm border-t border-soft-warm-grey">
              <h2 className="font-headline text-headline-lg text-near-black mb-gutter-lg">
                Elsewhere in {st}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                {stateDiscoveries.map((d) => (
                  <DiscoveryCard
                    key={d.id}
                    discovery={d}
                    saved={isSaved('discovery', d.id)}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            </div>
          )}

          {cityEvents.length > 0 && (
            <div className="pt-section-sm border-t border-soft-warm-grey">
              <h2 className="font-headline text-headline-lg text-near-black mb-gutter-lg">
                Events &amp; Festivals in {city.name}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                {cityEvents.map((ev) => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    saved={isSaved('event', ev.id)}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            </div>
          )}

          {departingTrips.length > 0 && (
            <div className="pt-section-sm border-t border-soft-warm-grey">
              <h2 className="font-headline text-headline-lg text-near-black mb-gutter-lg">
                Trips Connected to {city.name}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                {departingTrips.map((t) => (
                  <TripCard
                    key={t.id}
                    trip={t}
                    saved={isSaved('trip', t.id)}
                    inCompare={compareTripIds.includes(t.id)}
                    onToggleSave={onToggleSave}
                    onToggleCompare={onToggleCompare}
                  />
                ))}
              </div>
            </div>
          )}

          {cityDiscoveries.length === 0 && (
            <div className="pt-section-sm border-t border-soft-warm-grey">
              <h2 className="font-headline text-headline-lg text-near-black mb-gutter-lg">
                Try Anywhere From {city.name} (Online &amp; DIY)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                {DISCOVERIES.filter((d) => d.isOnline).slice(0, 3).map((d) => (
                  <DiscoveryCard
                    key={d.id}
                    discovery={d}
                    saved={isSaved('discovery', d.id)}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            </div>
          )}

          {(() => {
            const nearbyCities = (LOCATIONS[country]?.states[st]?.cities || []).filter(
              (ci) => ci.name !== city.name
            );
            if (nearbyCities.length === 0) return null;
            return (
              <div className="pt-gutter-xl border-t border-near-black">
                <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-sm">
                  Other Cities in {st}
                </h2>
                <div className="flex flex-wrap gap-gutter-sm">
                  {nearbyCities.map((ci) => (
                    <a
                      key={ci.name}
                      href={`/locations/${cSlug}/${sSlug}/${slugify(ci.name)}`}
                      className="px-gutter-md py-2 border border-soft-warm-grey bg-ivory-elevated font-label text-label-sm uppercase hover:border-near-black"
                    >
                      {ci.name}
                    </a>
                  ))}
                  <a
                    href={`/locations/${cSlug}/${sSlug}`}
                    className="px-gutter-md py-2 font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4"
                  >
                    All of {st} →
                  </a>
                </div>
              </div>
            );
          })()}
        </div>
      </section>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <section className="bg-light-surface py-section-lg text-center sq-anim-unfold">
      <div className="max-w-xl mx-auto px-gutter-md">
        <h1 className="font-headline text-headline-lg text-near-black mb-gutter-md">
          Page not found
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-lg">
          That path isn&apos;t in our archive yet.
        </p>
        <a
          href="/"
          className="inline-block px-gutter-lg py-3 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase"
        >
          Return Home
        </a>
      </div>
    </section>
  );
}
