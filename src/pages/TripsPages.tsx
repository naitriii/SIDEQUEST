import { ArchivalImage } from '../components/ArchivalImage';
import { TripCard } from '../components/Cards';
import { TRIPS } from '../data/content';
import type { SavedItemType } from '../types';

interface TripsPageProps {
  tripTab: string;
  tripDeparture: string;
  compareTripIds: string[];
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
  onSetTab: (tab: string) => void;
  onSetDeparture: (dep: string) => void;
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
  onResetTrips: () => void;
}

const TRIP_TABS = [
  { id: 'all', label: 'All Trips' },
  { id: 'Weekend Getaways', label: 'Weekend Getaways' },
  { id: 'Group Trips', label: 'Group Trips' },
  { id: 'Organised Tours', label: 'Organised Tours' },
  { id: 'Nature Escapes', label: 'Nature Escapes' },
  { id: 'Cultural Trips', label: 'Cultural Trips' },
  { id: 'Solo-Friendly Trips', label: 'Solo-Friendly' },
];

const DEPARTURES = ['all', 'Mumbai', 'Bengaluru', 'New Delhi', 'Guwahati'];

export function TripsPage({
  tripTab,
  tripDeparture,
  compareTripIds,
  isSaved,
  onToggleSave,
  onSetTab,
  onSetDeparture,
  onToggleCompare,
  onClearCompare,
  onResetTrips,
}: TripsPageProps) {
  const filteredTrips = TRIPS.filter((t) => {
    if (tripTab !== 'all' && t.tripCategory !== tripTab && !t.tags.includes(tripTab)) return false;
    if (tripDeparture !== 'all' && t.departureCity !== tripDeparture) return false;
    return true;
  });

  const compared = TRIPS.filter((t) => compareTripIds.includes(t.id));

  return (
    <div className="sq-anim-stamp">
      <section className="bg-light-surface py-section-sm border-b border-soft-warm-grey">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          <span className="font-label text-label-sm uppercase text-deep-burgundy">
            SIDEQUEST Trips
          </span>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-near-black mt-1 mb-gutter-sm">
            Journeys Worth Taking
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant max-w-2xl">
            SIDEQUEST is a discovery and comparison platform. We distinguish clearly between verified
            third-party organisers and independently suggested weekend blueprints.
          </p>
        </div>
      </section>

      <section className="bg-light-surface py-section-sm">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
            <div className="flex flex-wrap gap-gutter-xs">
              {TRIP_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSetTab(t.id)}
                  className={`px-gutter-md py-2 border font-label text-label-sm uppercase whitespace-nowrap cursor-pointer ${
                    tripTab === t.id
                      ? 'border-deep-burgundy bg-deep-burgundy text-warm-ivory'
                      : 'border-soft-warm-grey bg-ivory-elevated text-near-black hover:border-near-black'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-gutter-sm">
              <label htmlFor="trip-dep-select" className="font-label text-label-sm uppercase text-olive-ink">
                Departure:
              </label>
              <select
                id="trip-dep-select"
                value={tripDeparture}
                onChange={(e) => onSetDeparture(e.target.value)}
                className="border border-soft-warm-grey bg-ivory-elevated font-body text-body-sm px-3 py-1.5 focus:border-near-black focus:outline-none"
              >
                {DEPARTURES.map((d) => (
                  <option key={d} value={d}>
                    {d === 'all' ? 'All Departures' : d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {compared.length > 0 && (
            <div className="mb-gutter-xl border border-near-black bg-ivory-elevated p-gutter-lg overflow-x-auto">
              <div className="flex items-center justify-between mb-gutter-md">
                <h2 className="font-headline text-headline-sm text-near-black">
                  Trip Comparison ({compared.length})
                </h2>
                <button
                  type="button"
                  onClick={onClearCompare}
                  className="font-label text-label-sm uppercase text-deep-burgundy underline cursor-pointer"
                >
                  Clear comparison
                </button>
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-soft-warm-grey font-label text-label-sm uppercase text-olive-ink">
                    <th className="py-2 pr-4">Trip</th>
                    <th className="py-2 pr-4">Departure</th>
                    <th className="py-2 pr-4">Duration</th>
                    <th className="py-2 pr-4">Difficulty</th>
                    <th className="py-2 pr-4">Organiser</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-soft-warm-grey font-body text-body-sm">
                  {compared.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 pr-4 font-bold text-near-black">
                        <a href={`#/trips/${c.slug}`} className="hover:text-deep-burgundy">
                          {c.title}
                        </a>
                      </td>
                      <td className="py-2.5 pr-4">{c.departureCity}</td>
                      <td className="py-2.5 pr-4 tabular-nums">
                        {c.days}D / {c.nights}N
                      </td>
                      <td className="py-2.5 pr-4">{c.difficulty}</td>
                      <td className="py-2.5 pr-4">{c.organiserName}</td>
                      <td className="py-2.5">{c.verificationStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {filteredTrips.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              {filteredTrips.map((t) => (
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
            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-xl text-center">
              <p className="font-body text-body-md text-light-on-surface-variant mb-4">
                No trips match this departure and category combination.
              </p>
              <button
                type="button"
                onClick={onResetTrips}
                className="px-gutter-lg py-2 bg-deep-burgundy text-warm-ivory font-label text-label-sm uppercase cursor-pointer"
              >
                Show All Trips
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

interface TripDetailPageProps {
  slug: string;
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
}

export function TripDetailPage({ slug, isSaved, onToggleSave }: TripDetailPageProps) {
  const t = TRIPS.find((x) => x.slug === slug);
  if (!t) {
    return (
      <section className="bg-light-surface py-section-lg text-center">
        <h1 className="font-headline text-headline-lg text-near-black mb-4">Trip not found</h1>
        <a
          href="#/trips"
          className="inline-block px-gutter-lg py-3 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase"
        >
          Back to Trips
        </a>
      </section>
    );
  }

  const saved = isSaved('trip', t.id);

  return (
    <article className="bg-light-surface py-gutter-lg sq-anim-stamp">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
        <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-olive-ink mb-gutter-lg">
          <a href="#/" className="hover:text-deep-burgundy">
            Home
          </a>{' '}
          /{' '}
          <a href="#/trips" className="hover:text-deep-burgundy">
            Trips
          </a>{' '}
          / <span className="text-near-black">{t.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pb-section-sm border-b border-soft-warm-grey">
          <div className="lg:col-span-7">
            <div className="aspect-[16/10] border border-soft-warm-grey overflow-hidden bg-light-surface-container">
              <ArchivalImage
                src={t.image}
                alt={t.imageAlt}
                className="w-full h-full object-cover"
                loading="eager"
              />
            </div>
          </div>
          <div className="lg:col-span-5 flex flex-col justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm uppercase text-deep-burgundy">
                {t.tripCategory} · {t.days} Days / {t.nights} Nights
              </span>
              <h1 className="font-headline text-headline-lg text-near-black mt-1 mb-gutter-sm">
                {t.title}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-md">
                {t.editorialNote}
              </p>
              <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-md space-y-2 font-body text-body-sm">
                <div>
                  <strong className="text-near-black">Organiser:</strong> {t.organiserName}
                </div>
                <div>
                  <strong className="text-near-black">Departure City:</strong> {t.departureCity}
                </div>
                <div>
                  <strong className="text-near-black">Schedule:</strong> {t.departureDate}
                </div>
                <div>
                  <strong className="text-near-black">Pricing:</strong> {t.pricePerPerson}
                </div>
                <div>
                  <strong className="text-near-black">Verification:</strong> {t.verificationStatus}{' '}
                  (Checked {t.lastVerified})
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-gutter-sm">
              {t.bookingUrl ? (
                <a
                  href={t.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-gutter-lg py-3 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase tracking-widest hover:bg-near-black whitespace-nowrap"
                >
                  Official Organiser Site ↗
                </a>
              ) : (
                <span className="px-gutter-md py-3 border border-soft-warm-grey bg-light-surface-container font-label text-label-sm uppercase text-olive-ink">
                  Independent Blueprint (No Third-Party Booking)
                </span>
              )}
              <button
                type="button"
                onClick={() => onToggleSave('trip', t.id, t.title)}
                className="px-gutter-md py-3 border border-near-black font-label text-label-lg uppercase cursor-pointer"
              >
                {saved ? 'Saved' : 'Save Trip'}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl py-section-sm">
          <div className="lg:col-span-7">
            <h2 className="font-headline text-headline-md text-near-black mb-gutter-lg">
              Itinerary Timeline
            </h2>
            <div className="border-l-2 border-deep-burgundy pl-gutter-lg space-y-gutter-lg">
              {t.itinerary.map((step) => (
                <div key={step.day}>
                  <span className="font-label text-label-sm uppercase text-deep-burgundy">
                    {step.day}
                  </span>
                  <h3 className="font-headline text-headline-sm text-near-black mt-0.5 mb-1">
                    {step.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5 space-y-gutter-lg">
            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg">
              <h3 className="font-label text-label-sm uppercase text-near-black mb-2">Included</h3>
              <ul className="list-disc pl-5 font-body text-body-sm text-light-on-surface-variant space-y-1 mb-gutter-md">
                {t.included.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
              <h3 className="font-label text-label-sm uppercase text-near-black mb-2">Excluded</h3>
              <ul className="list-disc pl-5 font-body text-body-sm text-light-on-surface-variant space-y-1">
                {t.excluded.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg space-y-2 font-body text-body-sm">
              <h3 className="font-label text-label-sm uppercase text-deep-burgundy mb-2">
                Participation &amp; Practicals
              </h3>
              <p>
                <strong>Group Size:</strong> {t.groupSize}
              </p>
              <p>
                <strong>Difficulty:</strong> {t.difficulty}
              </p>
              <p>
                <strong>Fitness:</strong> {t.fitnessReq}
              </p>
              <p>
                <strong>Restrictions:</strong> {t.restrictions}
              </p>
              <p>
                <strong>Source:</strong> {t.source}
              </p>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
