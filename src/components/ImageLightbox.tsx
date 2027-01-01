import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface LightboxState {
  src: string;
  alt: string;
}

interface ImageLightboxContextValue {
  openLightbox: (image: LightboxState) => void;
  closeLightbox: () => void;
}

const ImageLightboxContext = createContext<ImageLightboxContextValue | null>(null);

export function useImageLightbox(): ImageLightboxContextValue | null {
  return useContext(ImageLightboxContext);
}

export function ImageLightboxProvider({ children }: { children: React.ReactNode }) {
  const [activeImage, setActiveImage] = useState<LightboxState | null>(null);

  const openLightbox = useCallback((image: LightboxState) => {
    setActiveImage(image);
  }, []);

  const closeLightbox = useCallback(() => {
    setActiveImage(null);
  }, []);

  useEffect(() => {
    if (!activeImage) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeLightbox();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeImage, closeLightbox]);

  return (
    <ImageLightboxContext.Provider value={{ openLightbox, closeLightbox }}>
      {children}
      {activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeImage.alt || 'Enlarged image preview'}
          onClick={closeLightbox}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0B1F19]/95 p-4 backdrop-blur-sm sm:p-8"
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Close enlarged image"
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#F7F4ED]/25 bg-[#123C32]/85 text-[#F7F4ED] transition-colors hover:border-[#C6A66B] hover:text-[#C6A66B] sm:right-6 sm:top-6"
          >
            <X className="h-5 w-5" />
          </button>

          <img
            src={activeImage.src}
            alt={activeImage.alt}
            onClick={(e) => e.stopPropagation()}
            referrerPolicy="no-referrer"
            className="max-h-[82vh] max-w-[94vw] rounded-sm object-contain shadow-2xl"
          />

          {activeImage.alt && (
            <p className="mt-4 max-w-2xl text-center text-xs tracking-wide text-[#F7F4ED]/85 sm:text-sm">
              {activeImage.alt}
            </p>
          )}
        </div>
      )}
    </ImageLightboxContext.Provider>
  );
}
