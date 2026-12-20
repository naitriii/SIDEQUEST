import { Shuffle } from 'lucide-react';
import { DISCOVERIES } from '../data/content';
import type { GeneratorState, UserLocation } from '../types';

interface SidequestGeneratorProps {
  generator: GeneratorState;
  location: UserLocation;
  onUpdateField: <K extends keyof Omit<GeneratorState, 'results'>>(
    key: K,
    value: GeneratorState[K]
  ) => void;
  onGenerate: (shuffle: boolean) => void;
}

export function SidequestGenerator({
  generator,
  location,
  onUpdateField,
  onGenerate,
}: SidequestGeneratorProps) {
  return (
    <div
      id="sidequest-generator"
      className="lg:col-span-7 bg-dark-surface text-warm-ivory border border-near-black p-gutter-lg lg:p-gutter-xl"
    >
      <div className="flex items-center justify-between pb-gutter-md mb-gutter-md border-b border-charcoal-elevated">
        <span className="font-label text-label-sm uppercase text-soft-warm-grey">
          The Sidequest Generator
        </span>
        <span className="font-label text-label-sm uppercase text-warm-ivory">
          {DISCOVERIES.length} Real Entries
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <div>
          <label
            htmlFor="gen-where"
            className="block font-label text-label-sm uppercase text-soft-warm-grey mb-1.5"
          >
            1. Where are you?
          </label>
          <select
            id="gen-where"
            value={generator.where}
            onChange={(e) => onUpdateField('where', e.target.value)}
            className="w-full bg-charcoal-elevated border border-soft-warm-grey/30 text-warm-ivory font-body text-body-sm px-3 py-2 focus:border-warm-ivory focus:outline-none"
          >
            <option value="saved">
              Saved ({location.isGlobal ? 'Global' : location.city})
            </option>
            <option value="anywhere">Anywhere in the world</option>
            <option value="online">Online</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="gen-mood"
            className="block font-label text-label-sm uppercase text-soft-warm-grey mb-1.5"
          >
            2. What&apos;s your mood?
          </label>
          <select
            id="gen-mood"
            value={generator.mood}
            onChange={(e) => onUpdateField('mood', e.target.value)}
            className="w-full bg-charcoal-elevated border border-soft-warm-grey/30 text-warm-ivory font-body text-body-sm px-3 py-2 focus:border-warm-ivory focus:outline-none"
          >
            {[
              'Curious',
              'Adventurous',
              'Creative',
              'Relaxed',
              'Social',
              'Spontaneous',
              'Looking for something unusual',
            ].map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="gen-time"
            className="block font-label text-label-sm uppercase text-soft-warm-grey mb-1.5"
          >
            3. How much time?
          </label>
          <select
            id="gen-time"
            value={generator.time}
            onChange={(e) => onUpdateField('time', e.target.value)}
            className="w-full bg-charcoal-elevated border border-soft-warm-grey/30 text-warm-ivory font-body text-body-sm px-3 py-2 focus:border-warm-ivory focus:outline-none"
          >
            {['1-2 hours', 'Half a day', 'Full day', 'A weekend getaway', 'No time limit'].map(
              (t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              )
            )}
          </select>
        </div>

        <div>
          <label
            htmlFor="gen-budget"
            className="block font-label text-label-sm uppercase text-soft-warm-grey mb-1.5"
          >
            4. Budget?
          </label>
          <select
            id="gen-budget"
            value={generator.budget}
            onChange={(e) => onUpdateField('budget', e.target.value)}
            className="w-full bg-charcoal-elevated border border-soft-warm-grey/30 text-warm-ivory font-body text-body-sm px-3 py-2 focus:border-warm-ivory focus:outline-none"
          >
            <option value="free">Free</option>
            <option value="under-500">Low / Under ₹500</option>
            <option value="1000-2500">Moderate</option>
            <option value="flexible">Flexible</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="gen-who"
            className="block font-label text-label-sm uppercase text-soft-warm-grey mb-1.5"
          >
            5. Going with?
          </label>
          <select
            id="gen-who"
            value={generator.who}
            onChange={(e) => onUpdateField('who', e.target.value)}
            className="w-full bg-charcoal-elevated border border-soft-warm-grey/30 text-warm-ivory font-body text-body-sm px-3 py-2 focus:border-warm-ivory focus:outline-none"
          >
            {[
              'Just me',
              'Friends',
              'Partner',
              'Family',
              'Group',
              'Open to meeting people',
            ].map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="gen-kind"
            className="block font-label text-label-sm uppercase text-soft-warm-grey mb-1.5"
          >
            6. Kind of experience?
          </label>
          <select
            id="gen-kind"
            value={generator.kind}
            onChange={(e) => onUpdateField('kind', e.target.value)}
            className="w-full bg-charcoal-elevated border border-soft-warm-grey/30 text-warm-ivory font-body text-body-sm px-3 py-2 focus:border-warm-ivory focus:outline-none"
          >
            {[
              'Surprise me',
              'Creative',
              'Adventure',
              'Hidden places',
              'Hobbies',
              'Digital discoveries',
            ].map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-gutter-lg flex flex-wrap items-center gap-gutter-md">
        <button
          type="button"
          onClick={() => onGenerate(false)}
          className="px-gutter-lg py-2.5 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase tracking-widest hover:bg-warm-ivory hover:text-near-black transition-colors duration-state-change cursor-pointer"
        >
          Generate Sidequest
        </button>
        <button
          type="button"
          onClick={() => onGenerate(true)}
          className="px-gutter-lg py-2.5 border border-soft-warm-grey/40 text-warm-ivory font-label text-label-lg uppercase tracking-widest hover:border-warm-ivory transition-colors duration-state-change cursor-pointer inline-flex items-center gap-2"
        >
          <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Surprise Me</span>
        </button>
      </div>

      {generator.results && (
        <div className="mt-gutter-lg pt-gutter-lg border-t border-charcoal-elevated grid grid-cols-1 sm:grid-cols-3 gap-gutter-md sq-anim-unfold">
          {generator.results.map(({ d, reasons }) => (
            <a
              key={d.id}
              href={`/${d.category}/${d.slug}`}
              className="bg-charcoal-elevated border border-soft-warm-grey/25 p-gutter-md hover:border-warm-ivory transition-colors duration-state-change flex flex-col justify-between"
            >
              <div>
                <span className="font-label text-label-sm uppercase text-soft-warm-grey">
                  {d.isOnline ? 'Online' : d.city}
                </span>
                <h4 className="font-headline text-headline-sm text-warm-ivory mt-1">
                  {d.title}
                </h4>
                {reasons[0] && (
                  <p className="font-body text-body-sm text-dark-on-surface-variant mt-1">
                    {reasons[0]}
                  </p>
                )}
              </div>
              <span className="font-label text-label-sm text-soft-warm-grey block mt-2">
                {d.timeRequired} →
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
