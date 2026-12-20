import { useState } from 'react';
import { Bookmark, ChevronDown, MapPin, Menu, Search, X } from 'lucide-react';
import type { UserLocation } from '../types';

interface HeaderProps {
  location: UserLocation;
  savedCount: number;
  currentPath: string;
  bannerDismissed: boolean;
  onOpenLocation: () => void;
  onBrowseGlobal: () => void;
  onDismissBanner: () => void;
}

const PRIMARY_NAV_LEFT = [
  { label: 'Discover', route: '/discover' },
  { label: 'Experiences', route: '/experiences' },
  { label: 'Hidden Worlds', route: '/hidden-worlds' },
  { label: 'Niche Interests', route: '/niche-interests' },
  { label: 'Creative Experiments', route: '/creative-experiments' },
  { label: 'Digital Rabbit Holes', route: '/digital-rabbit-holes' },
];

const PRIMARY_NAV_RIGHT = [
  { label: 'Events', route: '/events', highlight: true },
  { label: 'Trips', route: '/trips', highlight: true },
  { label: 'Collections', route: '/collections', highlight: false },
  { label: 'Journal', route: '/journal', highlight: false },
  { label: 'About', route: '/about', highlight: false },
];

export function Header({
  location,
  savedCount,
  currentPath,
  bannerDismissed,
  onOpenLocation,
  onBrowseGlobal,
  onDismissBanner,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const locationLabel = location.isGlobal
    ? 'Global (All Locations)'
    : `${location.city}, ${location.country}`;

  const bannerText = location.isGlobal
    ? 'Browsing globally across all destinations and online worlds'
    : `Currently tuned to ${location.city}, ${location.state}, ${location.country}`;

  const isRouteActive = (route: string) =>
    currentPath === route || (route !== '/' && currentPath.startsWith(`${route}/`));

  return (
    <>
      <header className="sticky top-0 z-40 bg-light-surface border-b border-soft-warm-grey">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          {/* Top utility bar */}
          <div className="flex flex-wrap items-center justify-between py-2.5 border-b border-soft-warm-grey/60 gap-gutter-sm">
            <div className="flex items-center gap-gutter-md">
              <a
                href="/"
                className="font-headline text-headline-sm sm:text-headline-md tracking-tight text-near-black hover:text-deep-burgundy transition-colors duration-state-change whitespace-nowrap shrink-0"
              >
                SIDEQUEST
              </a>
              <span className="hidden md:inline-block font-label text-label-sm uppercase text-olive-ink border-l border-soft-warm-grey pl-gutter-md whitespace-nowrap">
                For the curious, not the conventional
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-xs sm:gap-gutter-sm">
              {/* Location Selector Trigger */}
              <button
                type="button"
                onClick={onOpenLocation}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md py-2 border border-soft-warm-grey bg-ivory-elevated text-near-black rounded-sm transition-colors duration-state-change hover:border-near-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-deep-burgundy whitespace-nowrap cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-deep-burgundy shrink-0" aria-hidden="true" />
                <span className="font-label text-label-sm uppercase whitespace-nowrap max-w-[160px] sm:max-w-none truncate">
                  {locationLabel}
                </span>
                <ChevronDown
                  className="w-3.5 h-3.5 text-olive-ink hidden sm:inline-block shrink-0"
                  aria-hidden="true"
                />
              </button>

              {/* Search Trigger */}
              <a
                href="/search"
                aria-label="Search SIDEQUEST"
                className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 border border-soft-warm-grey bg-ivory-elevated text-near-black rounded-sm hover:border-deep-burgundy hover:text-deep-burgundy transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-deep-burgundy"
              >
                <Search className="w-[18px] h-[18px]" aria-hidden="true" />
              </a>

              {/* Saved Trigger */}
              <a
                href="/saved"
                aria-label="Saved discoveries"
                className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md h-9 sm:h-10 border border-soft-warm-grey bg-ivory-elevated text-near-black rounded-sm hover:border-deep-burgundy hover:text-deep-burgundy transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-deep-burgundy"
              >
                <Bookmark className="w-[17px] h-[17px]" aria-hidden="true" />
                <span className="font-label text-label-sm uppercase tabular-nums">{savedCount}</span>
              </a>

              {/* Mobile Menu Button */}
              <button
                type="button"
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((prev) => !prev)}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 border border-soft-warm-grey bg-ivory-elevated text-near-black rounded-sm cursor-pointer"
              >
                {mobileOpen ? (
                  <X className="w-[18px] h-[18px]" aria-hidden="true" />
                ) : (
                  <Menu className="w-[18px] h-[18px]" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Desktop Primary Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center justify-between py-2.5 gap-gutter-md overflow-x-auto"
          >
            <div className="flex items-center gap-gutter-lg">
              {PRIMARY_NAV_LEFT.map((item) => {
                const active = isRouteActive(item.route);
                return (
                  <a
                    key={item.route}
                    href={item.route}
                    className={`font-label text-label-sm uppercase whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                      active
                        ? 'text-deep-burgundy font-bold'
                        : 'text-olive-ink hover:text-deep-burgundy'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </div>
            <div className="flex items-center gap-gutter-lg border-l border-soft-warm-grey pl-gutter-lg">
              {PRIMARY_NAV_RIGHT.map((item) => {
                const active = isRouteActive(item.route);
                return (
                  <a
                    key={item.route}
                    href={item.route}
                    className={`font-label text-label-sm uppercase whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                      active
                        ? 'text-deep-burgundy font-bold'
                        : item.highlight
                          ? 'text-near-black hover:text-deep-burgundy'
                          : 'text-olive-ink hover:text-deep-burgundy'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-soft-warm-grey bg-ivory-elevated px-gutter-md py-gutter-lg">
            <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-gutter-md">
              {[
                { label: 'Discover', route: '/discover', cls: 'text-near-black' },
                { label: 'Experiences', route: '/experiences', cls: 'text-olive-ink' },
                { label: 'Hidden Worlds', route: '/hidden-worlds', cls: 'text-olive-ink' },
                { label: 'Niche Interests', route: '/niche-interests', cls: 'text-olive-ink' },
                { label: 'Creative Experiments', route: '/creative-experiments', cls: 'text-olive-ink' },
                { label: 'Digital Rabbit Holes', route: '/digital-rabbit-holes', cls: 'text-olive-ink' },
                { label: 'Events', route: '/events', cls: 'text-deep-burgundy' },
                { label: 'Trips', route: '/trips', cls: 'text-deep-burgundy' },
                { label: 'Collections', route: '/collections', cls: 'text-olive-ink' },
                { label: 'Journal', route: '/journal', cls: 'text-olive-ink' },
                { label: 'About', route: '/about', cls: 'text-olive-ink' },
                { label: 'Saved', route: '/saved', cls: 'text-olive-ink' },
                { label: 'Search', route: '/search', cls: 'text-olive-ink' },
              ].map((item) => (
                <a
                  key={item.route}
                  href={item.route}
                  onClick={() => setMobileOpen(false)}
                  className={`font-label text-label-lg uppercase py-1 ${
                    isRouteActive(item.route) ? 'text-deep-burgundy font-bold' : item.cls
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Unobtrusive Location Prompt Banner */}
      {!bannerDismissed && (
        <div className="bg-dark-surface text-dark-on-surface border-b border-charcoal-elevated">
          <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-2.5 flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-label text-label-sm uppercase text-soft-warm-grey">
                Where are you exploring from?
              </span>
              <span className="font-body text-body-sm text-warm-ivory">{bannerText}</span>
            </div>
            <div className="flex items-center gap-gutter-md">
              <button
                type="button"
                onClick={onOpenLocation}
                className="font-label text-label-sm uppercase text-warm-ivory underline underline-offset-4 hover:text-soft-warm-grey cursor-pointer whitespace-nowrap"
              >
                Change location
              </button>
              <button
                type="button"
                onClick={onBrowseGlobal}
                className="font-label text-label-sm uppercase text-soft-warm-grey hover:text-warm-ivory cursor-pointer whitespace-nowrap"
              >
                Browse globally
              </button>
              <button
                type="button"
                aria-label="Dismiss location prompt"
                onClick={onDismissBanner}
                className="text-soft-warm-grey hover:text-warm-ivory cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
