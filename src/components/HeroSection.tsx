import React from 'react';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { ResolvedWebConfig } from '../types/mafia';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  config: ResolvedWebConfig;
  onOpenOrder: () => void;
  onScrollToReservations: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  config,
  onOpenOrder,
  onScrollToReservations,
}) => {
  return (
    <section id="inicio" className="pt-8 pb-16 sm:pt-12 sm:pb-24 border-b border-[#E5E5E5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-medium text-[#A67B14] tracking-wide mb-4">
              {config.location} · Cocina Artesanal de Autor
            </p>

            <h1 className="font-editorial text-[clamp(2.35rem,4.5vw,3.9rem)] leading-[1.08] font-semibold tracking-tight text-[#141414] text-balance">
              {config.heroHeadline}
            </h1>

            <p className="mt-6 text-base sm:text-lg leading-relaxed text-[#525252] max-w-xl">
              {config.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onOpenOrder}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E] focus-visible:ring-offset-2"
              >
                <span>Hacer Pedido</span>
                <ArrowRight className="w-4 h-4 text-[#C8961E]" />
              </button>

              <button
                type="button"
                onClick={onScrollToReservations}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-[#FFFFFF] text-[#141414] border border-[#E5E5E5] text-sm font-semibold hover:border-[#C8961E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E] focus-visible:ring-offset-2"
              >
                <CalendarDays className="w-4 h-4 text-[#C8961E]" />
                <span>Reservar Mesa</span>
              </button>
            </div>
          </div>

          {/* Editorial Photography Container */}
          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] sm:min-h-[420px] rounded-xl overflow-hidden bg-[#FFFFFF] border border-[#E5E5E5] shadow-sm">
              <SafeImage
                src={config.hero_banner_url}
                alt={`${config.brandName} — Hamburguesa artesanal de autor`}
                fallbackTitle={config.brandName}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-Width Editorial Proof Strip Below Split Hero */}
        <div className="mt-12 pt-8 border-t border-[#E5E5E5] grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
          <div>
            <p className="font-editorial text-base font-semibold text-[#141414]">
              Domicilio gratis en Codazzi
            </p>
            <p className="mt-1 text-sm text-[#525252]">
              Entregamos recién salido de la plancha sin costo adicional en toda la ciudad.
            </p>
          </div>
          <div>
            <p className="font-editorial text-base font-semibold text-[#141414]">
              Salsa de vino tinto y panela
            </p>
            <p className="mt-1 text-sm text-[#525252]">
              Reducción artesanal de la casa con notas profundas, aromáticas y acarameladas.
            </p>
          </div>
          <div>
            <p className="font-editorial text-base font-semibold text-[#141414]">
              Panadería brioche y carne al día
            </p>
            <p className="mt-1 text-sm text-[#525252]">
              Ingredientes frescos seleccionados cada jornada para un sellado perfecto.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
