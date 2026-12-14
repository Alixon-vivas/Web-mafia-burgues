import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Briefcase,
  ChevronDown,
  Lock,
  ShoppingBag,
  X,
} from 'lucide-react';
import { ResolvedWebConfig } from '../types/mafia';
import { BrandMark } from './BrandMark';
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
} from './MotionPrimitives';

interface NavbarProps {
  config: ResolvedWebConfig;
  activeView: 'home' | 'order';
  cartCount: number;
  onNavigateHome: (sectionId?: string) => void;
  onOpenOrder: () => void;
  onOpenAdmin: () => void;
  onOpenCareers: () => void;
}

const ABOUT_SUBLINKS = [
  { id: 'historia', label: 'Nuestra Historia' },
  { id: 'mision-vision', label: 'Misión y Visión' },
  { id: 'galeria', label: 'Galería' },
];

export const Navbar: React.FC<NavbarProps> = ({
  config,
  activeView,
  cartCount,
  onNavigateHome,
  onOpenOrder,
  onOpenAdmin,
  onOpenCareers,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerAboutOpen, setDrawerAboutOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const handleNavClick = (sectionId?: string) => {
    setDropdownOpen(false);
    setDrawerOpen(false);
    onNavigateHome(sectionId);
  };

  const socialLinks = [
    {
      id: 'tiktok',
      label: 'TikTok',
      url: config.tiktok_url,
      icon: <TikTokIcon className="w-4 h-4" />,
    },
    {
      id: 'instagram',
      label: 'Instagram',
      url: config.instagram_url,
      icon: <InstagramIcon className="w-4 h-4" />,
    },
    {
      id: 'facebook',
      label: 'Facebook',
      url: config.facebook_url,
      icon: <FacebookIcon className="w-4 h-4" />,
    },
  ].filter(
    (item): item is { id: string; label: string; url: string; icon: React.JSX.Element } =>
      Boolean(item.url)
  );

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#FAF9F6]/88 backdrop-blur-md border-b border-[#E5E5E5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Interactive Brand Logo Trigger -> Opens Slide-Out Drawer */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            aria-label="Abrir menú principal de Mafia Burger"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="group flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E] rounded-md py-1 pr-1.5"
          >
            <BrandMark logoImage={config.logo_url} brandName={config.brandName} />
            <span className="font-editorial text-lg sm:text-xl font-semibold tracking-tight text-[#141414]">
              {config.brandName}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#C8961E] transition-transform duration-200 ${
                drawerOpen ? 'rotate-180' : 'group-hover:translate-y-0.5'
              }`}
            />
          </motion.button>

          {/* Zone 2: Clean Desktop Navigation Links */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#525252]"
          >
            <button
              type="button"
              onClick={() => handleNavClick('inicio')}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#141414] border-b-2 border-transparent hover:border-[#C8961E]"
            >
              Inicio
            </button>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                onClick={() => setDropdownOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#141414] border-b-2 border-transparent hover:border-[#C8961E]"
              >
                <span>Nosotros</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    dropdownOpen ? 'rotate-180 text-[#C8961E]' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    role="menu"
                    className="absolute left-0 top-full mt-2 w-52 bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg shadow-lg py-1.5 z-50"
                  >
                    {ABOUT_SUBLINKS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleNavClick(item.id)}
                        className="w-full text-left px-4 py-2.5 text-sm text-[#141414] hover:bg-[#FAF9F6] hover:text-[#A67B14] transition-colors flex items-center justify-between"
                      >
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => handleNavClick('noticias')}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#141414] border-b-2 border-transparent hover:border-[#C8961E]"
            >
              Noticias
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('eventos')}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#141414] border-b-2 border-transparent hover:border-[#C8961E]"
            >
              Eventos
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('reservas')}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#141414] border-b-2 border-transparent hover:border-[#C8961E]"
            >
              Reservas
            </button>
          </nav>

          {/* Zone 3: Primary CTA + Iniciar Sesión */}
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setDrawerOpen(false);
                onOpenOrder();
              }}
              className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E] focus-visible:ring-offset-2 ${
                activeView === 'order'
                  ? 'bg-[#C8961E] text-[#141414]'
                  : 'bg-[#141414] text-[#FAF9F6] hover:bg-[#2A2A2A]'
              }`}
            >
              <ShoppingBag
                className="w-4 h-4 text-[#C8961E] shrink-0"
                style={activeView === 'order' ? { color: '#141414' } : undefined}
              />
              <span>Hacer Pedido</span>
              {cartCount > 0 && (
                <span className="tabular-nums font-semibold">({cartCount})</span>
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setDrawerOpen(false);
                onOpenAdmin();
              }}
              aria-label="Iniciar Sesión"
              className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-auto px-2.5 sm:px-3.5 sm:py-2.5 rounded-md border border-[#E5E5E5] bg-[#FFFFFF] text-[#141414] text-xs sm:text-sm font-medium hover:border-[#C8961E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E]"
            >
              <Lock className="w-3.5 h-3.5 text-[#C8961E] shrink-0" />
              <span className="hidden sm:inline">Iniciar Sesión</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Animated Left Slide-Out Brand Menu Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50"
            role="dialog"
            aria-modal="true"
            aria-label="Menú principal"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[#141414]/45 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="fixed left-0 top-0 bottom-0 w-full max-w-xs sm:max-w-sm bg-[#FAF9F6] border-r border-[#E5E5E5] shadow-2xl flex flex-col justify-between"
            >
              <div className="overflow-y-auto">
                <div className="flex items-center justify-between px-5 h-16 border-b border-[#E5E5E5]">
                  <div className="flex items-center gap-2.5">
                    <BrandMark
                      logoImage={config.logo_url}
                      brandName={config.brandName}
                      size="sm"
                    />
                    <span className="font-editorial text-lg font-semibold text-[#141414]">
                      {config.brandName}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Cerrar menú"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-md text-[#141414] hover:bg-[#E5E5E5]/50 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="px-5 py-6 flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => handleNavClick('inicio')}
                    className="w-full text-left py-3 text-base font-medium text-[#141414] border-b border-[#E5E5E5]/70 hover:text-[#A67B14] transition-colors"
                  >
                    Inicio
                  </button>

                  <div className="border-b border-[#E5E5E5]/70">
                    <button
                      type="button"
                      aria-expanded={drawerAboutOpen}
                      onClick={() => setDrawerAboutOpen((prev) => !prev)}
                      className="w-full flex items-center justify-between py-3 text-base font-medium text-[#141414] hover:text-[#A67B14] transition-colors"
                    >
                      <span>Nosotros</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#525252] transition-transform duration-200 ${
                          drawerAboutOpen ? 'rotate-180 text-[#C8961E]' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {drawerAboutOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="pb-3 pl-4 flex flex-col gap-1">
                            {ABOUT_SUBLINKS.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleNavClick(item.id)}
                                className="w-full text-left py-2.5 text-sm text-[#525252] hover:text-[#141414] transition-colors"
                              >
                                {item.label}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleNavClick('noticias')}
                    className="w-full text-left py-3 text-base font-medium text-[#141414] border-b border-[#E5E5E5]/70 hover:text-[#A67B14] transition-colors"
                  >
                    Noticias
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('eventos')}
                    className="w-full text-left py-3 text-base font-medium text-[#141414] border-b border-[#E5E5E5]/70 hover:text-[#A67B14] transition-colors"
                  >
                    Eventos
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('reservas')}
                    className="w-full text-left py-3 text-base font-medium text-[#141414] border-b border-[#E5E5E5]/70 hover:text-[#A67B14] transition-colors"
                  >
                    Reservas
                  </button>
                </nav>
              </div>

              {/* Drawer Footer: Order CTA, Careers CTA, and Live Social Icons */}
              <div className="p-5 border-t border-[#E5E5E5] bg-[#FFFFFF] space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenOrder();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 text-[#C8961E]" />
                  <span>Hacer Pedido{cartCount > 0 ? ` (${cartCount})` : ''}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenCareers();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-md border border-[#C8961E]/60 bg-[#FFFDF7] text-[#141414] text-sm font-semibold hover:border-[#C8961E] hover:bg-[#FAF9F6] transition-colors"
                >
                  <Briefcase className="w-4 h-4 text-[#A67B14] shrink-0" />
                  <span>¿Quieres formar parte de nuestro equipo?</span>
                </button>

                {socialLinks.length > 0 && (
                  <div className="pt-2 border-t border-[#E5E5E5]">
                    <p className="text-xs text-[#525252] mb-2.5">Síguenos en redes</p>
                    <div className="flex items-center gap-2.5">
                      {socialLinks.map((social) => (
                        <a
                          key={social.id}
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={social.label}
                          title={social.label}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-xs font-medium text-[#141414] hover:border-[#C8961E] hover:text-[#A67B14] transition-colors"
                        >
                          {social.icon}
                          <span>{social.label}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
