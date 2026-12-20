import { ArchivalImage } from '../components/ArchivalImage';
import { DiscoveryCard } from '../components/Cards';
import { CATEGORIES, COLLECTIONS, DISCOVERIES, JOURNAL } from '../data/content';
import { LOCATIONS } from '../data/locations';
import type { CategoryId, FilterState, SavedItemType, UserLocation } from '../types';
import { filterDiscoveries, getCityObj } from '../utils/geo';
import { CATEGORY_SEO, getCityPath, getCollectionPath, getJournalPath } from '../utils/seo';

interface DiscoverPageProps {
  forcedCatId: CategoryId | null;
  filters: FilterState;
  location: UserLocation;
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
  onUpdateFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  onClearFilters: () => void;
}

export function DiscoverPage({
  forcedCatId,
  filters,
  location,
  isSaved,
  onToggleSave,
  onUpdateFilter,
  onClearFilters,
}: DiscoverPageProps) {
  const cat = forcedCatId ? CATEGORIES.find((c) => c.id === forcedCatId) || null : null;
  const effectiveFilters: FilterState = forcedCatId
    ? { ...filters, category: forcedCatId }
    : filters;

  const userCity = !location.isGlobal
    ? getCityObj(location.country, location.state, location.city)
    : null;
  const results = filterDiscoveries(DISCOVERIES, effectiveFilters, location);

  return (
    <div className={cat ? 'sq-anim-curtain' : 'sq-anim-unfold'}>
      {cat ? (
        <section className="bg-dark-surface text-warm-ivory border-b border-charcoal-elevated">
          <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-section-sm lg:py-section-md grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-7 flex flex-col gap-gutter-md">
              <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-soft-warm-grey">
                <a href="/" className="hover:text-warm-ivory">
                  Home
                </a>{' '}
                / <span className="text-warm-ivory">{cat.name}</span>
              </nav>
              <div className="flex items-baseline gap-gutter-md">
                <span className="font-headline text-display-xl-mobile lg:text-display-xl text-deep-burgundy leading-none">
                  {cat.num}
                </span>
                <span className="font-label text-label-sm uppercase text-soft-warm-grey">
                  Discovery World
                </span>
              </div>
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-warm-ivory">
                {cat.name}
              </h1>
              <p className="font-body text-body-lg text-dark-on-surface-variant max-w-xl">
                {CATEGORY_SEO[cat.id].editorialLead}
              </p>
              <div className="flex flex-wrap gap-gutter-xs pt-gutter-sm border-t border-charcoal-elevated">
                {CATEGORIES.map((other) => (
                  <a
                    key={other.id}
                    href={other.route}
                    className={`px-3 py-1 border font-label text-label-sm uppercase whitespace-nowrap ${
                      other.id === cat.id
                        ? 'border-warm-ivory bg-warm-ivory text-near-black'
                        : 'border-charcoal-elevated text-soft-warm-grey hover:border-soft-warm-grey'
                    }`}
                  >
                    {other.num} · {other.name}
                  </a>
                ))}
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="aspect-[16/10] overflow-hidden border border-charcoal-elevated">
                <ArchivalImage
                  src={cat.image}
                  alt={cat.imageAlt}
                  className="w-full h-full object-cover"
                  loading="eager"
                />
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-light-surface py-section-sm border-b border-soft-warm-grey">
          <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
            <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-olive-ink mb-gutter-md">
              <a href="/" className="hover:text-deep-burgundy">
                Home
              </a>{' '}
              / <span className="text-near-black">Discover</span>
            </nav>
            <span className="font-label text-label-sm uppercase text-deep-burgundy">
              Verified Index · {DISCOVERIES.length} Entries
            </span>
            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-near-black mt-1 mb-gutter-sm">
              Discover Beyond Routine
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant max-w-2xl">
              Combine location, budget, time, and mood filters to surface things worth doing.
            </p>
          </div>
        </section>
      )}

      <section className="bg-light-surface py-section-sm">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          {/* Filter Bar */}
          <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg mb-gutter-xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-gutter-md">
              {!forcedCatId && (
                <div>
                  <label
                    htmlFor="f-category"
                    className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="f-category"
                    value={filters.category}
                    onChange={(e) => onUpdateFilter('category', e.target.value)}
                    className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                  >
                    <option value="all">All Categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="f-loc-scope"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Location Scope
                </label>
                <select
                  id="f-loc-scope"
                  value={filters.locationScope}
                  onChange={(e) => onUpdateFilter('locationScope', e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">All Locations</option>
                  {!location.isGlobal && (
                    <option value="near">Near Me ({location.city})</option>
                  )}
                  {!location.isGlobal && (
                    <option value="state">Within {location.state}</option>
                  )}
                  {!location.isGlobal && (
                    <option value="country">Within {location.country}</option>
                  )}
                  <option value="international">International</option>
                  <option value="online">Online Only</option>
                  <option value="offline">In-Person Only</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="f-budget"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Budget (INR / Tier)
                </label>
                <select
                  id="f-budget"
                  value={filters.budget}
                  onChange={(e) => onUpdateFilter('budget', e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">Any Budget</option>
                  <option value="free">Free</option>
                  <option value="under-500">Under ₹500</option>
                  <option value="500-1000">₹500–₹1,000</option>
                  <option value="1000-2500">₹1,000–₹2,500</option>
                  <option value="2500-plus">₹2,500+ / Multi-day</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="f-companion"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Who
                </label>
                <select
                  id="f-companion"
                  value={filters.companion}
                  onChange={(e) => onUpdateFilter('companion', e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">Anyone</option>
                  {['Just me', 'Friends', 'Partner', 'Family', 'Open to meeting people'].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="f-vibe"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Style
                </label>
                <select
                  id="f-vibe"
                  value={filters.vibe}
                  onChange={(e) => onUpdateFilter('vibe', e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">Any Style</option>
                  {['Creative', 'Adventure', 'Relaxing', 'Learning', 'Social'].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="f-duration"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Duration
                </label>
                <select
                  id="f-duration"
                  value={filters.duration}
                  onChange={(e) => onUpdateFilter('duration', e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">Any Duration</option>
                  <option value="1-2">1–2 Hours</option>
                  <option value="half">Half Day</option>
                  <option value="full">Full Day</option>
                  <option value="weekend">Weekend / Multi-day</option>
                  <option value="any">Flexible / Online</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="f-setting"
                  className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                >
                  Setting
                </label>
                <select
                  id="f-setting"
                  value={filters.indoorOutdoor}
                  onChange={(e) => onUpdateFilter('indoorOutdoor', e.target.value)}
                  className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                >
                  <option value="all">Indoor &amp; Outdoor</option>
                  <option value="indoor">Indoor</option>
                  <option value="outdoor">Outdoor</option>
                  <option value="both">Indoor &amp; Outdoor Mix</option>
                </select>
              </div>

              {userCity && (
                <div>
                  <label
                    htmlFor="f-radius"
                    className="block font-label text-label-sm uppercase text-olive-ink mb-1"
                  >
                    Radius from {location.city}
                  </label>
                  <select
                    id="f-radius"
                    value={filters.radiusKm}
                    onChange={(e) => onUpdateFilter('radiusKm', e.target.value)}
                    className="w-full border border-soft-warm-grey bg-light-surface font-body text-body-sm px-2.5 py-2 focus:border-near-black focus:outline-none"
                  >
                    <option value="all">Any Distance</option>
                    <option value="10">Within 10 km</option>
                    <option value="25">Within 25 km</option>
                    <option value="50">Within 50 km</option>
                    <option value="100">Within 100 km</option>
                  </select>
                </div>
              )}
            </div>

            <div className="mt-gutter-md pt-gutter-md border-t border-soft-warm-grey flex items-center justify-between">
              <span className="font-label text-label-sm uppercase text-olive-ink tabular-nums">
                {results.length} matching {results.length === 1 ? 'discovery' : 'discoveries'}
              </span>
              <button
                type="button"
                onClick={onClearFilters}
                className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          </div>

          {/* Results */}
          {results.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {results.map((d) => (
                <DiscoveryCard
                  key={d.id}
                  discovery={d}
                  saved={isSaved('discovery', d.id)}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          ) : (
            <div className="border border-soft-warm-grey bg-ivory-elevated p-gutter-xl text-center">
              <h2 className="font-headline text-headline-md text-near-black mb-2">
                No exact matches for this filter combination
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-lg">
                We don&apos;t invent results to fill the screen. Try broadening your location scope
                or clearing one filter.
              </p>
              <button
                type="button"
                onClick={onClearFilters}
                className="px-gutter-lg py-2.5 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase tracking-widest cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
          {/* Topic-Cluster Internal Links */}
          {(() => {
            const worldItems = cat
              ? DISCOVERIES.filter((d) => d.category === cat.id)
              : DISCOVERIES;
            const worldIds = new Set(worldItems.map((d) => d.id));
            const relatedCollections = COLLECTIONS.filter((col) =>
              col.discoveryIds.some((id) => worldIds.has(id))
            ).slice(0, 5);
            const relatedEssays = JOURNAL.filter((j) =>
              j.relatedDiscoveryIds.some((id) => worldIds.has(id))
            );
            const cityLinks = Array.from(
              new Map(
                worldItems
                  .filter(
                    (d) =>
                      !d.isOnline &&
                      LOCATIONS[d.country]?.states[d.state]?.cities.some(
                        (ci) => ci.name === d.city
                      )
                  )
                  .map((d) => [d.city, { city: d.city, href: getCityPath(d.country, d.state, d.city) }])
              ).values()
            ).slice(0, 6);

            return (
              <div className="mt-section-sm pt-gutter-xl border-t border-near-black grid grid-cols-1 md:grid-cols-3 gap-gutter-xl">
                <div>
                  <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-sm">
                    Related Collections
                  </h2>
                  <ul className="divide-y divide-soft-warm-grey border-t border-soft-warm-grey">
                    {relatedCollections.map((col) => (
                      <li key={col.id} className="py-2">
                        <a
                          href={getCollectionPath(col.title)}
                          className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                        >
                          {col.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-sm">
                    From the Journal
                  </h2>
                  <ul className="divide-y divide-soft-warm-grey border-t border-soft-warm-grey">
                    {relatedEssays.map((j) => (
                      <li key={j.id} className="py-2">
                        <a
                          href={getJournalPath(j)}
                          className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                        >
                          {j.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-sm">
                    {cityLinks.length > 0 ? 'Featured Cities' : 'Browse Worlds'}
                  </h2>
                  <ul className="divide-y divide-soft-warm-grey border-t border-soft-warm-grey">
                    {cityLinks.length > 0
                      ? cityLinks.map((cl) => (
                          <li key={cl.city} className="py-2">
                            <a
                              href={cl.href}
                              className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                            >
                              Things to do in {cl.city}
                            </a>
                          </li>
                        ))
                      : CATEGORIES.map((c) => (
                          <li key={c.id} className="py-2">
                            <a
                              href={c.route}
                              className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                            >
                              {c.num} · {c.name}
                            </a>
                          </li>
                        ))}
                    <li className="py-2">
                      <a
                        href="/locations"
                        className="font-label text-label-sm uppercase text-olive-ink hover:text-deep-burgundy"
                      >
                        All Locations →
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            );
          })()}
        </div>
      </section>
    </div>
  );
}
