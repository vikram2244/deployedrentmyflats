import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { SafeImage } from './SafeImage';

interface ImageLightboxProps {
  images: string[];
  index: number | null;
  title?: string;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function ImageLightbox({
  images,
  index,
  title = 'Photo preview',
  onClose,
  onChangeIndex,
}: ImageLightboxProps) {
  const isOpen = index !== null && index >= 0 && index < images.length;

  useEffect(() => {
    if (!isOpen || index === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && images.length > 1) {
        onChangeIndex((index + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        onChangeIndex((index - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, index, images.length, onClose, onChangeIndex]);

  if (!isOpen || index === null) return null;

  const currentSrc = images[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} (${index + 1} of ${images.length})`}
      className="fixed inset-0 z-50 bg-[#0E1B2A]/90 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full flex items-center justify-between gap-3 mb-3 text-white">
          <p className="text-xs sm:text-sm font-medium truncate">
            {title}{' '}
            <span className="text-white/70 tabular-nums">
              · {index + 1} / {images.length}
            </span>
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo preview"
            className="w-9 h-9 rounded-[4px] bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative w-full bg-[#0A131E] rounded-[4px] overflow-hidden border border-white/15 flex items-center justify-center max-h-[78vh]">
          <SafeImage
            src={currentSrc}
            alt={`${title} — photo ${index + 1}`}
            className="max-h-[78vh] w-auto max-w-full object-contain"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onChangeIndex((index - 1 + images.length) % images.length)}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[4px] bg-[#0E1B2A]/80 hover:bg-[#0E1B2A] text-white border border-white/20 inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((index + 1) % images.length)}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[4px] bg-[#0E1B2A]/80 hover:bg-[#0E1B2A] text-white border border-white/20 inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {images.length > 1 && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto max-w-full pb-1">
            {images.map((src, i) => (
              <button
                key={`${src}-${i}`}
                type="button"
                onClick={() => onChangeIndex(i)}
                aria-label={`View photo ${i + 1}`}
                className={`w-14 h-11 rounded-[4px] overflow-hidden border-2 shrink-0 cursor-pointer transition-opacity ${
                  i === index ? 'border-white opacity-100' : 'border-transparent opacity-60 hover:opacity-90'
                }`}
              >
                <SafeImage src={src} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
