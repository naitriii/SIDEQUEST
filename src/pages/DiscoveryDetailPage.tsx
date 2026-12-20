import { ArchivalImage } from '../components/ArchivalImage';
import { DiscoveryCard } from '../components/Cards';
import { useEvents } from '../context/EventsContext';
import { CATEGORIES, COLLECTIONS, DISCOVERIES, JOURNAL, TRIPS } from '../data/content';
import { LOCATIONS } from '../data/locations';
import type { SavedItemType } from '../types';
import {
  getCityPath,
  getCollectionPath,
  getCountryPath,
  getJournalPath,
  getStatePath,
  getTripPath,
} from '../utils/seo';
import { EventCard } from './EventsPages';

interface DiscoveryDetailPageProps {
  slug: string;
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
  notes: Record<string, string>;
  checklist: Record<string, boolean[]>;
  onUpdateNote: (id: string, value: string) => void;
  onToggleCheck: (id: string, idx: number, checked: boolean) => void;
  onCopyLink: () => void;
}

export function DiscoveryDetailPage({
  slug,
  isSaved,
  onToggleSave,
  notes,
  checklist,
  onUpdateNote,
  onToggleCheck,
  onCopyLink,
}: DiscoveryDetailPageProps) {
  const { events: liveEvents, upcomingEvents } = useEvents();
  const d = DISCOVERIES.find((item) => item.slug === slug);
  if (!d) {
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

  const cat = CATEGORIES.find((c) => c.id === d.category);
  const saved = isSaved('discovery', d.id);
  const related = d.relatedIds
    .map((id) => DISCOVERIES.find((x) => x.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const userNotes = notes[d.id] || '';
  const checks = checklist[d.id] || [false, false, false];
  const prepSteps = [
    `Check timing: ${d.bestTime}`,
    `Prepare: ${d.materials}`,
    `Confirm: ${d.verificationStatus}`,
  ];

  return (
    <article className="bg-light-surface sq-anim-dossier">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-gutter-lg">
        <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-olive-ink mb-gutter-lg">
          <a href="/" className="hover:text-deep-burgundy">
            Home
          </a>{' '}
          /{' '}
          <a href={cat ? cat.route : '/discover'} className="hover:text-deep-burgundy">
            {cat ? cat.name : 'Discover'}
          </a>{' '}
          / <span className="text-near-black">{d.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pb-section-sm border-b border-soft-warm-grey">
          <div className="lg:col-span-7">
            <div className="aspect-[16/10] w-full overflow-hidden border border-soft-warm-grey bg-light-surface-container">
              <ArchivalImage
                src={d.image}
                alt={d.imageAlt}
                className="w-full h-full object-cover"
                loading="eager"
                plateKicker={cat ? `${cat.num} · ${cat.name}` : d.category}
                plateTitle={d.title}
                plateLocation={d.isOnline ? 'Online · Global' : `${d.city}, ${d.state}`}
                plateStatus={d.verificationStatus}
              />
            </div>
          </div>
          <div className="lg:col-span-5 flex flex-col justify-between gap-gutter-lg">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-gutter-sm">
                <span className="font-label text-label-sm uppercase text-deep-burgundy">
                  {cat ? `${cat.num} · ${cat.name}` : d.category}
                  {d.subcategory ? ` · ${d.subcategory}` : ''}
                </span>
                <span className="font-label text-label-sm uppercase text-olive-ink border border-soft-warm-grey px-2 py-0.5">
                  {d.verificationStatus}
                </span>
              </div>
              <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-near-black mb-gutter-md">
                {d.title}
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-variant mb-gutter-lg text-pretty">
                {d.shortIntro}
              </p>
              <div className="grid grid-cols-2 gap-gutter-md border-y border-soft-warm-grey py-gutter-md">
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Location
                  </span>
                  <span className="font-body text-body-sm text-near-black font-bold">
                    {d.isOnline ? 'Online · Global' : `${d.city}, ${d.state}`}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Time Required
                  </span>
                  <span className="font-body text-body-sm text-near-black font-bold">
                    {d.timeRequired}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Estimated Budget
                  </span>
                  <span className="font-body text-body-sm text-near-black font-bold">
                    {d.budgetRange}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Difficulty
                  </span>
                  <span className="font-body text-body-sm text-near-black font-bold">
                    {d.difficulty}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onToggleSave('discovery', d.id, d.title)}
                className="px-gutter-lg py-3 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase tracking-widest hover:bg-near-black transition-colors duration-state-change cursor-pointer"
              >
                {saved ? 'Saved to List' : 'Save Discovery'}
              </button>
              <button
                type="button"
                onClick={onCopyLink}
                className="px-gutter-md py-3 border border-near-black text-near-black font-label text-label-lg uppercase tracking-widest hover:bg-near-black hover:text-warm-ivory transition-colors duration-state-change cursor-pointer"
              >
                Copy Link
              </button>
            </div>
          </div>
        </div>

        {/* Editorial Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl py-section-sm">
          <div className="lg:col-span-8 flex flex-col gap-gutter-xl max-w-prose">
            <div>
              <h2 className="font-headline text-headline-md text-near-black mb-2">What it is</h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {d.description}
              </p>
            </div>
            <div>
              <h2 className="font-headline text-headline-md text-near-black mb-2">
                Why it is interesting
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {d.whyInteresting}
              </p>
            </div>
            <div>
              <h2 className="font-headline text-headline-md text-near-black mb-2">
                What to expect
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {d.whatToExpect}
              </p>
            </div>
            <div>
              <h2 className="font-headline text-headline-md text-near-black mb-2">
                How to experience it
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {d.howToExperience}
              </p>
            </div>

            {d.availableActivities && d.availableActivities.length > 0 && (
              <div>
                <h2 className="font-headline text-headline-md text-near-black mb-2">
                  Activities &amp; Highlights
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 font-body text-body-md text-light-on-surface-variant">
                  {d.availableActivities.map((act) => (
                    <li key={act}>{act}</li>
                  ))}
                </ul>
              </div>
            )}

            {d.organizerNote && (
              <div className="border-l-2 border-deep-burgundy bg-ivory-elevated px-gutter-md py-gutter-sm">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  <strong className="text-near-black">Note:</strong> {d.organizerNote}
                </p>
              </div>
            )}

            {d.faq && d.faq.length > 0 && (
              <div className="pt-gutter-lg border-t border-soft-warm-grey">
                <h2 className="font-headline text-headline-md text-near-black mb-gutter-md">
                  Frequently Asked Questions
                </h2>
                <div className="space-y-gutter-md">
                  {d.faq.map((f) => (
                    <div
                      key={f.q}
                      className="border border-soft-warm-grey bg-ivory-elevated p-gutter-md"
                    >
                      <h3 className="font-title text-title-md text-near-black mb-1">{f.q}</h3>
                      <p className="font-body text-body-md text-light-on-surface-variant">{f.a}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 flex flex-col gap-gutter-md lg:sticky lg:top-28 lg:self-start">
            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg flex flex-col gap-gutter-md">
              <h3 className="font-label text-label-sm uppercase text-deep-burgundy">
                Practical Information
              </h3>
              {d.address && (
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Address
                  </span>
                  <p className="font-body text-body-sm text-near-black">{d.address}</p>
                </div>
              )}
              {d.openingHours && (
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Opening Hours
                  </span>
                  <p className="font-body text-body-sm text-near-black">{d.openingHours}</p>
                </div>
              )}
              <div>
                <span className="block font-label text-label-sm uppercase text-olive-ink">
                  Best Time
                </span>
                <p className="font-body text-body-sm text-near-black">{d.bestTime}</p>
              </div>
              <div>
                <span className="block font-label text-label-sm uppercase text-olive-ink">
                  Materials / Preparation
                </span>
                <p className="font-body text-body-sm text-near-black">{d.materials}</p>
              </div>
              <div>
                <span className="block font-label text-label-sm uppercase text-olive-ink">
                  Participation &amp; Age
                </span>
                <p className="font-body text-body-sm text-near-black">{d.ageRestrictions}</p>
              </div>
              <div>
                <span className="block font-label text-label-sm uppercase text-olive-ink">
                  Accessibility
                </span>
                <p className="font-body text-body-sm text-near-black">{d.accessibility}</p>
              </div>
              <div>
                <span className="block font-label text-label-sm uppercase text-olive-ink">
                  Organiser / Provider
                </span>
                {d.officialWebsite ? (
                  <a
                    href={d.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-body text-body-sm text-deep-burgundy underline underline-offset-2"
                  >
                    {d.provider} ↗
                  </a>
                ) : d.provider.startsWith('https://') ? (
                  <a
                    href={d.provider}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-body text-body-sm text-deep-burgundy underline underline-offset-2 break-all"
                  >
                    {d.provider} ↗
                  </a>
                ) : (
                  <p className="font-body text-body-sm text-near-black">{d.provider}</p>
                )}
              </div>
              {d.contactInfo && (
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Contact
                  </span>
                  <p className="font-body text-body-sm text-near-black">{d.contactInfo}</p>
                </div>
              )}
              {d.socialUrl && (
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink">
                    Official Social
                  </span>
                  <a
                    href={d.socialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-body text-body-sm text-deep-burgundy underline underline-offset-2 break-all"
                  >
                    {d.socialUrl} ↗
                  </a>
                </div>
              )}
              {d.sourceUrls && d.sourceUrls.length > 0 && (
                <div>
                  <span className="block font-label text-label-sm uppercase text-olive-ink mb-1">
                    Verification Sources
                  </span>
                  <ul className="space-y-1">
                    {d.sourceUrls.map((url) => (
                      <li key={url}>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-body text-body-sm text-deep-burgundy underline underline-offset-2 break-all"
                        >
                          {url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')} ↗
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="pt-gutter-sm border-t border-soft-warm-grey">
                <span className="block font-label text-label-sm uppercase text-olive-ink">
                  Verification
                </span>
                <p className="font-body text-body-sm text-near-black">
                  {d.verificationStatus} · Checked {d.lastChecked}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  Independent editorial listing. Confirm hours, fees, and slots directly with the
                  venue or organiser before visiting.
                </p>
              </div>
            </div>

            {/* Personal Quest Checklist & Field Notes */}
            <div className="border border-near-black bg-ivory-elevated p-gutter-lg flex flex-col gap-gutter-md">
              <div>
                <span className="font-label text-label-sm uppercase text-deep-burgundy">
                  Personal Log
                </span>
                <h3 className="font-headline text-headline-sm text-near-black mt-0.5">
                  Prep Checklist &amp; Field Notes
                </h3>
              </div>
              <div className="space-y-2">
                {prepSteps.map((step, idx) => (
                  <label
                    key={step}
                    className="flex items-start gap-2.5 cursor-pointer font-body text-body-sm text-near-black"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checks[idx])}
                      onChange={(e) => onToggleCheck(d.id, idx, e.target.checked)}
                      className="mt-1 accent-deep-burgundy"
                    />
                    <span className={checks[idx] ? 'line-through text-olive-ink' : ''}>
                      {step}
                    </span>
                  </label>
                ))}
              </div>
              <div className="pt-gutter-sm border-t border-soft-warm-grey">
                <label
                  htmlFor="discovery-field-notes"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Your Private Notes
                </label>
                <textarea
                  id="discovery-field-notes"
                  rows={3}
                  value={userNotes}
                  onChange={(e) => onUpdateNote(d.id, e.target.value)}
                  placeholder="Jot down who to invite, timing, or what you noticed..."
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm p-2.5 focus:border-near-black focus:outline-none"
                />
                <span className="block font-label text-label-sm text-olive-ink mt-1">
                  Saved locally in this browser
                </span>
              </div>
            </div>
          </aside>
        </div>

        {/* Linked Venue Events & City Events */}
        {(() => {
          const venueEvents = liveEvents.filter((ev) => ev.venueDiscoveryId === d.id);
          const cityEvents = !d.isOnline
            ? upcomingEvents.filter(
                (ev) =>
                  ev.city === d.city &&
                  !venueEvents.some((ve) => ve.id === ev.id)
              )
            : [];
          const shownEvents = [...venueEvents, ...cityEvents].slice(0, 3);
          if (shownEvents.length === 0) return null;
          return (
            <div className="pt-section-sm border-t border-soft-warm-grey">
              <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm uppercase text-deep-burgundy">
                    {venueEvents.length > 0 ? 'Events Connected to This Venue' : `Upcoming in ${d.city}`}
                  </span>
                  <h2 className="font-headline text-headline-lg text-near-black mt-1">
                    {venueEvents.length > 0 ? 'Events & Editions' : `Festivals & Events in ${d.city}`}
                  </h2>
                </div>
                <a
                  href="/events"
                  className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 whitespace-nowrap"
                >
                  All Events →
                </a>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                {shownEvents.map((ev) => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    saved={isSaved('event', ev.id)}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            </div>
          );
        })()}

        {related.length > 0 && (
          <div className="pt-section-sm border-t border-soft-warm-grey">
            <h2 className="font-headline text-headline-lg text-near-black mb-gutter-lg">
              Related Discoveries
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {related.map((r) => (
                <DiscoveryCard
                  key={r.id}
                  discovery={r}
                  saved={isSaved('discovery', r.id)}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          </div>
        )}
        {/* Contextual Internal Linking Cluster */}
        {(() => {
          const hasCityPage =
            !d.isOnline &&
            LOCATIONS[d.country]?.states[d.state]?.cities.some((ci) => ci.name === d.city);
          const hasStatePage = !d.isOnline && Boolean(LOCATIONS[d.country]?.states[d.state]);
          const hasCountryPage = !d.isOnline && Boolean(LOCATIONS[d.country]);
          const containingCollections = COLLECTIONS.filter((col) =>
            col.discoveryIds.includes(d.id)
          );
          const mentioningEssays = JOURNAL.filter((j) =>
            j.relatedDiscoveryIds.includes(d.id)
          );
          const connectedTrips = !d.isOnline
            ? TRIPS.filter(
                (t) =>
                  t.city === d.city ||
                  t.departureCity === d.city ||
                  t.state === d.state
              )
            : [];

          return (
            <div className="mt-section-sm pt-gutter-xl border-t border-near-black grid grid-cols-1 md:grid-cols-3 gap-gutter-xl">
              <div>
                <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-sm">
                  Explore This World &amp; Area
                </h2>
                <ul className="divide-y divide-soft-warm-grey border-t border-soft-warm-grey">
                  {cat && (
                    <li className="py-2">
                      <a
                        href={cat.route}
                        className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                      >
                        All {cat.name}
                      </a>
                    </li>
                  )}
                  {hasCityPage && (
                    <li className="py-2">
                      <a
                        href={getCityPath(d.country, d.state, d.city)}
                        className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                      >
                        {d.city} City Guide
                      </a>
                    </li>
                  )}
                  {hasStatePage && (
                    <li className="py-2">
                      <a
                        href={getStatePath(d.country, d.state)}
                        className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                      >
                        Explore {d.state}
                      </a>
                    </li>
                  )}
                  {hasCountryPage && (
                    <li className="py-2">
                      <a
                        href={getCountryPath(d.country)}
                        className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                      >
                        More in {d.country}
                      </a>
                    </li>
                  )}
                  {connectedTrips.map((t) => (
                    <li key={t.id} className="py-2">
                      <a
                        href={getTripPath(t)}
                        className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                      >
                        Trip: {t.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-sm">
                  Featured In
                </h2>
                <ul className="divide-y divide-soft-warm-grey border-t border-soft-warm-grey">
                  {containingCollections.map((col) => (
                    <li key={col.id} className="py-2">
                      <a
                        href={getCollectionPath(col.title)}
                        className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                      >
                        Collection: {col.title}
                      </a>
                    </li>
                  ))}
                  {mentioningEssays.map((j) => (
                    <li key={j.id} className="py-2">
                      <a
                        href={getJournalPath(j)}
                        className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                      >
                        Essay: {j.title}
                      </a>
                    </li>
                  ))}
                  {containingCollections.length === 0 && mentioningEssays.length === 0 && (
                    <li className="py-2">
                      <a
                        href="/collections"
                        className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                      >
                        Browse All Curated Collections
                      </a>
                    </li>
                  )}
                </ul>
              </div>

              <div>
                <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-sm">
                  Related Topics
                </h2>
                <ul className="flex flex-wrap gap-x-gutter-md gap-y-2 border-t border-soft-warm-grey pt-gutter-sm">
                  {d.tags.map((tag) => (
                    <li key={tag}>
                      <a
                        href={`/search?q=${encodeURIComponent(tag)}`}
                        className="font-label text-label-sm uppercase text-olive-ink underline underline-offset-4 hover:text-deep-burgundy"
                      >
                        {tag}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })()}
      </div>
    </article>
  );
}
