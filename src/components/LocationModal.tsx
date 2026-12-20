import { useEffect, useState } from 'react';
import { Globe, LocateFixed, X } from 'lucide-react';
import { LOCATIONS } from '../data/locations';
import type { UserLocation } from '../types';
import { DEFAULT_LOCATION, haversineKm } from '../utils/geo';

interface LocationModalProps {
  open: boolean;
  currentLocation: UserLocation;
  onClose: () => void;
  onApply: (loc: UserLocation) => void;
  onGlobal: () => void;
}

export function LocationModal({
  open,
  currentLocation,
  onClose,
  onApply,
  onGlobal,
}: LocationModalProps) {
  const [draft, setDraft] = useState<UserLocation>(DEFAULT_LOCATION);
  const [countrySearch, setCountrySearch] = useState('');
  const [stateSearch, setStateSearch] = useState('');
  const [citySearch, setCitySearch] = useState('');
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const next =
        currentLocation.isGlobal || !LOCATIONS[currentLocation.country]
          ? { ...DEFAULT_LOCATION }
          : { ...currentLocation };
      setDraft(next);
      setCountrySearch('');
      setStateSearch('');
      setCitySearch('');
      setGeoStatus(null);
    }
  }, [open, currentLocation]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const countries = Object.keys(LOCATIONS).filter((c) =>
    c.toLowerCase().includes(countrySearch.toLowerCase())
  );
  const statesObj = LOCATIONS[draft.country]?.states || {};
  const states = Object.keys(statesObj).filter((s) =>
    s.toLowerCase().includes(stateSearch.toLowerCase())
  );
  const citiesArr = statesObj[draft.state]?.cities || [];
  const cities = citiesArr.filter((ci) =>
    ci.name.toLowerCase().includes(citySearch.toLowerCase())
  );

  const handleUseGeolocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus(
        'Geolocation is not supported in this browser. Please choose manually below.'
      );
      return;
    }
    setGeoStatus('Requesting location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let best: { country: string; state: string; city: string } | null = null;
        let bestDist = Infinity;
        for (const [country, cData] of Object.entries(LOCATIONS)) {
          for (const [st, sData] of Object.entries(cData.states)) {
            for (const ci of sData.cities) {
              const d = haversineKm(latitude, longitude, ci.lat, ci.lng);
              if (d != null && d < bestDist) {
                bestDist = d;
                best = { country, state: st, city: ci.name };
              }
            }
          }
        }
        if (best) {
          setDraft({ ...best, isGlobal: false });
          setGeoStatus(`Matched nearest supported city: ${best.city}, ${best.country}`);
        }
      },
      () => {
        setGeoStatus(
          'Location permission declined. Manual Country, State, and City selection remains active below.'
        );
      }
    );
  };

  const pickCountry = (country: string) => {
    const firstState = Object.keys(LOCATIONS[country].states)[0];
    const firstCity = LOCATIONS[country].states[firstState].cities[0].name;
    setDraft({ country, state: firstState, city: firstCity, isGlobal: false });
  };

  const pickState = (st: string) => {
    const firstCity = LOCATIONS[draft.country].states[st].cities[0].name;
    setDraft({ ...draft, state: st, city: firstCity, isGlobal: false });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="loc-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-near-black/75 p-gutter-md"
    >
      <div className="bg-light-surface text-light-on-surface border border-near-black w-full max-w-2xl max-h-[90vh] overflow-y-auto p-gutter-lg lg:p-gutter-xl sq-anim-stamp">
        <div className="flex items-start justify-between gap-gutter-md border-b border-soft-warm-grey pb-gutter-md mb-gutter-lg">
          <div>
            <span className="font-label text-label-sm uppercase text-deep-burgundy">
              Location Personalisation
            </span>
            <h2 id="loc-modal-title" className="font-headline text-headline-md text-near-black mt-1">
              Where are you exploring from?
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close location selector"
            onClick={onClose}
            className="p-2 border border-soft-warm-grey hover:border-near-black cursor-pointer"
          >
            <X className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm mb-gutter-lg">
          <button
            type="button"
            onClick={handleUseGeolocation}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 border border-near-black bg-ivory-elevated text-near-black font-label text-label-sm uppercase hover:bg-near-black hover:text-warm-ivory transition-colors duration-state-change cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
            <span>Use my current location</span>
          </button>
          <button
            type="button"
            onClick={onGlobal}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 border border-soft-warm-grey bg-ivory-elevated text-olive-ink font-label text-label-sm uppercase hover:border-near-black hover:text-near-black transition-colors duration-state-change cursor-pointer"
          >
            <Globe className="w-4 h-4" aria-hidden="true" />
            <span>Browse Globally</span>
          </button>
          <button
            type="button"
            onClick={onGlobal}
            className="font-label text-label-sm uppercase text-deep-burgundy underline underline-offset-4 px-2 py-2 cursor-pointer"
          >
            Clear location
          </button>
        </div>

        {geoStatus && (
          <p className="font-body text-body-sm text-olive-ink mb-gutter-md bg-light-surface-container p-gutter-sm border border-soft-warm-grey">
            {geoStatus}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md mb-gutter-lg">
          {/* Country */}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="loc-search-country" className="font-label text-label-sm uppercase text-olive-ink">
              1. Country
            </label>
            <input
              id="loc-search-country"
              type="text"
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder="Search country..."
              className="border border-soft-warm-grey bg-ivory-elevated px-3 py-2 font-body text-body-sm focus:border-near-black focus:outline-none"
            />
            <div className="border border-soft-warm-grey bg-ivory-elevated max-h-48 overflow-y-auto divide-y divide-soft-warm-grey/50">
              {countries.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => pickCountry(c)}
                  className={`w-full text-left px-3 py-2 font-body text-body-sm cursor-pointer ${
                    draft.country === c
                      ? 'bg-deep-burgundy text-warm-ivory font-bold'
                      : 'hover:bg-light-surface-container text-near-black'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* State / Region */}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="loc-search-state" className="font-label text-label-sm uppercase text-olive-ink">
              2. State / Region
            </label>
            <input
              id="loc-search-state"
              type="text"
              value={stateSearch}
              onChange={(e) => setStateSearch(e.target.value)}
              placeholder="Search state..."
              className="border border-soft-warm-grey bg-ivory-elevated px-3 py-2 font-body text-body-sm focus:border-near-black focus:outline-none"
            />
            <div className="border border-soft-warm-grey bg-ivory-elevated max-h-48 overflow-y-auto divide-y divide-soft-warm-grey/50">
              {states.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => pickState(s)}
                  className={`w-full text-left px-3 py-2 font-body text-body-sm cursor-pointer ${
                    draft.state === s
                      ? 'bg-deep-burgundy text-warm-ivory font-bold'
                      : 'hover:bg-light-surface-container text-near-black'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* City */}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="loc-search-city" className="font-label text-label-sm uppercase text-olive-ink">
              3. City
            </label>
            <input
              id="loc-search-city"
              type="text"
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              placeholder="Search city..."
              className="border border-soft-warm-grey bg-ivory-elevated px-3 py-2 font-body text-body-sm focus:border-near-black focus:outline-none"
            />
            <div className="border border-soft-warm-grey bg-ivory-elevated max-h-48 overflow-y-auto divide-y divide-soft-warm-grey/50">
              {cities.map((ci) => (
                <button
                  key={ci.name}
                  type="button"
                  onClick={() => setDraft({ ...draft, city: ci.name, isGlobal: false })}
                  className={`w-full text-left px-3 py-2 font-body text-body-sm cursor-pointer ${
                    draft.city === ci.name
                      ? 'bg-deep-burgundy text-warm-ivory font-bold'
                      : 'hover:bg-light-surface-container text-near-black'
                  }`}
                >
                  {ci.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-soft-warm-grey">
          <div className="font-body text-body-sm text-olive-ink">
            Selected:{' '}
            <strong className="text-near-black">
              {draft.city}, {draft.state}, {draft.country}
            </strong>
          </div>
          <button
            type="button"
            onClick={() => onApply({ ...draft, isGlobal: false })}
            className="px-gutter-lg py-2.5 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase tracking-widest hover:bg-near-black transition-colors duration-state-change cursor-pointer"
          >
            Apply Location
          </button>
        </div>
      </div>
    </div>
  );
}
