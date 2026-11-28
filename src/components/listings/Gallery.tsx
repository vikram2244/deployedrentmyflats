import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { SafeImage } from '../ui/SafeImage';

interface GalleryProps {
  images: string[];
  title: string;
}

export function Gallery({ images, title }: GalleryProps) {
  const validImages = images.length > 0 ? images : [''];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const prevImage = () =>
    setActiveIndex((prev) => (prev === 0 ? validImages.length - 1 : prev - 1));
  const nextImage = () =>
    setActiveIndex((prev) => (prev === validImages.length - 1 ? 0 : prev + 1));

  useEffect(() => {
    if (!lightboxOpen) return;
    closeBtnRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowLeft') prevImage();
      if (e.key === 'ArrowRight') nextImage();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
      triggerRef.current?.focus();
    };
  }, [lightboxOpen, validImages.length]);

  return (
    <div className="space-y-3">
      {/* Main 16:9 Viewer */}
      <div className="relative aspect-[16/9] w-full rounded-[4px] overflow-hidden bg-[var(--stone)]/40 border border-[var(--stone)]">
        <SafeImage
          src={validImages[activeIndex]}
          alt={`${title} — photograph ${activeIndex + 1} of ${validImages.length}`}
          className="w-full h-full object-cover"
          loading="eager"
        />

        {validImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous photograph"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[4px] bg-[#0E1B2A]/70 text-white hover:bg-[#0E1B2A] inline-flex items-center justify-center cursor-pointer no-print"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={nextImage}
              aria-label="Next photograph"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[4px] bg-[#0E1B2A]/70 text-white hover:bg-[#0E1B2A] inline-flex items-center justify-center cursor-pointer no-print"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </>
        )}

        <button
          ref={triggerRef}
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Open full-screen photo gallery"
          className="absolute bottom-3 right-3 h-9 px-3 rounded-[4px] bg-[#0E1B2A]/80 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#0E1B2A] cursor-pointer no-print"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="tabular-nums">
            {activeIndex + 1} / {validImages.length}
          </span>
        </button>
      </div>

      {/* 5-Thumbnail Strip */}
      {validImages.length > 1 && (
        <div className="grid grid-cols-5 gap-2.5 no-print" role="list" aria-label="Gallery thumbnails">
          {validImages.slice(0, 5).map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View photograph ${idx + 1}`}
              aria-current={idx === activeIndex ? 'true' : undefined}
              className={`relative aspect-[4/3] rounded-[4px] overflow-hidden border-2 cursor-pointer transition-all ${
                idx === activeIndex
                  ? 'border-[var(--accent)] opacity-100'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <SafeImage
                src={img}
                alt={`${title} thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Accessible Full-Screen Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} full-screen photo viewer`}
          className="fixed inset-0 z-50 bg-[#0E1B2A]/95 flex flex-col items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="w-full max-w-5xl flex items-center justify-between text-white mb-4">
            <p className="text-sm font-medium tabular-nums">
              {title} — {activeIndex + 1} of {validImages.length}
            </p>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close photo viewer"
              className="w-11 h-11 rounded-[4px] bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div
            className="relative w-full max-w-5xl aspect-[16/10] bg-black/40 rounded-[4px] overflow-hidden flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <SafeImage
              src={validImages[activeIndex]}
              alt={`${title} full-size photograph ${activeIndex + 1}`}
              className="w-full h-full object-contain"
              loading="eager"
            />
            {validImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  aria-label="Previous photograph"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-[4px] bg-[#0E1B2A]/80 text-white hover:bg-[#0E1B2A] inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  aria-label="Next photograph"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-[4px] bg-[#0E1B2A]/80 text-white hover:bg-[#0E1B2A] inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <p className="mt-3 text-xs text-white/70">Use Left / Right arrows to browse · Press Esc to close</p>
        </div>
      )}
    </div>
  );
}
