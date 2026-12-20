import { ArchivalImage } from '../components/ArchivalImage';
import { DiscoveryCard, TripCard } from '../components/Cards';
import { CuriosityCompass } from '../components/CuriosityCompass';
import { SidequestGenerator } from '../components/SidequestGenerator';
import { useEvents } from '../context/EventsContext';
import { CATEGORIES, COLLECTIONS, DISCOVERIES, JOURNAL, TRIPS } from '../data/content';
import { EventCard } from './EventsPages';
import type { CompassMood, GeneratorState, SavedItemType, UserLocation } from '../types';
import { slugify } from '../utils/geo';

interface HomePageProps {
  location: UserLocation;
  generator: GeneratorState;
  compass: {
    mood: CompassMood;
    angle: number;
    pickId: string;
    microIndex: number;
  };
  compareTripIds: string[];
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
  onToggleCompare: (id: string) => void;
  onOpenLocation: () => void;
  onUpdateGenerator: <K extends keyof Omit<GeneratorState, 'results'>>(
    key: K,
    value: GeneratorState[K]
  ) => void;
  onRunGenerator: (shuffle: boolean) => void;
  onSpinCompass: (moodOverride?: CompassMood) => void;
  onNextMicroQuest: () => void;
}

export function HomePage({
  location,
  generator,
  compass,
  compareTripIds,
  isSaved,
  onToggleSave,
  onToggleCompare,
  onOpenLocation,
  onUpdateGenerator,
  onRunGenerator,
  onSpinCompass,
  onNextMicroQuest,
}: HomePageProps) {
  const citySlug = `${slugify(location.country)}/${slugify(location.state)}/${slugify(
    location.city
  )}`;

  const exactLocalItems = location.isGlobal
    ? []
    : DISCOVERIES.filter((d) => d.city === location.city);

  let localItems = location.isGlobal
    ? DISCOVERIES.slice(0, 4)
    : exactLocalItems.slice(0, 4);

  let isFallbackLocal = false;
  if (!location.isGlobal && localItems.length < 4) {
    isFallbackLocal = true;
    const extra = DISCOVERIES.filter(
      (d) =>
        !localItems.includes(d) &&
        (d.state === location.state || d.country === location.country || d.isOnline)
    );
    localItems = localItems.concat(extra).slice(0, 4);
  }

  const { upcomingEvents: allUpcomingEvents } = useEvents();
  const cityUpcomingEvents = location.isGlobal
    ? []
    : allUpcomingEvents.filter((e) => e.city === location.city);
  const homeEvents = (
    cityUpcomingEvents.length > 0
      ? [
          ...cityUpcomingEvents,
          ...allUpcomingEvents.filter((e) => e.city !== location.city),
        ]
      : allUpcomingEvents
  ).slice(0, 3);

  const homeTrips = TRIPS.slice(0, 3);

  return (
    <div className="sq-anim-unfold">
      {/* A. ABOVE-THE-FOLD WORKBENCH HERO (GENERATOR FIRST) */}
      <section className="bg-light-surface border-b border-near-black py-gutter-xl">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-5 flex flex-col justify-between gap-gutter-lg">
            <div>
              <span className="font-label text-label-sm uppercase text-deep-burgundy">
                Curiosity Workbench · Issue 01
              </span>
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-near-black mt-2 mb-gutter-md text-balance">
                For the curious, not the conventional.
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Dial in your mood, time, and budget to surface unusual workshops, hidden
                architecture, niche hobbies, and digital rabbit holes—or browse the directory below.
              </p>
            </div>
            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm uppercase text-olive-ink">
                  Active Location
                </span>
                <button
                  type="button"
                  onClick={onOpenLocation}
                  className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 cursor-pointer"
                >
                  Change
                </button>
              </div>
              <p className="font-headline text-headline-sm text-near-black">
                {location.isGlobal
                  ? 'Global (All Locations)'
                  : `${location.city}, ${location.state}, ${location.country}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-gutter-sm">
              <a
                href="/discover"
                className="px-gutter-lg py-2.5 border border-near-black font-label text-label-sm uppercase tracking-widest text-near-black hover:bg-near-black hover:text-warm-ivory transition-colors duration-state-change whitespace-nowrap"
              >
                Full Archive ({DISCOVERIES.length})
              </a>
              {!location.isGlobal && (
                <a
                  href={`/locations/${citySlug}`}
                  className="px-gutter-lg py-2.5 border border-soft-warm-grey bg-ivory-elevated font-label text-label-sm uppercase tracking-widest text-olive-ink hover:border-near-black whitespace-nowrap"
                >
                  {location.city} Guide →
                </a>
              )}
            </div>
          </div>

          <SidequestGenerator
            generator={generator}
            location={location}
            onUpdateField={onUpdateGenerator}
            onGenerate={onRunGenerator}
          />
        </div>
      </section>

      {/* B. 4-COLUMN LIVE DISCOVERY RAIL */}
      <section className="bg-light-surface-container/50 py-section-sm border-b border-soft-warm-grey">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-lg">
            <div>
              <span className="font-label text-label-sm uppercase text-deep-burgundy">
                {location.isGlobal
                  ? 'Global Highlights'
                  : exactLocalItems.length >= 4
                    ? `In ${location.city}`
                    : exactLocalItems.length > 0
                      ? `${location.city}, ${location.state} & Nearby`
                      : `Across ${location.country} & Online`}
              </span>
              <h2 className="font-headline text-headline-lg text-near-black mt-1">
                {isFallbackLocal && exactLocalItems.length === 0
                  ? 'Featured Real Discoveries'
                  : 'Four Ready-to-Try Quests'}
              </h2>
            </div>
            <a
              href="/discover"
              className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 whitespace-nowrap"
            >
              Open Filter Workbench →
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
            {localItems.map((d) => (
              <DiscoveryCard
                key={d.id}
                discovery={d}
                saved={isSaved('discovery', d.id)}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
        </div>
      </section>

      {/* C. FIVE WORLDS — TYPOGRAPHIC DIRECTORY MATRIX */}
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-soft-warm-grey">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-lg">
            <div>
              <span className="font-label text-label-sm uppercase text-olive-ink">
                Architecture of Curiosity
              </span>
              <h2 className="font-headline text-headline-lg text-near-black mt-1">
                Five Discovery Worlds
              </h2>
            </div>
            <a
              href="/locations"
              className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 whitespace-nowrap"
            >
              Browse by Location →
            </a>
          </div>
          <div className="border-t border-near-black divide-y divide-soft-warm-grey">
            {CATEGORIES.map((c) => (
              <a
                key={c.id}
                href={c.route}
                className="group py-gutter-lg grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-center hover:bg-ivory-elevated px-2 transition-colors duration-state-change"
              >
                <span className="md:col-span-1 font-label text-label-sm text-deep-burgundy tabular-nums">
                  {c.num}
                </span>
                <div className="md:col-span-2 aspect-[16/10] overflow-hidden bg-light-surface-container border border-soft-warm-grey">
                  <ArchivalImage
                    src={c.image}
                    alt={c.imageAlt}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-image-hover"
                  />
                </div>
                <span className="md:col-span-4 font-headline text-headline-md text-near-black group-hover:text-deep-burgundy">
                  {c.name}
                </span>
                <span className="md:col-span-4 font-body text-body-md text-light-on-surface-variant">
                  {c.tagline}
                </span>
                <span className="md:col-span-1 text-left md:text-right font-label text-label-sm uppercase text-near-black whitespace-nowrap">
                  Enter →
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* D. CURIOSITY COMPASS & 2-MINUTE MICRO-QUEST */}
      <CuriosityCompass
        mood={compass.mood}
        angle={compass.angle}
        pickId={compass.pickId}
        microIndex={compass.microIndex}
        onSpin={onSpinCompass}
        onNextMicroQuest={onNextMicroQuest}
      />

      {/* D2. UPCOMING REAL EVENTS & FESTIVALS */}
      {homeEvents.length > 0 && (
        <section className="bg-light-surface-container/40 py-section-sm border-b border-soft-warm-grey">
          <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
            <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-lg">
              <div>
                <span className="font-label text-label-sm uppercase text-deep-burgundy">
                  {cityUpcomingEvents.length > 0
                    ? `Upcoming in ${location.city} & Across India`
                    : 'Upcoming Across India'}
                </span>
                <h2 className="font-headline text-headline-lg text-near-black mt-1">
                  Real Festivals &amp; Events
                </h2>
              </div>
              <a
                href="/events"
                className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 whitespace-nowrap"
              >
                All Events ({allUpcomingEvents.length} Upcoming) →
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {homeEvents.map((ev) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  saved={isSaved('event', ev.id)}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* E. TRIPS + COLLECTIONS & JOURNAL MATRIX */}
      <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-soft-warm-grey">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-lg">
            <div>
              <span className="font-label text-label-sm uppercase text-deep-burgundy">
                Departures &amp; Getaways
              </span>
              <h2 className="font-headline text-headline-lg text-near-black mt-1">
                Trips Worth Exploring
              </h2>
            </div>
            <a
              href="/trips"
              className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 whitespace-nowrap"
            >
              Compare All Trips →
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch mb-section-sm">
            {homeTrips.map((t) => (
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

          <div className="pt-gutter-xl border-t border-near-black grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <div className="lg:col-span-6">
              <div className="flex items-end justify-between mb-gutter-md">
                <h3 className="font-headline text-headline-md text-near-black">
                  Curated Collections
                </h3>
                <a
                  href="/collections"
                  className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4"
                >
                  All {COLLECTIONS.length} →
                </a>
              </div>
              <div className="divide-y divide-soft-warm-grey border-t border-soft-warm-grey">
                {COLLECTIONS.slice(0, 6).map((c, idx) => (
                  <a
                    key={c.id}
                    href={`/collections/${slugify(c.title)}`}
                    className="py-3 flex items-center justify-between gap-gutter-md hover:text-deep-burgundy"
                  >
                    <span className="font-body text-body-md text-near-black">
                      <span className="font-label text-label-sm text-olive-ink mr-2 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {c.title}
                    </span>
                    <span className="font-label text-label-sm uppercase text-olive-ink whitespace-nowrap">
                      {c.discoveryIds.length} Entries
                    </span>
                  </a>
                ))}
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="flex items-end justify-between mb-gutter-md">
                <h3 className="font-headline text-headline-md text-near-black">
                  Editorial Journal
                </h3>
                <a
                  href="/journal"
                  className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4"
                >
                  Read All →
                </a>
              </div>
              <div className="divide-y divide-soft-warm-grey border-t border-soft-warm-grey">
                {JOURNAL.map((j) => (
                  <a key={j.id} href={`/journal/${j.slug}`} className="py-3 block group">
                    <span className="font-label text-label-sm uppercase text-deep-burgundy">
                      {j.category} · {j.readTime}
                    </span>
                    <h4 className="font-headline text-headline-sm text-near-black group-hover:text-deep-burgundy mt-0.5">
                      {j.title}
                    </h4>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* F. CLOSING */}
      <section className="bg-dark-surface text-warm-ivory py-section-sm">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm uppercase text-soft-warm-grey">SIDEQUEST</span>
            <h2 className="font-headline text-headline-lg text-warm-ivory mt-1">
              Life is more interesting off the usual path.
            </h2>
          </div>
          <a
            href="/discover"
            className="px-gutter-xl py-3 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase tracking-widest hover:bg-warm-ivory hover:text-near-black transition-colors duration-state-change whitespace-nowrap"
          >
            Start Exploring
          </a>
        </div>
      </section>
    </div>
  );
}
