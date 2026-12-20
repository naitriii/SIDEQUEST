import { LOCATIONS } from '../data/locations';
import type { CityInfo, Discovery, FilterState, GeneratorState, UserLocation } from '../types';

export const DEFAULT_LOCATION: UserLocation = {
  country: 'India',
  state: 'Maharashtra',
  city: 'Mumbai',
  isGlobal: false,
};

export function safeGet<T>(key: string, fallback: T): T {
  try {
    const val = window.localStorage.getItem(key);
    return val ? (JSON.parse(val) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function safeSet<T>(key: string, val: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore SecurityError in sandboxed iframes
  }
}

export function slugify(str: string): string {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getCurrencySymbol(countryName: string): string {
  return LOCATIONS[countryName]?.symbol || '₹';
}

export function getCityObj(
  country: string,
  stateName: string,
  cityName: string
): CityInfo | null {
  try {
    const cities = LOCATIONS[country]?.states[stateName]?.cities;
    return cities?.find((c) => c.name === cityName) || null;
  } catch {
    return null;
  }
}

export function haversineKm(
  lat1: number | null,
  lon1: number | null,
  lat2: number | null,
  lon2: number | null
): number | null {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function setSEO(
  title: string,
  desc: string,
  canonicalHash?: string,
  extraSchema?: Record<string, unknown>
): void {
  document.title = title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', desc);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', desc);
  const canon = document.querySelector('link[rel="canonical"]');
  if (canon) canon.setAttribute('href', canonicalHash || window.location.hash || '#/');
  const ldEl = document.getElementById('sq-jsonld');
  if (ldEl) {
    const graph: Record<string, unknown>[] = [
      {
        '@type': 'WebSite',
        name: 'SIDEQUEST',
        url: canonicalHash || '#/',
        description: desc,
      },
    ];
    if (extraSchema) graph.push(extraSchema);
    ldEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graph,
    });
  }
}

export function filterDiscoveries(
  discoveries: Discovery[],
  filters: FilterState,
  location: UserLocation
): Discovery[] {
  const userCity = !location.isGlobal
    ? getCityObj(location.country, location.state, location.city)
    : null;

  return discoveries.filter((d) => {
    if (filters.category !== 'all' && d.category !== filters.category) return false;
    if (filters.locationScope === 'near' && !location.isGlobal && d.city !== location.city)
      return false;
    if (filters.locationScope === 'state' && !location.isGlobal && d.state !== location.state)
      return false;
    if (filters.locationScope === 'country' && !location.isGlobal && d.country !== location.country)
      return false;
    if (filters.locationScope === 'international' && d.country === 'India') return false;
    if (filters.locationScope === 'online' && !d.isOnline) return false;
    if (filters.locationScope === 'offline' && d.isOnline) return false;
    if (filters.budget !== 'all' && d.budgetTier !== filters.budget) return false;
    if (filters.duration !== 'all' && d.durationBucket !== filters.duration) return false;
    if (filters.indoorOutdoor !== 'all' && d.indoorOutdoor !== filters.indoorOutdoor) return false;
    if (filters.companion !== 'all' && !d.companions.includes(filters.companion)) return false;
    if (filters.vibe !== 'all' && !d.vibe.includes(filters.vibe)) return false;
    if (filters.timePeriod !== 'all' && !d.timePeriods.includes(filters.timePeriod)) return false;
    if (filters.radiusKm !== 'all' && userCity && d.lat != null) {
      const dist = haversineKm(userCity.lat, userCity.lng, d.lat, d.lng);
      if (dist == null || dist > Number(filters.radiusKm)) return false;
    } else if (filters.radiusKm !== 'all' && d.lat == null) {
      return false;
    }
    return true;
  });
}

export function computeGeneratorMatches(
  discoveries: Discovery[],
  g: GeneratorState,
  location: UserLocation,
  shuffle: boolean
): Array<{ d: Discovery; score: number; reasons: string[] }> {
  const scored = discoveries.map((d) => {
    let score = 0;
    const reasons: string[] = [];

    if (g.where === 'online') {
      if (d.isOnline) {
        score += 5;
        reasons.push('Available online from anywhere');
      } else {
        score -= 3;
      }
    } else if (g.where === 'saved' && !location.isGlobal) {
      if (d.city === location.city) {
        score += 5;
        reasons.push(`Right in ${d.city}`);
      } else if (d.state === location.state) {
        score += 3;
        reasons.push(`Within ${d.state}`);
      } else if (d.country === location.country) {
        score += 1;
      }
    }

    if (g.mood === 'Creative' && (d.vibe.includes('Creative') || d.category === 'creative-experiments')) {
      score += 3;
      reasons.push('Fits a creative mood');
    }
    if (g.mood === 'Adventurous' && d.vibe.includes('Adventure')) {
      score += 3;
      reasons.push('Brings outdoor adventure');
    }
    if (g.mood === 'Relaxed' && d.vibe.includes('Relaxing')) {
      score += 3;
      reasons.push('Unhurried and restorative');
    }
    if (g.mood === 'Curious' && (d.vibe.includes('Learning') || d.category === 'digital-rabbit-holes')) {
      score += 3;
      reasons.push('Feeds deep curiosity');
    }
    if (g.mood === 'Social' && d.vibe.includes('Social')) {
      score += 3;
      reasons.push('Great for meeting or sharing');
    }
    if (g.mood === 'Spontaneous' && d.timePeriods.includes('Today')) {
      score += 3;
      reasons.push('Easy to start today');
    }
    if (g.mood === 'Looking for something unusual') {
      score += 2;
      reasons.push('Off the conventional path');
    }

    if (g.time === d.durationBucket || g.time === 'No time limit') {
      score += 2;
    }

    if (g.budget === 'free' && d.budgetTier === 'free') {
      score += 3;
      reasons.push('Free to explore');
    } else if (g.budget === 'under-500' && (d.budgetTier === 'free' || d.budgetTier === 'under-500')) {
      score += 2;
      reasons.push('Fits your budget');
    } else if (g.budget === 'flexible') {
      score += 1;
    }

    if (d.companions.includes(g.who)) {
      score += 2;
      reasons.push(`Works well for "${g.who}"`);
    }

    if (g.kind === 'Creative' && d.category === 'creative-experiments') score += 4;
    if (g.kind === 'Adventure' && d.vibe.includes('Adventure')) score += 4;
    if (g.kind === 'Hidden places' && d.category === 'hidden-worlds') score += 4;
    if (g.kind === 'Hobbies' && d.category === 'niche-interests') score += 4;
    if (g.kind === 'Digital discoveries' && d.category === 'digital-rabbit-holes') score += 4;

    if (shuffle) score += Math.random() * 2.5;
    return { d, score, reasons };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3);
}
