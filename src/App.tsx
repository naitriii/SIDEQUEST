import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LocationModal } from './components/LocationModal';
import { EventsProvider } from './context/EventsContext';
import { DISCOVERIES, MICRO_QUESTS } from './data/content';
import { AdminPage } from './pages/AdminPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { DiscoveryDetailPage } from './pages/DiscoveryDetailPage';
import {
  CollectionDetailPage,
  CollectionsPage,
  JournalDetailPage,
  JournalPage,
} from './pages/EditorialPages';
import { EventDetailPage, EventsPage } from './pages/EventsPages';
import { HomePage } from './pages/HomePage';
import { TripDetailPage, TripsPage } from './pages/TripsPages';
import {
  AboutPage,
  CityPage,
  CountryPage,
  LocationIndexPage,
  NotFoundPage,
  SavedPage,
  SearchPage,
  StatePage,
} from './pages/UtilityPages';
import type {
  CategoryId,
  CompassMood,
  FilterState,
  GeneratorState,
  SavedItem,
  SavedItemType,
  UserLocation,
} from './types';
import {
  computeGeneratorMatches,
  DEFAULT_LOCATION,
  safeGet,
  safeSet,
} from './utils/geo';
import { applyDocumentSEO, CATEGORY_IDS, resolvePageSEO } from './utils/seo';

const INITIAL_FILTERS: FilterState = {
  category: 'all',
  locationScope: 'all',
  budget: 'all',
  duration: 'all',
  indoorOutdoor: 'all',
  companion: 'all',
  vibe: 'all',
  timePeriod: 'all',
  radiusKm: 'all',
};

function getCompassPool(mood: CompassMood) {
  if (mood === 'Tactile') {
    return DISCOVERIES.filter(
      (d) => d.category === 'creative-experiments' || d.vibe.includes('Creative')
    );
  }
  if (mood === 'Hidden') {
    return DISCOVERIES.filter((d) => d.category === 'hidden-worlds');
  }
  if (mood === 'Nocturnal') {
    return DISCOVERIES.filter(
      (d) => d.timePeriods.includes('This evening') || d.vibe.includes('Relaxing')
    );
  }
  if (mood === 'Digital') {
    return DISCOVERIES.filter((d) => d.category === 'digital-rabbit-holes');
  }
  return DISCOVERIES;
}

function normalizePathname(raw: string): string {
  const pathOnly = (raw || '/').split('?')[0];
  return pathOnly.replace(/\/+$/, '') || '/';
}

function getInitialRoute(): { pathname: string; search: string } {
  if (typeof window === 'undefined') return { pathname: '/', search: '' };
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    const legacy = window.location.hash.slice(1);
    const [legacyPath, legacyQuery = ''] = legacy.split('?');
    const cleanPath = normalizePathname(legacyPath);
    const cleanSearch = legacyQuery ? `?${legacyQuery}` : '';
    window.history.replaceState(null, '', `${cleanPath}${cleanSearch}`);
    return { pathname: cleanPath, search: cleanSearch };
  }
  return {
    pathname: normalizePathname(window.location.pathname),
    search: window.location.search || '',
  };
}

