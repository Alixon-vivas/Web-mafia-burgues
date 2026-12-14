import React from 'react';
import { ResolvedWebConfig } from '../types/mafia';
import { buildWhatsappUrl, hasActiveWhatsapp } from '../services/supabaseService';
import { BrandMark } from './BrandMark';

interface FooterProps {
  config: ResolvedWebConfig;
  onNavigateHome: (sectionId?: string) => void;
  onOpenOrder: () => void;
  onOpenCareers: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  config,
  onNavigateHome,
  onOpenOrder,
  onOpenCareers,
}) => {
  const whatsappEnabled = hasActiveWhatsapp(config.whatsapp_numero);
  const whatsappHref =
    whatsappEnabled && config.whatsapp_numero
      ? buildWhatsappUrl(
          config.whatsapp_numero,
          `Hola ${config.brandName}, te escribo desde la página web oficial.`
        )
      : null;

  return (
    <footer className="bg-[#FFFFFF] border-t border-[#E5E5E5] pb-20 sm:pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <BrandMark logoImage={config.logo_url} brandName={config.brandName} />
              <span className="font-editorial text-xl font-semibold text-[#141414]">
                {config.brandName}
              </span>
            </div>
            <p className="mt-4 text-sm text-[#525252] leading-relaxed max-w-sm">
              Hamburguesas artesanales de autor en Agustín Codazzi, Cesar. Cocina honesta, salsa de
              vino tinto y panela, y domicilio gratis en toda la ciudad.
            </p>
          </div>

          {/* Location & Hours */}
          <div className="md:col-span-3 text-sm space-y-3">
            <p className="font-semibold text-[#141414]">Ubicación y Horarios</p>
            <p className="text-[#525252]">{config.location}</p>
            <p className="text-[#525252]">{config.address}</p>
            <p className="text-[#525252]">{config.horarios}</p>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-2 text-sm">
            <p className="font-semibold text-[#141414] mb-3">Enlaces rápidos</p>
            <ul className="space-y-2 text-[#525252]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('historia')}
                  className="hover:text-[#141414] transition-colors"
                >
                  Nuestra Historia
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('noticias')}
                  className="hover:text-[#141414] transition-colors"
                >
                  Noticias
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('galeria')}
                  className="hover:text-[#141414] transition-colors"
                >
                  Galería
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('reservas')}
                  className="hover:text-[#141414] transition-colors"
                >
                  Reservas
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenOrder}
                  className="font-medium text-[#A67B14] hover:text-[#141414] transition-colors"
                >
                  Hacer Pedido
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="md:col-span-2 text-sm">
            <p className="font-semibold text-[#141414] mb-3">Comunidad</p>
            <ul className="space-y-2 text-[#525252]">
              {whatsappHref && (
                <li>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#141414] transition-colors"
                  >
                    WhatsApp Oficial
                  </a>
                </li>
              )}
              {config.tiktok_url && (
                <li>
                  <a
                    href={config.tiktok_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#141414] transition-colors"
                  >
                    TikTok
                  </a>
                </li>
              )}
              {config.instagram_url && (
                <li>
                  <a
                    href={config.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#141414] transition-colors"
                  >
                    Instagram
                  </a>
                </li>
              )}
              {config.facebook_url && (
                <li>
                  <a
                    href={config.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#141414] transition-colors"
                  >
                    Facebook
                  </a>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={onOpenCareers}
                  className="hover:text-[#141414] transition-colors"
                >
                  Trabaja con nosotros
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Team Signature (No Admin link in Footer) */}
        <div className="mt-12 pt-6 border-t border-[#E5E5E5] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#525252]">
          <p>
            © {new Date().getFullYear()} {config.brandName} · Agustín Codazzi, Cesar, Colombia.
            Todos los derechos reservados.
          </p>
          <p className="text-[#525252]/80">
            Equipo de trabajo:{' '}
            <span className="font-medium text-[#141414]">Alixon Vivas &amp; Gemini AI</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
