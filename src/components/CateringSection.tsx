import React from 'react';
import { CalendarDays, MessageCircle } from 'lucide-react';
import { ResolvedWebConfig } from '../types/mafia';
import { DEFAULT_IMAGES } from '../data/defaultConfig';
import { buildWhatsappUrl, hasActiveWhatsapp } from '../services/supabaseService';
import { SafeImage } from './SafeImage';

interface CateringSectionProps {
  config: ResolvedWebConfig;
  onScrollToReservations: () => void;
}

export const CateringSection: React.FC<CateringSectionProps> = ({
  config,
  onScrollToReservations,
}) => {
  const whatsappEnabled = hasActiveWhatsapp(config.whatsapp_numero);
  const cateringMessage = [
    `Hola *${config.brandName}*, deseo cotizar un servicio de *Eventos y Catering* en Agustín Codazzi.`,
    '',
    '• Tipo de evento (Cumpleaños / Empresarial / Privado): ',
    '• Fecha tentativa: ',
    '• Número aproximado de invitados: ',
    '• Comentarios adicionales: ',
  ].join('\n');

  const whatsappHref =
    whatsappEnabled && config.whatsapp_numero
      ? buildWhatsappUrl(config.whatsapp_numero, cateringMessage)
      : null;

  return (
    <section id="eventos" className="py-16 sm:py-24 border-b border-[#E5E5E5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-2xl overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-medium text-[#A67B14] mb-3">
              Eventos Corporativos y Privados
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141414] leading-tight text-balance">
              Lleva el sabor de {config.brandName} a tu celebración
            </h2>
            <p className="mt-4 text-base text-[#525252] leading-relaxed">
              Diseñamos menús personalizados de hamburguesas artesanales, entradas de autor y
              bebidas para cumpleaños, reuniones empresariales, grados y eventos privados en Agustín
              Codazzi y sus alrededores.
            </p>

            <div className="mt-6 pt-6 border-t border-[#E5E5E5] grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="font-semibold text-[#141414]">Cumpleaños</p>
                <p className="text-xs text-[#525252] mt-0.5">Paquetes cerrados para grupos</p>
              </div>
              <div>
                <p className="font-semibold text-[#141414]">Empresariales</p>
                <p className="text-xs text-[#525252] mt-0.5">Entregas puntuales y atención</p>
              </div>
              <div>
                <p className="font-semibold text-[#141414]">Eventos Privados</p>
                <p className="text-xs text-[#525252] mt-0.5">Atención dedicada a medida</p>
              </div>
            </div>

            <div className="mt-8">
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E] focus-visible:ring-offset-2"
                >
                  <MessageCircle className="w-4 h-4 text-[#C8961E]" />
                  <span>Cotizar evento por WhatsApp</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onScrollToReservations}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E] focus-visible:ring-offset-2"
                >
                  <CalendarDays className="w-4 h-4 text-[#C8961E]" />
                  <span>Solicitar reserva para evento</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[280px] sm:min-h-[360px] bg-[#F3EFE6]">
            <SafeImage
              src={DEFAULT_IMAGES.diningRoom}
              alt="Espacio y servicio de eventos y catering de Mafia Burger"
              fallbackTitle="Eventos y Catering"
              className="w-full h-full object-cover object-[18%_65%]"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
