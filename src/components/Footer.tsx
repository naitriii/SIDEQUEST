export function Footer() {
  return (
    <footer className="bg-dark-surface text-dark-on-surface border-t border-charcoal-elevated mt-auto">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-section-sm lg:py-section-lg">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pb-section-sm border-b border-charcoal-elevated">
          <div className="md:col-span-4 flex flex-col gap-gutter-md">
            <a href="/" className="font-headline text-headline-lg text-warm-ivory">
              SIDEQUEST
            </a>
            <p className="font-body text-body-md text-dark-on-surface-variant max-w-sm text-pretty">
              For the curious, not the conventional. Every visit should introduce you to something
              worth exploring.
            </p>
            <p className="font-label text-label-sm uppercase text-soft-warm-grey">
              Life is more interesting off the usual path.
            </p>
          </div>
          <div className="md:col-span-3 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-sm uppercase text-soft-warm-grey mb-gutter-xs">
              Five Worlds
            </h3>
            <a href="/experiences" className="font-body text-body-sm text-warm-ivory hover:underline">
              01 · Experiences
            </a>
            <a href="/hidden-worlds" className="font-body text-body-sm text-warm-ivory hover:underline">
              02 · Hidden Worlds
            </a>
            <a href="/niche-interests" className="font-body text-body-sm text-warm-ivory hover:underline">
              03 · Niche Interests
            </a>
            <a
              href="/creative-experiments"
              className="font-body text-body-sm text-warm-ivory hover:underline"
            >
              04 · Creative Experiments
            </a>
            <a
              href="/digital-rabbit-holes"
              className="font-body text-body-sm text-warm-ivory hover:underline"
            >
              05 · Digital Rabbit Holes
            </a>
          </div>
          <div className="md:col-span-3 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-sm uppercase text-soft-warm-grey mb-gutter-xs">
              Explore &amp; Plan
            </h3>
            <a href="/discover" className="font-body text-body-sm text-warm-ivory hover:underline">
              Activity Discovery
            </a>
            <a href="/events" className="font-body text-body-sm text-warm-ivory hover:underline">
              Events &amp; Festivals
            </a>
            <a href="/trips" className="font-body text-body-sm text-warm-ivory hover:underline">
              Trips &amp; Organised Travel
            </a>
            <a href="/trips/weekend-getaways" className="font-body text-body-sm text-warm-ivory hover:underline">
              Weekend Getaways
            </a>
            <a href="/trips/group-trips" className="font-body text-body-sm text-warm-ivory hover:underline">
              Small-Group Trips
            </a>
            <a href="/trips/organised-tours" className="font-body text-body-sm text-warm-ivory hover:underline">
              Organised Cultural Tours
            </a>
            <a href="/collections" className="font-body text-body-sm text-warm-ivory hover:underline">
              Curated Collections
            </a>
            <a href="/journal" className="font-body text-body-sm text-warm-ivory hover:underline">
              Editorial Journal
            </a>
            <a href="/saved" className="font-body text-body-sm text-warm-ivory hover:underline">
              Saved Discoveries
            </a>
            <a href="/about" className="font-body text-body-sm text-warm-ivory hover:underline">
              About SIDEQUEST
            </a>
          </div>
          <div className="md:col-span-2 flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-sm uppercase text-soft-warm-grey mb-gutter-xs">
              Key Locations
            </h3>
            <a
              href="/locations/india/maharashtra/mumbai"
              className="font-body text-body-sm text-warm-ivory hover:underline"
            >
              Mumbai
            </a>
            <a
              href="/locations/india/karnataka/bengaluru"
              className="font-body text-body-sm text-warm-ivory hover:underline"
            >
              Bengaluru
            </a>
            <a
              href="/locations/india/delhi/new-delhi"
              className="font-body text-body-sm text-warm-ivory hover:underline"
            >
              New Delhi
            </a>
            <a href="/locations/india/goa/panaji" className="font-body text-body-sm text-warm-ivory hover:underline">
              Goa
            </a>
            <a
              href="/locations/united-kingdom/england/london"
              className="font-body text-body-sm text-warm-ivory hover:underline"
            >
              London
            </a>
            <a
              href="/locations"
              className="font-body text-body-sm text-soft-warm-grey hover:text-warm-ivory"
            >
              All Locations →
            </a>
          </div>
        </div>
        <div className="pt-gutter-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
          <p className="font-label text-label-sm uppercase text-soft-warm-grey">
            © 2026 SIDEQUEST · Live &amp; Verified Discovery Archive
          </p>
          <p className="font-body text-body-sm text-dark-on-surface-variant flex items-center gap-3">
            <span>Verification &amp; sync freshness noted on every entry</span>
            <a href="/admin" className="text-soft-warm-grey hover:text-warm-ivory underline underline-offset-4">
              Admin
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
