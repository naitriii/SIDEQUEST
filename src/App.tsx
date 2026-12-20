import { useCallback, useEffect, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LocationModal } from './components/LocationModal';
import { CATEGORIES, COLLECTIONS, DISCOVERIES, JOURNAL, MICRO_QUESTS, TRIPS } from './data/content';
import { DiscoverPage } from './pages/DiscoverPage';
import { DiscoveryDetailPage } from './pages/DiscoveryDetailPage';
import {
  CollectionDetailPage,
  CollectionsPage,
  JournalDetailPage,
  JournalPage,
} from './pages/EditorialPages';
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
  setSEO,
  slugify,
} from './utils/geo';

const CATEGORY_IDS: CategoryId[] = [
  'experiences',
  'hidden-worlds',
  'niche-interests',
  'creative-experiments',
  'digital-rabbit-holes',
];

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

export default function App() {
  const [hashPath, setHashPath] = useState<string>(() => {
    const raw = window.location.hash || '#/';
    return raw.replace(/^#/, '') || '/';
  });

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
  const [tripTab, setTripTab] = useState<string>('all');
  const [tripDeparture, setTripDeparture] = useState<string>('all');
  const [compareTripIds, setCompareTripIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [compass, setCompass] = useState<{
    mood: CompassMood;
    angle: number;
    pickId: string;
    microIndex: number;
  }>({
    mood: 'Tactile',
    angle: 24,
    pickId: 'exp-01',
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

  // Listen to hash route changes
  useEffect(() => {
    const onHashChange = () => {
      const raw = window.location.hash || '#/';
      const next = raw.replace(/^#/, '') || '/';
      setHashPath(next);

      if (next === '/trips/group-trips') setTripTab('Group Trips');
      else if (next === '/trips/weekend-getaways') setTripTab('Weekend Getaways');
      else if (next === '/trips/organised-tours') setTripTab('Organised Tours');
      else if (next === '/trips') setTripTab('all');

      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Sync SEO metadata & JSON-LD per route
  useEffect(() => {
    const parts = hashPath.split('/').filter(Boolean);
    if (hashPath === '/' || hashPath === '') {
      setSEO(
        'SIDEQUEST — Curiosity Workbench',
        'Curated discovery platform for unusual experiences, hidden places, niche hobbies, creative experiments, digital rabbit holes, and trips.',
        '#/'
      );
    } else if (hashPath === '/discover') {
      setSEO(
        'Discover Activities, Workshops & Hidden Places — SIDEQUEST',
        'Filter curated experiences, hidden places, niche hobbies, creative experiments, and digital rabbit holes.',
        '#/discover'
      );
    } else if (CATEGORY_IDS.includes(parts[0] as CategoryId) && parts.length === 1) {
      const cat = CATEGORIES.find((c) => c.id === parts[0]);
      if (cat) {
        setSEO(`${cat.name} — SIDEQUEST`, cat.tagline, `#${cat.route}`, {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: '#/' },
            { '@type': 'ListItem', position: 2, name: cat.name, item: `#${cat.route}` },
          ],
        });
      }
    } else if (
      (parts[0] === 'discover' || CATEGORY_IDS.includes(parts[0] as CategoryId)) &&
      parts[1]
    ) {
      const d = DISCOVERIES.find((item) => item.slug === parts[1]);
      if (d) {
        setSEO(d.seoTitle, d.metaDescription, `#/${d.category}/${d.slug}`, {
          '@type': 'Article',
          headline: d.title,
          description: d.metaDescription,
          dateModified: d.lastChecked,
          author: { '@type': 'Organization', name: 'SIDEQUEST' },
        });
      }
    } else if (parts[0] === 'trips' && parts[1] && !['group-trips', 'weekend-getaways', 'organised-tours'].includes(parts[1])) {
      const t = TRIPS.find((x) => x.slug === parts[1]);
      if (t) {
        setSEO(`${t.title} — SIDEQUEST Trips`, t.editorialNote, `#/trips/${t.slug}`, {
          '@type': 'TouristTrip',
          name: t.title,
          description: t.editorialNote,
          provider: { '@type': 'Organization', name: t.organiserName },
        });
      }
    } else if (parts[0] === 'trips') {
      setSEO(
        'Trips & Organised Travel — SIDEQUEST',
        'Discover weekend getaways, group trips, and organised travel experiences with transparent verification.',
        '#/trips'
      );
    } else if (parts[0] === 'collections' && parts[1]) {
      const c = COLLECTIONS.find((item) => slugify(item.title) === parts[1] || item.id === parts[1]);
      if (c) {
        setSEO(`${c.title} — SIDEQUEST Collections`, c.subtitle, `#/collections/${slugify(c.title)}`);
      }
    } else if (hashPath === '/collections') {
      setSEO(
        'Curated Collections — SIDEQUEST',
        'Thematic collections of unusual hobbies, solo activities, weekend escapes, and internet rabbit holes.',
        '#/collections'
      );
    } else if (parts[0] === 'journal' && parts[1]) {
      const j = JOURNAL.find((x) => x.slug === parts[1]);
      if (j) {
        setSEO(j.seoTitle, j.metaDescription, `#/journal/${j.slug}`, {
          '@type': 'Article',
          headline: j.title,
          description: j.metaDescription,
          author: { '@type': 'Organization', name: 'SIDEQUEST' },
        });
      }
    } else if (hashPath === '/journal') {
      setSEO(
        'Journal — SIDEQUEST',
        'Original essays on unusual hobbies, digital archives, and creative experiments.',
        '#/journal'
      );
    } else if (hashPath === '/about') {
      setSEO(
        'About SIDEQUEST — Philosophy & Curation',
        'SIDEQUEST exists for people who believe there is always something more interesting to discover.',
        '#/about'
      );
    } else if (hashPath === '/saved') {
      setSEO(
        'Saved Discoveries — SIDEQUEST',
        'Your locally saved discoveries, trips, collections, and journal articles.',
        '#/saved'
      );
    } else if (hashPath === '/search') {
      setSEO(
        'Search — SIDEQUEST',
        'Search activities, hidden places, hobbies, workshops, trips, cities, and journal essays.',
        '#/search'
      );
    }
  }, [hashPath]);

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
    if (window.location.hash !== '#/discover') {
      window.location.hash = '#/discover';
    }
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

  const parts = hashPath.split('/').filter(Boolean);

  const renderMainContent = () => {
    if (hashPath === '/' || hashPath === '') {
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

    if (hashPath === '/discover') {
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
      hashPath === '/trips' ||
      hashPath === '/trips/group-trips' ||
      hashPath === '/trips/weekend-getaways' ||
      hashPath === '/trips/organised-tours'
    ) {
      return (
        <TripsPage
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

    if (hashPath === '/collections') {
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

    if (hashPath === '/journal') {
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

    if (hashPath === '/about') return <AboutPage />;
    if (hashPath === '/saved') return <SavedPage saved={saved} onToggleSave={toggleSave} />;

    if (hashPath === '/search') {
      return (
        <SearchPage
          query={searchQuery}
          onQueryChange={setSearchQuery}
          compareTripIds={compareTripIds}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          onToggleCompare={toggleCompareTrip}
        />
      );
    }

    if (hashPath === '/location' || hashPath === '/locations') {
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
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Header
        location={location}
        savedCount={saved.length}
        currentPath={hashPath}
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
  );
}
