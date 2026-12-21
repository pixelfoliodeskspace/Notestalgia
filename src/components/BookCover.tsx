import { useState, type CSSProperties } from 'react';

interface BookCoverProps {
  src: string;
  thumbSrc?: string;
  title: string;
  coverColor?: string;
  eager?: boolean;
  sizes?: string;
  className?: string;
}

/**
 * CLS-free, ultra-fast responsive WebP cover frame:
 * - Explicit width/height + aspect-ratio 3/4 prevents layout shift.
 * - Instant pastel/neutral background tint renders before decode.
 * - Uses srcset (400w / 800w) when coverThumb is provided.
 * - First row loads eagerly with fetchPriority="high"; lower rows lazy-load.
 */
export function BookCover({
  src,
  thumbSrc,
  title,
  coverColor = '#F5F5F7',
  eager = false,
  sizes = '(max-width: 640px) 44vw, (max-width: 1024px) 28vw, 240px',
  className = '',
}: BookCoverProps) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  const hasValidSrc = Boolean(src && src.trim()) && !errored;
  const preferredSrc = !eager && thumbSrc ? thumbSrc : src;
  const srcSet =
    thumbSrc && src && !src.startsWith('data:') && thumbSrc !== src
      ? `${thumbSrc} 400w, ${src} 800w`
      : undefined;

  const frameStyle = { '--cover-bg': coverColor } as CSSProperties;

  return (
    <div className={`book-cover-frame ${className}`} style={frameStyle}>
      {hasValidSrc ? (
        <img
          src={preferredSrc}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={title}
          width={400}
          height={533}
          loading={eager ? 'eager' : 'lazy'}
          decoding={eager ? 'sync' : 'async'}
          fetchPriority={eager ? 'high' : 'auto'}
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          className={`book-cover-img ${eager ? 'eager' : ''} ${loaded ? 'loaded' : ''}`}
        />
      ) : (
        <div className="book-cover-fallback" aria-label={title}>
          <div className="book-cover-fallback-inner">
            <span className="eyebrow" style={{ fontSize: '0.58rem' }}>
              Edition
            </span>
            <span className="book-cover-fallback-title">{title}</span>
            <span className="book-cover-fallback-mark">notestalgia.</span>
          </div>
        </div>
      )}
    </div>
  );
}
