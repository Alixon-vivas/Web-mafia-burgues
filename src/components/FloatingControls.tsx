import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ShoppingBag } from 'lucide-react';
import { ResolvedWebConfig } from '../types/mafia';
import {
  buildWhatsappUrl,
  formatCOP,
  hasActiveWhatsapp,
} from '../services/supabaseService';
import { WhatsAppIcon } from './MotionPrimitives';

interface FloatingControlsProps {
  config: ResolvedWebConfig;
  cartCount: number;
  cartTotal: number;
  onOpenCartSummary: () => void;
}

export const FloatingControls: React.FC<FloatingControlsProps> = ({
  config,
  cartCount,
  cartTotal,
  onOpenCartSummary,
}) => {
  const showWhatsapp = hasActiveWhatsapp(config.whatsapp_numero);
  const whatsappHref =
    showWhatsapp && config.whatsapp_numero
      ? buildWhatsappUrl(config.whatsapp_numero)
      : null;

  return (
    <>
      {/* Bottom-Left Floating WhatsApp Button */}
      <AnimatePresence>
        {whatsappHref && (
          <motion.a
            key="floating-whatsapp"
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Escribir a ${config.brandName} por WhatsApp`}
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.95 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-30 inline-flex items-center gap-2 h-12 px-4 rounded-full bg-[#141414] text-[#FAF9F6] border border-[#C8961E]/50 shadow-lg hover:bg-[#262626] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E] focus-visible:ring-offset-2"
          >
            <WhatsAppIcon className="w-5 h-5 text-[#25D366] shrink-0" />
            <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">WhatsApp</span>
          </motion.a>
        )}
      </AnimatePresence>

      {/* Bottom-Right Smart Floating Cart Button (appears when cartCount >= 1) */}
      <AnimatePresence>
        {cartCount > 0 && (
          <motion.button
            key="floating-cart"
            type="button"
            onClick={onOpenCartSummary}
            aria-label={`Ver resumen del pedido (${cartCount} artículos)`}
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.9 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 inline-flex items-center gap-2.5 h-12 px-4 sm:px-5 rounded-full bg-[#141414] text-[#FAF9F6] border border-[#C8961E] shadow-xl hover:bg-[#262626] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E] focus-visible:ring-offset-2"
          >
            <ShoppingBag className="w-4 h-4 text-[#C8961E] shrink-0" />
            <span className="text-xs sm:text-sm font-semibold whitespace-nowrap tabular-nums">
              {cartCount} {cartCount === 1 ? 'item' : 'items'}
            </span>
            <span aria-hidden="true" className="text-[#C8961E]">
              ·
            </span>
            <span className="text-xs sm:text-sm font-semibold whitespace-nowrap tabular-nums text-[#FAF9F6]">
              {formatCOP(cartTotal)}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
};
