import React, { useState } from 'react';
import { Mountain } from 'lucide-react';
import { isSafeHttpUrl } from '../utils/hospitality';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
  fetchPriority = 'auto',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = isSafeHttpUrl(src) ? src : undefined;

  if (!validSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#174D3F] text-[#C6A66B] ${className}`}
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

  return (
    <img
      src={validSrc}
      alt={alt}
      loading={loading}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
