import { CATEGORIES, DISCOVERIES, MICRO_QUESTS } from '../data/content';
import type { CompassMood } from '../types';
import { ArchivalImage } from './ArchivalImage';

interface CuriosityCompassProps {
  mood: CompassMood;
  angle: number;
  pickId: string;
  microIndex: number;
  onSpin: (moodOverride?: CompassMood) => void;
  onNextMicroQuest: () => void;
}

const MOODS: CompassMood[] = ['Tactile', 'Hidden', 'Nocturnal', 'Digital'];

export function CuriosityCompass({
  mood,
  angle,
  pickId,
  microIndex,
  onSpin,
  onNextMicroQuest,
}: CuriosityCompassProps) {
  const pick = DISCOVERIES.find((d) => d.id === pickId) || DISCOVERIES[0];
  const cat = CATEGORIES.find((c) => c.id === pick.category);
  const mq = MICRO_QUESTS[microIndex] || MICRO_QUESTS[0];

  return (
    <section className="bg-light-surface py-section-sm lg:py-section-lg border-b border-soft-warm-grey">
      <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
          {/* Left: Interactive Compass Dial */}
          <div className="lg:col-span-5 border border-near-black bg-ivory-elevated p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div>
              <span className="font-label text-label-sm uppercase text-deep-burgundy">
                Serendipity Engine
              </span>
              <h2 className="font-headline text-headline-lg text-near-black mt-1 mb-2">
                The Curiosity Compass
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Choose a cardinal mood and spin for an unalgorithmic recommendation plus a 2-minute
                micro-quest you can do right now.
              </p>
            </div>

            <div className="flex flex-col items-center gap-gutter-md py-gutter-sm">
              <div className="relative w-44 h-44 rounded-full border border-near-black bg-light-surface flex items-center justify-center">
                <span className="absolute top-2 font-label text-label-sm uppercase text-olive-ink">
                  N · Tactile
                </span>
                <span className="absolute right-2 font-label text-label-sm uppercase text-olive-ink">
                  E · Hidden
                </span>
                <span className="absolute bottom-2 font-label text-label-sm uppercase text-olive-ink">
                  S · Night
                </span>
                <span className="absolute left-2 font-label text-label-sm uppercase text-olive-ink">
                  W · Digital
                </span>
                <div className="w-24 h-24 rounded-full border border-soft-warm-grey flex items-center justify-center">
                  <div
                    style={{
                      transform: `rotate(${angle}deg)`,
                      transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="w-1 h-16 relative flex flex-col items-center justify-between"
                  >
                    <span className="w-2.5 h-2.5 bg-deep-burgundy rotate-45 -mt-1" />
                    <span className="w-1.5 h-1.5 bg-near-black rounded-full" />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-gutter-xs">
                {MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onSpin(m)}
                    className={`px-3 py-1.5 border font-label text-label-sm uppercase transition-colors duration-state-change cursor-pointer ${
                      mood === m
                        ? 'border-deep-burgundy bg-deep-burgundy text-warm-ivory'
                        : 'border-soft-warm-grey bg-light-surface text-near-black hover:border-near-black'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSpin()}
              className="w-full py-3 bg-near-black text-warm-ivory font-label text-label-lg uppercase tracking-widest hover:bg-deep-burgundy transition-colors duration-state-change cursor-pointer"
            >
              Spin the Compass
            </button>
          </div>

          {/* Right: Dealt Discovery + 2-Minute Micro-Quest */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-gutter-lg">
            <article className="border border-soft-warm-grey bg-ivory-elevated grid grid-cols-1 md:grid-cols-12 overflow-hidden flex-1">
              <div className="md:col-span-5 bg-light-surface-container">
                <ArchivalImage
                  src={pick.image}
                  alt={pick.imageAlt}
                  className="w-full h-full min-h-[220px] object-cover"
                  plateKicker={cat ? `${cat.num} · ${cat.name}` : pick.category}
                  plateTitle={pick.title}
                  plateLocation={pick.isOnline ? 'Online · Global' : `${pick.city}, ${pick.country}`}
                  plateStatus={pick.verificationStatus}
                />
              </div>
              <div className="md:col-span-7 p-gutter-lg flex flex-col justify-between gap-gutter-md">
                <div>
                  <span className="font-label text-label-sm uppercase text-deep-burgundy">
                    {cat ? `${cat.num} · ${cat.name}` : pick.category} ·{' '}
                    {pick.isOnline ? 'Online' : pick.city}
                  </span>
                  <h3 className="font-headline text-headline-md text-near-black mt-1 mb-2">
                    {pick.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {pick.shortIntro}
                  </p>
                </div>
                <div className="pt-gutter-md border-t border-soft-warm-grey flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-sm text-olive-ink">
                    {pick.timeRequired} · {pick.budgetRange}
                  </span>
                  <a
                    href={`/${pick.category}/${pick.slug}`}
                    className="px-gutter-md py-2 bg-deep-burgundy text-warm-ivory font-label text-label-sm uppercase tracking-widest hover:bg-near-black transition-colors duration-state-change whitespace-nowrap"
                  >
                    Open Dossier →
                  </a>
                </div>
              </div>
            </article>

            <div className="border border-near-black bg-dark-surface text-warm-ivory p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
              <div>
                <span className="font-label text-label-sm uppercase text-soft-warm-grey">
                  2-Minute Micro-Quest · {mq.mood}
                </span>
                <p className="font-body text-body-md text-warm-ivory mt-1">{mq.prompt}</p>
              </div>
              <button
                type="button"
                onClick={onNextMicroQuest}
                className="shrink-0 px-gutter-md py-2 border border-soft-warm-grey/40 font-label text-label-sm uppercase text-warm-ivory hover:border-warm-ivory whitespace-nowrap cursor-pointer"
              >
                New Prompt
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
