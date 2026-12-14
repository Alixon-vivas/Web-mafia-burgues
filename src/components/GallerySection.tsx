import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GalleryItem } from '../types/mafia';
import { SafeImage } from './SafeImage';

interface GallerySectionProps {
  items: GalleryItem[];
}

export const GallerySection: React.FC<GallerySectionProps> = ({ items }) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (activeIndex === null) return;
      if (event.key === 'Escape') setActiveIndex(null);
      if (event.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      }
      if (event.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    };

    if (activeIndex !== null) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, items.length]);

  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  return (
    <section id="galeria" className="py-16 sm:py-24 border-b border-[#E5E5E5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-12">
          <p className="text-xs sm:text-sm font-medium text-[#A67B14] mb-2">
            Galería Visual
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141414] text-balance">
            De nuestra plancha a la mesa
          </h2>
          <p className="mt-3 text-[#525252] text-base">
            Texturas reales, ingredientes frescos y la atmósfera que da identidad a Mafia Burger.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-10 text-center">
            <p className="font-editorial text-lg text-[#141414]">Galería en preparación</p>
            <p className="text-sm text-[#525252] mt-1">
              Sube fotografías desde el panel de administración.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item, idx) => (
              <figure
                key={item.id}
                onClick={() => setActiveIndex(idx)}
                className="group cursor-pointer bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3EFE6]">
                  <SafeImage
                    src={item.image}
                    alt={item.caption}
                    fallbackTitle={item.category}
                    className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04] ${
                      item.imagePosition || ''
                    }`}
                  />
                </div>
                <figcaption className="px-5 py-4 flex flex-col gap-1">
                  <span className="text-xs font-medium text-[#A67B14]">{item.category}</span>
                  <span className="text-sm text-[#141414] leading-snug">{item.caption}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {activeItem && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#141414]/85 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Visor de galería"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-[#FFFFFF] rounded-xl overflow-hidden shadow-2xl border border-[#E5E5E5]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5E5E5]">
              <div className="text-xs text-[#525252] flex items-center gap-2">
                <span className="font-semibold text-[#A67B14]">{activeItem.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {activeIndex + 1} / {items.length}
                </span>
              </div>
              <button
                type="button"
                aria-label="Cerrar visor"
                onClick={() => setActiveIndex(null)}
                className="inline-flex items-center justify-center w-10 h-10 rounded-md text-[#141414] hover:bg-[#FAF9F6] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-[#141414] aspect-[16/10] max-h-[68vh] w-full flex items-center justify-center">
              <SafeImage
                src={activeItem.image}
                alt={activeItem.caption}
                className={`w-full h-full object-contain ${activeItem.imagePosition || ''}`}
              />

              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto anterior"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + items.length) % items.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#FAF9F6]/90 text-[#141414] flex items-center justify-center hover:bg-[#FFFFFF] transition-colors shadow"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Foto siguiente"
                    onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#FAF9F6]/90 text-[#141414] flex items-center justify-center hover:bg-[#FFFFFF] transition-colors shadow"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-6 py-4 bg-[#FFFFFF]">
              <p className="text-sm sm:text-base text-[#141414]">{activeItem.caption}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
