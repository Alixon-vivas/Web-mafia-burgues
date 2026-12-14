import React from 'react';
import { DEFAULT_IMAGES } from '../data/defaultConfig';
import { ResolvedWebConfig } from '../types/mafia';
import { SafeImage } from './SafeImage';

interface AboutSectionProps {
  config: ResolvedWebConfig;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ config }) => {
  const storyParagraphs = config.quienes_somos
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section id="historia" className="py-16 sm:py-24 border-b border-[#E5E5E5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Nuestra Historia */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[300px] sm:min-h-[380px] rounded-xl overflow-hidden bg-[#FFFFFF] border border-[#E5E5E5]">
              <SafeImage
                src={DEFAULT_IMAGES.sauceCraft}
                alt="Preparación artesanal de nuestra salsa de vino tinto y panela"
                fallbackTitle="Cocina Artesanal"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-medium text-[#A67B14] mb-3">
              Quiénes Somos · Nuestra Historia
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141414] leading-tight text-balance">
              Oficio artesanal, fuego preciso y una salsa imposible de imitar
            </h2>
            <div className="mt-6 space-y-4 text-[#525252] text-base leading-relaxed">
              {storyParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>

        {/* Misión y Visión */}
        <div id="mision-vision" className="mt-16 sm:mt-20 pt-14 border-t border-[#E5E5E5]">
          <div className="max-w-2xl mb-10">
            <p className="text-xs sm:text-sm font-medium text-[#A67B14] mb-2">
              Propósito y Horizonte
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141414] text-balance">
              Misión y Visión de {config.brandName}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            <article className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-7 sm:p-9">
              <p className="text-xs font-medium text-[#A67B14] mb-3">01. Misión</p>
              <h3 className="font-editorial text-2xl font-semibold text-[#141414] mb-4">
                Servir cocina artesanal memorable en cada pedido
              </h3>
              <p className="text-[#525252] text-sm sm:text-base leading-relaxed whitespace-pre-line">
                {config.mision}
              </p>
            </article>

            <article className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-7 sm:p-9">
              <p className="text-xs font-medium text-[#A67B14] mb-3">02. Visión</p>
              <h3 className="font-editorial text-2xl font-semibold text-[#141414] mb-4">
                Ser el referente gastronómico de autor en el Cesar
              </h3>
              <p className="text-[#525252] text-sm sm:text-base leading-relaxed whitespace-pre-line">
                {config.vision}
              </p>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
};
