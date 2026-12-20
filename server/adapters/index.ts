import type { EventProviderAdapter } from '../types';
import { allEventsAdapter } from './allevents';
import { eventbriteAdapter } from './eventbrite';
import { mumbai2goAdapter } from './mumbai2go';
import { ticketmasterAdapter } from './ticketmaster';
import { verifiedCatalogAdapter } from './verifiedCatalog';

export const ALL_ADAPTERS: EventProviderAdapter[] = [
  ticketmasterAdapter,
  allEventsAdapter,
  eventbriteAdapter,
  mumbai2goAdapter,
  verifiedCatalogAdapter,
];

export function getAdapterById(id: string): EventProviderAdapter | undefined {
  return ALL_ADAPTERS.find((a) => a.id === id);
}
