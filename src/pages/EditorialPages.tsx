import { useEffect, useState } from 'react';
import { ArchivalImage } from '../components/ArchivalImage';
import { DiscoveryCard } from '../components/Cards';
import { COLLECTIONS, DISCOVERIES, JOURNAL } from '../data/content';
import type { SavedItemType } from '../types';
import { slugify } from '../utils/geo';

function journalIsoDate(label: string): string {
  if (/december\s+2026/i.test(label)) return '2026-12-01';
  if (/november\s+2026/i.test(label)) return '2026-11-15';
  return '2026-12-20';
}

interface CollectionsPageProps {
  view: 'grid' | 'index';
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
  onSetView: (view: 'grid' | 'index') => void;
}

export function CollectionsPage({
  view,
  isSaved,
  onToggleSave,
  onSetView,
}: CollectionsPageProps) {
  const isIndex = view === 'index';

  return (
    <section className="bg-light-surface py-section-sm sq-anim-stamp">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
        <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-olive-ink mb-gutter-md">
          <a href="/" className="hover:text-deep-burgundy">
            Home
          </a>{' '}
          / <span className="text-near-black">Collections</span>
        </nav>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl pb-gutter-lg border-b border-soft-warm-grey">
          <div>
            <span className="font-label text-label-sm uppercase text-deep-burgundy">
              Curated Lists · {COLLECTIONS.length} Editions
            </span>
            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-near-black mt-1">
              Collections
            </h1>
          </div>
          <div className="inline-flex border border-near-black bg-ivory-elevated self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onSetView('grid')}
              className={`px-gutter-md py-2 font-label text-label-sm uppercase cursor-pointer whitespace-nowrap ${
                !isIndex
                  ? 'bg-near-black text-warm-ivory'
                  : 'text-near-black hover:bg-light-surface-container'
              }`}
            >
              Editorial Grid
            </button>
            <button
              type="button"
              onClick={() => onSetView('index')}
              className={`px-gutter-md py-2 font-label text-label-sm uppercase cursor-pointer whitespace-nowrap ${
                isIndex
                  ? 'bg-near-black text-warm-ivory'
                  : 'text-near-black hover:bg-light-surface-container'
              }`}
            >
              Archive Index
            </button>
          </div>
        </div>

        {isIndex ? (
          <div className="border-t border-near-black divide-y divide-soft-warm-grey">
            {COLLECTIONS.map((c, idx) => (
              <a
                key={c.id}
                href={`/collections/${slugify(c.title)}`}
                className="group py-gutter-md grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-center hover:bg-ivory-elevated px-2 transition-colors duration-state-change"
              >
                <span className="md:col-span-1 font-label text-label-sm text-olive-ink tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="md:col-span-4 font-headline text-headline-sm text-near-black group-hover:text-deep-burgundy">
                  {c.title}
                </span>
                <span className="md:col-span-5 font-body text-body-sm text-light-on-surface-variant">
                  {c.subtitle}
                </span>
                <span className="md:col-span-2 text-left md:text-right font-label text-label-sm uppercase text-deep-burgundy whitespace-nowrap">
                  {c.discoveryIds.length} Entries →
                </span>
              </a>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            {COLLECTIONS.map((c) => {
              const saved = isSaved('collection', c.id);
              const items = c.discoveryIds
                .map((id) => DISCOVERIES.find((d) => d.id === id))
                .filter((x): x is NonNullable<typeof x> => Boolean(x));
              const colSlug = slugify(c.title);

              return (
                <article
                  key={c.id}
                  className="border border-soft-warm-grey bg-ivory-elevated p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-near-black transition-colors duration-state-change"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-label text-label-sm uppercase text-olive-ink tabular-nums">
                        {items.length} Discoveries
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleSave('collection', c.id, c.title)}
                        className={`font-label text-label-sm uppercase cursor-pointer ${
                          saved
                            ? 'text-deep-burgundy font-bold'
                            : 'text-olive-ink hover:text-near-black'
                        }`}
                      >
                        {saved ? 'Saved ★' : 'Save Collection'}
                      </button>
                    </div>
                    <h2 className="font-headline text-headline-md text-near-black mb-1">
                      <a href={`/collections/${colSlug}`} className="hover:text-deep-burgundy">
                        {c.title}
                      </a>
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-md">
                      {c.subtitle}
                    </p>
                    <ul className="divide-y divide-soft-warm-grey border-t border-soft-warm-grey">
                      {items.map((d) => (
                        <li key={d.id} className="py-2 flex items-center justify-between gap-2">
                          <a
                            href={`/${d.category}/${d.slug}`}
                            className="font-body text-body-sm text-near-black hover:text-deep-burgundy"
                          >
                            {d.title}
                          </a>
                          <span className="font-label text-label-sm text-olive-ink shrink-0">
                            {d.isOnline ? 'Online' : d.city}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-gutter-sm border-t border-soft-warm-grey">
                    <a
                      href={`/collections/${colSlug}`}
                      className="font-label text-label-sm uppercase text-deep-burgundy hover:underline"
                    >
                      Open Full Collection →
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

interface CollectionDetailPageProps {
  slug: string;
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
  view: 'grid' | 'index';
  onSetView: (view: 'grid' | 'index') => void;
}

export function CollectionDetailPage({
  slug,
  isSaved,
  onToggleSave,
  view,
  onSetView,
}: CollectionDetailPageProps) {
  const c = COLLECTIONS.find((item) => slugify(item.title) === slug || item.id === slug);
  if (!c) {
    return (
      <CollectionsPage
        view={view}
        isSaved={isSaved}
        onToggleSave={onToggleSave}
        onSetView={onSetView}
      />
    );
  }

  const items = c.discoveryIds
    .map((id) => DISCOVERIES.find((d) => d.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const saved = isSaved('collection', c.id);

  return (
    <div className="sq-anim-stamp">
      <section className="bg-dark-surface text-warm-ivory py-section-sm border-b border-charcoal-elevated">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-soft-warm-grey mb-gutter-md">
            <a href="/" className="hover:text-warm-ivory">
              Home
            </a>{' '}
            /{' '}
            <a href="/collections" className="hover:text-warm-ivory">
              Collections
            </a>{' '}
            / <span className="text-warm-ivory">{c.title}</span>
          </nav>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm uppercase text-soft-warm-grey">
                Curated Edition · {items.length} Entries
              </span>
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-warm-ivory mt-1 mb-2">
                {c.title}
              </h1>
              <p className="font-body text-body-lg text-dark-on-surface-variant max-w-2xl">
                {c.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleSave('collection', c.id, c.title)}
              className={`shrink-0 px-gutter-lg py-2.5 border border-warm-ivory font-label text-label-sm uppercase cursor-pointer whitespace-nowrap ${
                saved
                  ? 'bg-warm-ivory text-near-black'
                  : 'text-warm-ivory hover:bg-warm-ivory hover:text-near-black'
              }`}
            >
              {saved ? 'Saved Collection ★' : 'Save Collection'}
            </button>
          </div>
        </div>
      </section>
      <section className="bg-light-surface py-section-sm">
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {items.map((d) => (
              <DiscoveryCard
                key={d.id}
                discovery={d}
                saved={isSaved('discovery', d.id)}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
          <div className="mt-section-sm pt-gutter-xl border-t border-near-black">
            <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-md">
              More Curated Collections
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-gutter-lg gap-y-2">
              {COLLECTIONS.filter((other) => other.id !== c.id).slice(0, 6).map((other) => (
                <li key={other.id}>
                  <a
                    href={`/collections/${slugify(other.title)}`}
                    className="font-body text-body-sm text-near-black hover:text-deep-burgundy hover:underline"
                  >
                    {other.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

export function JournalPage() {
  return (
    <section className="bg-light-surface py-section-sm sq-anim-manuscript">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
        <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-olive-ink mb-gutter-md">
          <a href="/" className="hover:text-deep-burgundy">
            Home
          </a>{' '}
          / <span className="text-near-black">Journal</span>
        </nav>
        <span className="font-label text-label-sm uppercase text-deep-burgundy">
          Editorial Publication
        </span>
        <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-near-black mt-1 mb-gutter-xl">
          The SIDEQUEST Journal
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {JOURNAL.map((j) => (
            <article
              key={j.id}
              className="border border-soft-warm-grey bg-ivory-elevated flex flex-col overflow-hidden"
            >
              <a href={`/journal/${j.slug}`} className="aspect-[16/10] overflow-hidden bg-light-surface-container">
                <ArchivalImage
                  src={j.image}
                  alt={j.imageAlt}
                  className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-image-hover"
                />
              </a>
              <div className="p-gutter-lg flex flex-col gap-gutter-sm flex-1 justify-between">
                <div>
                  <span className="font-label text-label-sm uppercase text-olive-ink">
                    {j.category} · <time dateTime={journalIsoDate(j.date)}>{j.date}</time> · {j.readTime}
                  </span>
                  <h2 className="font-headline text-headline-sm text-near-black mt-1 mb-2">
                    <a href={`/journal/${j.slug}`} className="hover:text-deep-burgundy">
                      {j.title}
                    </a>
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {j.excerpt}
                  </p>
                </div>
                <a
                  href={`/journal/${j.slug}`}
                  className="font-label text-label-sm uppercase text-deep-burgundy hover:underline"
                >
                  Read Article →
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

interface JournalDetailPageProps {
  slug: string;
  isSaved: (type: SavedItemType, id: string) => boolean;
  onToggleSave: (type: SavedItemType, id: string, label: string) => void;
}

export function JournalDetailPage({
  slug,
  isSaved,
  onToggleSave,
}: JournalDetailPageProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
      setProgress(pct);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [slug]);

  const j = JOURNAL.find((x) => x.slug === slug);
  if (!j) {
    return (
      <section className="bg-light-surface py-section-lg text-center">
        <h1 className="font-headline text-headline-lg text-near-black mb-4">Article not found</h1>
        <a
          href="/journal"
          className="inline-block px-gutter-lg py-3 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase"
        >
          Back to Journal
        </a>
      </section>
    );
  }

  const saved = isSaved('journal', j.id);
  const rel = j.relatedDiscoveryIds
    .map((id) => DISCOVERIES.find((d) => d.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-soft-warm-grey/40 pointer-events-none">
        <div
          style={{ width: `${progress}%` }}
          className="h-full bg-deep-burgundy transition-[width] duration-75"
        />
      </div>
      <article className="bg-light-surface py-section-sm sq-anim-manuscript">
        <div className="max-w-[900px] mx-auto px-gutter-md">
          <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase text-olive-ink mb-gutter-lg">
            <a href="/" className="hover:text-deep-burgundy">
              Home
            </a>{' '}
            /{' '}
            <a href="/journal" className="hover:text-deep-burgundy">
              Journal
            </a>{' '}
            / <span className="text-near-black">{j.title}</span>
          </nav>
          <span className="font-label text-label-sm uppercase text-deep-burgundy">
            {j.category} · <time dateTime={journalIsoDate(j.date)}>{j.date}</time> · {j.readTime}
          </span>
          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-near-black mt-2 mb-gutter-lg">
            {j.title}
          </h1>
          <div className="aspect-[16/9] border border-soft-warm-grey overflow-hidden bg-light-surface-container mb-gutter-xl">
            <ArchivalImage
              src={j.image}
              alt={j.imageAlt}
              className="w-full h-full object-cover"
              loading="eager"
            />
          </div>
          <div className="space-y-gutter-lg max-w-prose">
            {j.sections.map((s, idx) => (
              <div key={idx}>
                {s.h2 && (
                  <h2 className="font-headline text-headline-md text-near-black mb-2">{s.h2}</h2>
                )}
                {s.h3 && (
                  <h3 className="font-title text-title-md text-deep-burgundy mb-1">{s.h3}</h3>
                )}
                <p
                  className={`font-body text-body-lg text-light-on-surface-variant text-pretty ${
                    idx === 0 ? 'sq-dropcap' : ''
                  }`}
                >
                  {s.body}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-gutter-xl pt-gutter-lg border-t border-soft-warm-grey flex flex-wrap items-center justify-between gap-gutter-md">
            <button
              type="button"
              onClick={() => onToggleSave('journal', j.id, j.title)}
              className="px-gutter-lg py-2.5 border border-near-black font-label text-label-sm uppercase cursor-pointer"
            >
              {saved ? 'Saved Article' : 'Save Article'}
            </button>
            <a
              href="/journal"
              className="font-label text-label-sm uppercase text-deep-burgundy hover:underline"
            >
              Back to Journal →
            </a>
          </div>
          {rel.length > 0 && (
            <div className="mt-section-sm pt-section-sm border-t border-soft-warm-grey">
              <h2 className="font-headline text-headline-md text-near-black mb-gutter-lg">
                Mentioned Discoveries
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
                {rel.map((d) => (
                  <DiscoveryCard
                    key={d.id}
                    discovery={d}
                    saved={isSaved('discovery', d.id)}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            </div>
          )}
          <div className="mt-section-sm pt-gutter-xl border-t border-near-black">
            <h2 className="font-label text-label-sm uppercase text-deep-burgundy mb-gutter-md">
              Continue Reading
            </h2>
            <ul className="space-y-2">
              {JOURNAL.filter((other) => other.id !== j.id).map((other) => (
                <li key={other.id}>
                  <a
                    href={`/journal/${other.slug}`}
                    className="font-headline text-headline-sm text-near-black hover:text-deep-burgundy hover:underline"
                  >
                    {other.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </article>
    </>
  );
}