export default function App() {
  const [route, setRoute] = useState<{ pathname: string; search: string }>(getInitialRoute);
  const currentPath = route.pathname;

  const [location, setLocation] = useState<UserLocation>(() =>
    safeGet<UserLocation>('sq_location', DEFAULT_LOCATION)
  );
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() =>
    safeGet<boolean>('sq_banner_dismissed', false)
  );
  const [saved, setSaved] = useState<SavedItem[]>(() => safeGet<SavedItem[]>('sq_saved', []));
  const [notes, setNotes] = useState<Record<string, string>>(() =>
    safeGet<Record<string, string>>('sq_notes', {})
  );
  const [checklist, setChecklist] = useState<Record<string, boolean[]>>(() =>
    safeGet<Record<string, boolean[]>>('sq_checklist', {})
  );

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [collectionsView, setCollectionsView] = useState<'grid' | 'index'>('grid');
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [tripTab, setTripTab] = useState<string>(() => {
    const p = route.pathname;
    if (p === '/trips/group-trips') return 'Group Trips';
    if (p === '/trips/weekend-getaways') return 'Weekend Getaways';
    if (p === '/trips/organised-tours') return 'Organised Tours';
    return 'all';
  });
  const [tripDeparture, setTripDeparture] = useState<string>('all');
  const [compareTripIds, setCompareTripIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    const params = new URLSearchParams(route.search);
    return params.get('q') || '';
  });

  const [compass, setCompass] = useState<{
    mood: CompassMood;
    angle: number;
    pickId: string;
    microIndex: number;
  }>({
    mood: 'Tactile',
    angle: 24,
    pickId: 'exp-pottery-lab',
    microIndex: 0,
  });

  const [generator, setGenerator] = useState<GeneratorState>({
    where: 'saved',
    mood: 'Curious',
    time: '1-2 hours',
    budget: 'flexible',
    who: 'Just me',
    kind: 'Surprise me',
    results: null,
  });

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  const syncTripTabForPath = useCallback((nextPath: string) => {
    if (nextPath === '/trips/group-trips') setTripTab('Group Trips');
    else if (nextPath === '/trips/weekend-getaways') setTripTab('Weekend Getaways');
    else if (nextPath === '/trips/organised-tours') setTripTab('Organised Tours');
    else if (nextPath === '/trips') setTripTab('all');
  }, []);

  const navigateTo = useCallback(
    (href: string, replace = false) => {
      const url = new URL(href, window.location.origin);
      const nextPath = normalizePathname(url.pathname);
      const nextSearch = url.search || '';
      const target = `${nextPath}${nextSearch}`;
      if (replace) {
        window.history.replaceState(null, '', target);
      } else if (
        window.location.pathname !== nextPath ||
        window.location.search !== nextSearch
      ) {
        window.history.pushState(null, '', target);
      }
      setRoute({ pathname: nextPath, search: nextSearch });
      syncTripTabForPath(nextPath);
      if (nextPath === '/search') {
        const params = new URLSearchParams(nextSearch);
        setSearchQuery(params.get('q') || '');
      }
      window.scrollTo(0, 0);
    },
    [syncTripTabForPath]
  );

  // Listen to browser back/forward navigation & intercept internal anchor clicks
  useEffect(() => {
    const onPopState = () => {
      const nextPath = normalizePathname(window.location.pathname);
      const nextSearch = window.location.search || '';
      setRoute({ pathname: nextPath, search: nextSearch });
      syncTripTabForPath(nextPath);
      if (nextPath === '/search') {
        const params = new URLSearchParams(nextSearch);
        setSearchQuery(params.get('q') || '');
      }
      window.scrollTo(0, 0);
    };

    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.hasAttribute('download')) return;
      const targetAttr = anchor.getAttribute('target');
      if (targetAttr && targetAttr !== '_self') return;
      const rawHref = anchor.getAttribute('href');
      if (!rawHref) return;
      if (
        rawHref.startsWith('#') ||
        rawHref.startsWith('mailto:') ||
        rawHref.startsWith('tel:') ||
        rawHref.startsWith('javascript:')
      ) {
        return;
      }
      let parsed: URL;
      try {
        parsed = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }
      if (parsed.origin !== window.location.origin) return;
      event.preventDefault();
      navigateTo(`${parsed.pathname}${parsed.search}`);
    };

    window.addEventListener('popstate', onPopState);
    document.addEventListener('click', onDocumentClick);
    return () => {
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('click', onDocumentClick);
    };
  }, [navigateTo, syncTripTabForPath]);

  // Keep SEO metadata, canonical URL, OpenGraph, Twitter Cards & JSON-LD synced per route
  useEffect(() => {
    const origin = window.location.origin;
    const seo = resolvePageSEO(currentPath, origin);
    applyDocumentSEO(seo);
  }, [currentPath]);

  const isSaved = useCallback(
    (type: SavedItemType, id: string) => saved.some((s) => s.type === type && s.id === id),
    [saved]
  );

  const toggleSave = useCallback(
    (type: SavedItemType, id: string, label: string) => {
      setSaved((prev) => {
        const exists = prev.some((s) => s.type === type && s.id === id);
        const next = exists
          ? prev.filter((s) => !(s.type === type && s.id === id))
          : [...prev, { type, id }];
        safeSet('sq_saved', next);
        showToast(exists ? `Removed "${label}" from Saved` : `Saved "${label}"`);
        return next;
      });
    },
    [showToast]
  );

  const applyLocation = useCallback(
    (nextLoc: UserLocation) => {
      setLocation(nextLoc);
      safeSet('sq_location', nextLoc);
      setLocationModalOpen(false);
      showToast(nextLoc.isGlobal ? 'Browsing globally' : `Location set to ${nextLoc.city}`);
    },
    [showToast]
  );

  const browseGlobal = useCallback(() => {
    setLocation((prev) => {
      const next = { ...prev, isGlobal: true };
      safeSet('sq_location', next);
      return next;
    });
    setLocationModalOpen(false);
    showToast('Browsing globally');
  }, [showToast]);

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true);
    safeSet('sq_banner_dismissed', true);
  }, []);

  const updateGeneratorField = useCallback(
    <K extends keyof Omit<GeneratorState, 'results'>>(key: K, value: GeneratorState[K]) => {
      setGenerator((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const runGenerator = useCallback(
    (shuffle: boolean) => {
      setGenerator((prev) => ({
        ...prev,
        results: computeGeneratorMatches(DISCOVERIES, prev, location, shuffle),
      }));
    },
    [location]
  );

  const spinCompass = useCallback((moodOverride?: CompassMood) => {
    setCompass((prev) => {
      const nextMood = moodOverride || prev.mood;
      const pool = getCompassPool(nextMood);
      const candidates = pool.filter((d) => d.id !== prev.pickId);
      const list = candidates.length ? candidates : pool;
      const pick = list[Math.floor(Math.random() * list.length)];
      const mqIdx = MICRO_QUESTS.findIndex((m) => m.mood === nextMood);
      return {
        mood: nextMood,
        pickId: pick.id,
        angle: (prev.angle + 135 + Math.floor(Math.random() * 140)) % 3600,
        microIndex: mqIdx >= 0 ? mqIdx : (prev.microIndex + 1) % MICRO_QUESTS.length,
      };
    });
  }, []);

  const nextMicroQuest = useCallback(() => {
    setCompass((prev) => ({
      ...prev,
      microIndex: (prev.microIndex + 1) % MICRO_QUESTS.length,
    }));
  }, []);

  const updateFilter = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const clearFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    if (currentPath !== '/discover') {
      navigateTo('/discover');
    }
  }, [currentPath, navigateTo]);

  const handleSearchQueryChange = useCallback((nextQ: string) => {
    setSearchQuery(nextQ);
    const trimmed = nextQ.trim();
    const target = trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search';
    window.history.replaceState(null, '', target);
    setRoute({ pathname: '/search', search: trimmed ? `?q=${encodeURIComponent(trimmed)}` : '' });
  }, []);

  const toggleCompareTrip = useCallback((id: string) => {
    setCompareTripIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const updateNote = useCallback((id: string, value: string) => {
    setNotes((prev) => {
      const next = { ...prev, [id]: value };
      safeSet('sq_notes', next);
      return next;
    });
  }, []);

  const toggleCheck = useCallback((id: string, idx: number, checked: boolean) => {
    setChecklist((prev) => {
      const current = prev[id] ? [...prev[id]] : [false, false, false];
      current[idx] = checked;
      const next = { ...prev, [id]: current };
      safeSet('sq_checklist', next);
      return next;
    });
  }, []);

  const copyLink = useCallback(() => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    showToast('Link copied to clipboard');
  }, [showToast]);

  const parts = currentPath.split('/').filter(Boolean);

  const renderMainContent = () => {
    if (currentPath === '/' || currentPath === '') {
      return (
        <HomePage
          location={location}
          generator={generator}
          compass={compass}
          compareTripIds={compareTripIds}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          onToggleCompare={toggleCompareTrip}
          onOpenLocation={() => setLocationModalOpen(true)}
          onUpdateGenerator={updateGeneratorField}
          onRunGenerator={runGenerator}
          onSpinCompass={spinCompass}
          onNextMicroQuest={nextMicroQuest}
        />
      );
    }

    if (currentPath === '/discover') {
      return (
        <DiscoverPage
          forcedCatId={null}
          filters={filters}
          location={location}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          onUpdateFilter={updateFilter}
          onClearFilters={clearFilters}
        />
      );
    }

    if (parts[0] === 'discover' && parts[1]) {
      return (
        <DiscoveryDetailPage
          slug={parts[1]}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          notes={notes}
          checklist={checklist}
          onUpdateNote={updateNote}
          onToggleCheck={toggleCheck}
          onCopyLink={copyLink}
        />
      );
    }

    if (CATEGORY_IDS.includes(parts[0] as CategoryId) && parts.length === 1) {
      return (
        <DiscoverPage
          forcedCatId={parts[0] as CategoryId}
          filters={filters}
          location={location}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          onUpdateFilter={updateFilter}
          onClearFilters={clearFilters}
        />
      );
    }

    if (CATEGORY_IDS.includes(parts[0] as CategoryId) && parts[1]) {
      return (
        <DiscoveryDetailPage
          slug={parts[1]}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          notes={notes}
          checklist={checklist}
          onUpdateNote={updateNote}
          onToggleCheck={toggleCheck}
          onCopyLink={copyLink}
        />
      );
    }

    if (
      currentPath === '/trips' ||
      currentPath === '/trips/group-trips' ||
      currentPath === '/trips/weekend-getaways' ||
      currentPath === '/trips/organised-tours'
    ) {
      const tripSubpage =
        parts[0] === 'trips' && parts[1] ? parts[1] : null;
      return (
        <TripsPage
          tripSubpage={tripSubpage}
          tripTab={tripTab}
          tripDeparture={tripDeparture}
          compareTripIds={compareTripIds}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          onSetTab={setTripTab}
          onSetDeparture={setTripDeparture}
          onToggleCompare={toggleCompareTrip}
          onClearCompare={() => setCompareTripIds([])}
          onResetTrips={() => {
            setTripTab('all');
            setTripDeparture('all');
          }}
        />
      );
    }

    if (parts[0] === 'trips' && parts[1]) {
      return (
        <TripDetailPage
          slug={parts[1]}
          isSaved={isSaved}
          onToggleSave={toggleSave}
        />
      );
    }

    if (currentPath === '/events') {
      return (
        <EventsPage
          location={location}
          isSaved={isSaved}
          onToggleSave={toggleSave}
        />
      );
    }

    if (parts[0] === 'events' && parts[1]) {
      return (
        <EventDetailPage
          slug={parts[1]}
          isSaved={isSaved}
          onToggleSave={toggleSave}
        />
      );
    }

    if (currentPath === '/collections') {
      return (
        <CollectionsPage
          view={collectionsView}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          onSetView={setCollectionsView}
        />
      );
    }

    if (parts[0] === 'collections' && parts[1]) {
      return (
        <CollectionDetailPage
          slug={parts[1]}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          view={collectionsView}
          onSetView={setCollectionsView}
        />
      );
    }

    if (currentPath === '/journal') {
      return <JournalPage />;
    }

    if (parts[0] === 'journal' && parts[1]) {
      return (
        <JournalDetailPage
          slug={parts[1]}
          isSaved={isSaved}
          onToggleSave={toggleSave}
        />
      );
    }

    if (currentPath === '/about') return <AboutPage />;
    if (currentPath === '/admin') return <AdminPage />;
    if (currentPath === '/saved') return <SavedPage saved={saved} onToggleSave={toggleSave} />;

    if (currentPath === '/search') {
      return (
        <SearchPage
          query={searchQuery}
          onQueryChange={handleSearchQueryChange}
          compareTripIds={compareTripIds}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          onToggleCompare={toggleCompareTrip}
        />
      );
    }

    if (currentPath === '/location' || currentPath === '/locations') {
      return <LocationIndexPage />;
    }

    if (parts[0] === 'locations' && parts.length === 2) {
      return (
        <CountryPage
          cSlug={parts[1]}
          isSaved={isSaved}
          onToggleSave={toggleSave}
        />
      );
    }

    if (parts[0] === 'locations' && parts.length === 3) {
      return (
        <StatePage
          cSlug={parts[1]}
          sSlug={parts[2]}
          isSaved={isSaved}
          onToggleSave={toggleSave}
        />
      );
    }

    if (parts[0] === 'locations' && parts.length === 4) {
      return (
        <CityPage
          cSlug={parts[1]}
          sSlug={parts[2]}
          citySlug={parts[3]}
          compareTripIds={compareTripIds}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          onToggleCompare={toggleCompareTrip}
          onSetLocation={applyLocation}
        />
      );
    }

    if (parts.length === 3) {
      return (
        <CityPage
          cSlug={parts[0]}
          sSlug={parts[1]}
          citySlug={parts[2]}
          compareTripIds={compareTripIds}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          onToggleCompare={toggleCompareTrip}
          onSetLocation={applyLocation}
        />
      );
    }

    return <NotFoundPage />;
  };

  return (
    <ErrorBoundary>
      <EventsProvider>
        <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
          <Header
            location={location}
            savedCount={saved.length}
            currentPath={currentPath}
            bannerDismissed={bannerDismissed}
            onOpenLocation={() => setLocationModalOpen(true)}
            onBrowseGlobal={browseGlobal}
            onDismissBanner={dismissBanner}
          />

          <main className="flex-1">{renderMainContent()}</main>

          <Footer />

          <LocationModal
            open={locationModalOpen}
            currentLocation={location}
            onClose={() => setLocationModalOpen(false)}
            onApply={applyLocation}
            onGlobal={browseGlobal}
          />

          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-6 right-6 z-50 bg-near-black text-warm-ivory border border-soft-warm-grey/30 px-gutter-lg py-3 font-body text-body-sm sq-anim-unfold"
            >
              {toast}
            </div>
          )}
        </div>
      </EventsProvider>
    </ErrorBoundary>
  );
}
