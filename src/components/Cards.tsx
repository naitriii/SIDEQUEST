import { Bookmark } from 'lucide-react';
import { CATEGORIES } from '../data/content';
import type { Discovery, SavedItemType, Trip } from '../types';
import { ArchivalImage } from './ArchivalImage';

interface DiscoveryCardProps {
  discovery: Discovery;
  saved: boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
}

export function DiscoveryCard({ discovery: d, saved, onToggleSave }: DiscoveryCardProps) {
  const cat = CATEGORIES.find((c) => c.id === d.category);
  const locText = d.isOnline ? 'Online · Global' : `${d.city}, ${d.country}`;

  return (
    <article className="group flex flex-col border border-soft-warm-grey bg-ivory-elevated rounded-none overflow-hidden transition-colors duration-state-change hover:border-near-black h-full">
      <a
        href={`/${d.category}/${d.slug}`}
        className="block aspect-[4/3] w-full overflow-hidden bg-light-surface-container relative"
      >
        <ArchivalImage
          src={d.image}
          alt={d.imageAlt}
          plateKicker={cat ? `${cat.num} · ${cat.name}` : d.category}
          plateTitle={d.title}
          plateLocation={locText}
          plateStatus={d.verificationStatus}
          className="w-full h-full object-cover transition-transform duration-image-hover group-hover:scale-[1.03]"
        />
      </a>
      <div className="p-gutter-lg flex flex-col gap-gutter-sm flex-1 justify-between">
        <div>
          <div className="flex items-center justify-between gap-gutter-xs mb-gutter-xs">
            <span className="font-label text-label-sm uppercase text-deep-burgundy truncate">
              {cat ? `${cat.num} · ${cat.name}` : d.category}
            </span>
            <span className="font-label text-label-sm uppercase text-olive-ink shrink-0">
              {locText}
            </span>
          </div>
          <h3 className="font-headline text-headline-sm text-near-black mb-gutter-xs">
            <a
              href={`/${d.category}/${d.slug}`}
              className="hover:text-deep-burgundy transition-colors duration-state-change"
            >
              {d.title}
            </a>
          </h3>
          <p className="font-body text-body-md text-light-on-surface-variant line-clamp-2">
            {d.shortIntro}
          </p>
        </div>
        <div className="pt-gutter-md mt-gutter-sm border-t border-soft-warm-grey flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-sm text-olive-ink truncate">
              {d.timeRequired} · {d.budgetRange}
            </span>
            <span className="font-label text-label-sm text-olive-ink/80 truncate">
              {d.verificationStatus}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onToggleSave('discovery', d.id, d.title)}
            aria-label={saved ? 'Remove from saved' : 'Save discovery'}
            className={`inline-flex items-center justify-center w-9 h-9 border shrink-0 transition-colors duration-state-change cursor-pointer ${
              saved
                ? 'border-deep-burgundy bg-deep-burgundy text-warm-ivory'
                : 'border-soft-warm-grey bg-light-surface text-near-black hover:border-deep-burgundy'
            }`}
          >
            <Bookmark
              className="w-[17px] h-[17px]"
              fill={saved ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </article>
  );
}

interface TripCardProps {
  trip: Trip;
  saved: boolean;
  inCompare: boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
  onToggleCompare: (id: string) => void;
}

export function TripCard({
  trip: t,
  saved,
  inCompare,
  onToggleSave,
  onToggleCompare,
}: TripCardProps) {
  return (
    <article className="flex flex-col border border-soft-warm-grey bg-ivory-elevated rounded-none overflow-hidden h-full">
      <a
        href={`/trips/${t.slug}`}
        className="block aspect-[16/10] w-full overflow-hidden bg-light-surface-container"
      >
        <ArchivalImage
          src={t.image}
          alt={t.imageAlt}
          plateKicker={`${t.tripCategory} · ${t.days}D/${t.nights}N`}
          plateTitle={t.title}
          plateLocation={`${t.destination}, ${t.state}`}
          plateStatus={t.verificationStatus}
          className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-image-hover"
        />
      </a>
      <div className="p-gutter-lg flex flex-col gap-gutter-sm flex-1 justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-gutter-xs mb-gutter-xs">
            <span className="font-label text-label-sm uppercase text-deep-burgundy">
              {t.tripCategory} · {t.days}D / {t.nights}N
            </span>
            <span className="font-label text-label-sm uppercase text-olive-ink">
              From {t.departureCity}
            </span>
          </div>
          <h3 className="font-headline text-headline-sm text-near-black mb-gutter-xs">
            <a href={`/trips/${t.slug}`} className="hover:text-deep-burgundy">
              {t.title}
            </a>
          </h3>
          <p className="font-body text-body-sm text-olive-ink mb-gutter-sm">{t.organiserName}</p>
          <p className="font-body text-body-md text-light-on-surface-variant">{t.editorialNote}</p>
        </div>
        <div className="pt-gutter-md border-t border-soft-warm-grey flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-2 text-body-sm">
            <span className="font-label text-label-sm uppercase text-olive-ink">
              {t.verificationStatus}
            </span>
            <span className="font-body text-body-sm text-near-black font-bold text-right">
              {t.pricePerPerson}
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <a
              href={`/trips/${t.slug}`}
              className="px-gutter-md py-2 bg-deep-burgundy text-warm-ivory font-label text-label-sm uppercase tracking-widest hover:bg-near-black transition-colors duration-state-change whitespace-nowrap"
            >
              View Itinerary
            </a>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => onToggleCompare(t.id)}
                className={`px-3 py-2 border font-label text-label-sm uppercase whitespace-nowrap cursor-pointer ${
                  inCompare
                    ? 'border-near-black bg-near-black text-warm-ivory'
                    : 'border-soft-warm-grey text-olive-ink hover:border-near-black'
                }`}
              >
                {inCompare ? 'Comparing' : 'Compare'}
              </button>
              <button
                type="button"
                onClick={() => onToggleSave('trip', t.id, t.title)}
                aria-label={saved ? 'Remove trip from saved' : 'Save trip'}
                className={`w-9 h-9 border flex items-center justify-center cursor-pointer ${
                  saved
                    ? 'border-deep-burgundy bg-deep-burgundy text-warm-ivory'
                    : 'border-soft-warm-grey text-near-black hover:border-deep-burgundy'
                }`}
              >
                <Bookmark
                  className="w-[17px] h-[17px]"
                  fill={saved ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
