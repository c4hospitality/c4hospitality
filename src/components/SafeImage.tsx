import React, { useState } from 'react';
import { Mountain } from 'lucide-react';
import { isSafeHttpUrl } from '../utils/hospitality';
import { useImageLightbox } from './ImageLightbox';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  expandable?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
  fetchPriority = 'auto',
  expandable = true,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const lightbox = useImageLightbox();
  const validSrc = isSafeHttpUrl(src) ? src : undefined;
  const canExpand = Boolean(expandable && lightbox && validSrc && !failed);

  if (!validSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#182B52] text-[#D4B569] ${className}`}
      >
        <Mountain className="h-8 w-8 opacity-80" strokeWidth={1.25} />
        {fallbackTitle && (
          <span className="mt-2 font-serif-display text-lg tracking-wide text-[#F7F4ED]/90">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  const handleClick = (event: React.MouseEvent<HTMLImageElement>) => {
    if (!canExpand || !lightbox || !validSrc) return;
    event.preventDefault();
    event.stopPropagation();
    lightbox.openLightbox({ src: validSrc, alt });
  };

  return (
    <img
      src={validSrc}
      alt={alt}
      loading={loading}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      onClick={canExpand ? handleClick : undefined}
      title={canExpand ? 'Click to enlarge' : undefined}
      className={`${className}${canExpand ? ' cursor-zoom-in' : ''}`}
    />
  );
}
