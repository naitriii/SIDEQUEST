import { useState } from 'react';
import { Compass } from 'lucide-react';

interface ArchivalImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  /** Optional editorial archival plate copy shown honestly when no verified photo URL is stored */
  plateKicker?: string;
  plateTitle?: string;
  plateLocation?: string;
  plateStatus?: string;
}

export function ArchivalImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  plateKicker,
  plateTitle,
  plateLocation,
  plateStatus,
}: ArchivalImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex flex-col justify-between bg-gradient-to-br from-ivory-elevated via-light-surface-container to-soft-warm-grey/55 text-near-black p-4 select-none ${className}`}
      >
        <div className="border border-soft-warm-grey/90 w-full h-full flex flex-col justify-between p-3">
          <div className="flex items-start justify-between gap-2">
            <span className="font-label text-[10px] tracking-[0.14em] uppercase text-deep-burgundy truncate">
              {plateKicker || 'Archival Record'}
            </span>
            <Compass
              className="w-4 h-4 text-olive-ink/60 shrink-0"
              aria-hidden="true"
            />
          </div>

          <div className="my-auto py-2">
            <span className="block font-headline text-headline-sm leading-snug text-near-black line-clamp-3 text-balance">
              {plateTitle || alt}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-soft-warm-grey/80">
            <span className="font-label text-[10px] tracking-[0.1em] uppercase text-olive-ink truncate">
              {plateLocation || 'Archival Plate'}
            </span>
            <span className="font-label text-[10px] tracking-[0.08em] uppercase text-olive-ink/75 shrink-0">
              {plateStatus || 'No photo verified'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
