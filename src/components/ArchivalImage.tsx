import { useState } from 'react';
import { Compass } from 'lucide-react';

interface ArchivalImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function ArchivalImage({ src, alt, className = '', loading = 'lazy' }: ArchivalImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-light-surface-container via-ivory-elevated to-soft-warm-grey/70 text-olive-ink p-4 text-center select-none ${className}`}
      >
        <Compass className="w-6 h-6 text-deep-burgundy mb-2 opacity-70" aria-hidden="true" />
        <span className="font-headline text-body-sm text-near-black line-clamp-2 max-w-[20ch]">
          {alt}
        </span>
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
