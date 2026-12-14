import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartLine,
  CategoryRow,
  CustomerDeliveryInfo,
  MenuItemRow,
  PaymentMethod,
  ResolvedWebConfig,
  SubmittedOrderReceipt,
} from '../types/mafia';
import { resolveMenuItemVisual } from '../data/defaultConfig';
import {
  buildWhatsappUrl,
  formatCOP,
  hasActiveWhatsapp,
  submitWebOrder,
} from '../services/supabaseService';
import { SafeImage } from './SafeImage';

interface OrderViewProps {
  config: ResolvedWebConfig;
  categories: CategoryRow[];
  menuItems: MenuItemRow[];
  menuLoading: boolean;
  menuError: string | null;
  onRefreshMenu: () => void;
  cart: CartLine[];
  cartOpenSignal: number;
  onAddToCart: (menuItemId: number, isSpecial: boolean) => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onUpdateItemNotes: (key: string, notes: string) => void;
  onRemoveFromCart: (key: string) => void;
  onClearCart: () => void;
  onBackHome: () => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Efectivo', 'Nequi', 'Bancolombia'];

export const OrderView: React.FC<OrderViewProps> = ({
  config,
  categories,
  menuItems,
  menuLoading,
  menuError,
  onRefreshMenu,
  cart,
  cartOpenSignal,
  onAddToCart,
  onUpdateQuantity,
  onUpdateItemNotes,
  onRemoveFromCart,
  onClearCart,
  onBackHome,
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [variantChoice, setVariantChoice] = useState<Record<number, boolean>>({});
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const [customer, setCustomer] = useState<CustomerDeliveryInfo>({
    fullName: '',
    phone: '',
    address: '',
    neighborhood: '',
    paymentMethod: 'Efectivo',
    kitchenNotes: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [receipt, setReceipt] = useState<SubmittedOrderReceipt | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (cartOpenSignal === 0) return;
    if (window.innerWidth < 1024) {
      setMobileCartOpen(true);
    } else {
      document.getElementById('order-cart-summary')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [cartOpenSignal]);

  useEffect(() => {
    if (mobileCartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileCartOpen]);

  const categoryMap = useMemo(() => {
    const map = new Map<number, CategoryRow>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const itemMap = useMemo(() => {
    const map = new Map<number, MenuItemRow>();
    menuItems.forEach((item) => map.set(item.id, item));
    return map;
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (!item.active) return false;
      if (selectedCategoryId === 'all') return true;
      return item.category_id === selectedCategoryId;
    });
  }, [menuItems, selectedCategoryId]);

  const detailedCart = useMemo(() => {
    return cart
      .map((line) => {
        const menuItem = itemMap.get(line.menuItemId);
        if (!menuItem) return null;
        const unitPrice =
          line.isSpecial && menuItem.has_special_variant && menuItem.special_price !== null
            ? menuItem.special_price
            : menuItem.price;
        return {
          ...line,
          menuItem,
          unitPrice,
          lineTotal: unitPrice * line.quantity,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [cart, itemMap]);

  const totalItems = detailedCart.reduce((acc, line) => acc + line.quantity, 0);
  const subtotal = detailedCart.reduce((acc, line) => acc + line.lineTotal, 0);

  const getCartLineQty = (menuItemId: number, isSpecial: boolean) => {
    const key = `${menuItemId}:${isSpecial ? 'special' : 'normal'}`;
    return cart.find((line) => line.key === key)?.quantity || 0;
  };

  const validateDelivery = (): boolean => {
    const next: Record<string, string> = {};
    if (detailedCart.length === 0) {
      next.cart = 'Agrega al menos un producto antes de confirmar tu pedido.';
    }
    if (customer.fullName.trim().length < 3) {
      next.fullName = 'Ingresa tu nombre completo.';
    }
    const cleanPhone = customer.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      next.phone = 'Ingresa un teléfono válido (mínimo 10 dígitos).';
    }
    if (customer.address.trim().length < 4) {
      next.address = 'Ingresa tu dirección de entrega.';
    }
    if (customer.neighborhood.trim().length < 2) {
      next.neighborhood = 'Indica tu barrio en Agustín Codazzi.';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleCheckoutSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError('');
    if (!validateDelivery()) return;

    setSubmitting(true);
    try {
      const createdReceipt = await submitWebOrder({
        lines: detailedCart.map((entry) => ({
          menuItem: entry.menuItem,
          isSpecial: entry.isSpecial,
          quantity: entry.quantity,
          unitPrice: entry.unitPrice,
          itemNotes: entry.itemNotes,
        })),
        customer,
        totalAmount: subtotal,
      });

      setReceipt(createdReceipt);
      onClearCart();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'No pudimos registrar tu pedido en este momento. Intenta nuevamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappEnabled = hasActiveWhatsapp(config.whatsapp_numero);
  const optionalWhatsappHref =
    receipt && whatsappEnabled && config.whatsapp_numero
      ? buildWhatsappUrl(
          config.whatsapp_numero,
          [
            `*COMPROBANTE DE PEDIDO #${receipt.orderNumber} — ${config.brandName.toUpperCase()}*`,
            '',
            ...receipt.items.map(
              (item) =>
                `• ${item.quantity}x ${item.name}${item.isSpecial ? ' (Especial)' : ''} — ${formatCOP(
                  item.unitPrice * item.quantity
                )}${item.notes ? ` [${item.notes}]` : ''}`
            ),
            '',
            `*Total:* ${formatCOP(receipt.totalAmount)} (Domicilio Gratis)`,
            `*Cliente:* ${receipt.customer.fullName}`,
            `*Tel:* ${receipt.customer.phone}`,
            `*Dirección:* ${receipt.customer.address}, Barrio ${receipt.customer.neighborhood}`,
            `*Pago:* ${receipt.customer.paymentMethod}`,
            receipt.customer.kitchenNotes ? `*Nota:* ${receipt.customer.kitchenNotes}` : null,
          ]
            .filter(Boolean)
            .join('\n')
        )
      : null;

  const renderCartContent = () => {
    if (receipt) {
      return (
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#A67B14] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#A67B14]">
                Pedido recibido en cocina
              </p>
              <h3 className="font-editorial text-2xl font-semibold text-[#141414] mt-0.5 tabular-nums">
                Orden #{receipt.orderNumber}
              </h3>
              <p className="text-sm text-[#525252] mt-1">
                Tu pedido quedó registrado en tiempo real. Guarda este número de orden como
                comprobante de entrega.
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-[#FAF9F6] border border-[#E5E5E5] p-4 space-y-3 text-sm">
            <ul className="space-y-2 border-b border-[#E5E5E5] pb-3">
              {receipt.items.map((item, idx) => (
                <li key={idx} className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-[#141414]">
                      {item.quantity}x {item.name}
                      {item.isSpecial ? ' (Versión Especial)' : ''}
                    </p>
                    {item.notes && <p className="text-xs text-[#525252]">{item.notes}</p>}
                  </div>
                  <span className="tabular-nums font-medium text-[#141414] shrink-0">
                    {formatCOP(item.unitPrice * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between text-xs text-[#525252]">
              <span>Domicilio (Agustín Codazzi)</span>
              <span className="font-medium text-[#A67B14]">Gratis · $0</span>
            </div>

            <div className="flex items-center justify-between font-semibold text-[#141414]">
              <span>Total a pagar ({receipt.customer.paymentMethod})</span>
              <span className="tabular-nums">{formatCOP(receipt.totalAmount)}</span>
            </div>

            <div className="pt-2 border-t border-[#E5E5E5] text-xs text-[#525252] space-y-0.5">
              <p>
                <strong className="text-[#141414]">Entrega:</strong> {receipt.customer.address},
                Barrio {receipt.customer.neighborhood}
              </p>
              <p>
                <strong className="text-[#141414]">Contacto:</strong> {receipt.customer.fullName} ·{' '}
                {receipt.customer.phone}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {optionalWhatsappHref && (
              <a
                href={optionalWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] transition-colors"
              >
                <span>Compartir comprobante por WhatsApp</span>
                <ExternalLink className="w-4 h-4 text-[#C8961E]" />
              </a>
            )}

            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                setMobileCartOpen(false);
              }}
              className="w-full py-3 px-4 rounded-md border border-[#E5E5E5] bg-[#FFFFFF] text-sm font-semibold text-[#141414] hover:border-[#C8961E] transition-colors"
            >
              Hacer un nuevo pedido
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#E5E5E5]">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#141414]">Tu Pedido</h2>
            <p className="text-xs text-[#525252] mt-0.5">
              {totalItems === 0
                ? 'Agrega platos del menú en vivo'
                : `${totalItems} ${totalItems === 1 ? 'producto' : 'productos'} seleccionados`}
            </p>
          </div>
          {detailedCart.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="text-xs font-medium text-[#525252] hover:text-[#DC2626] transition-colors"
            >
              Vaciar
            </button>
          )}
        </div>

        {detailedCart.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <ShoppingBag className="w-7 h-7 text-[#C8961E] mx-auto" strokeWidth={1.5} />
            <p className="font-editorial text-base font-medium text-[#141414]">
              Tu carrito está vacío
            </p>
            <p className="text-xs text-[#525252] max-w-xs mx-auto">
              Selecciona tus platos favoritos y envía tu pedido directo a nuestra cocina en tiempo
              real.
            </p>
          </div>
        ) : (
          <>
            {/* Cart Items List with per-item observation input */}
            <ul className="divide-y divide-[#E5E5E5] max-h-72 overflow-y-auto pr-1">
              {detailedCart.map(({ key, menuItem, isSpecial, quantity, lineTotal, itemNotes }) => (
                <li key={key} className="py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#141414] leading-snug">
                        {menuItem.name}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-[#525252] mt-0.5">
                        {isSpecial && (
                          <>
                            <span className="font-semibold text-[#A67B14]">Versión Especial</span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span className="tabular-nums">{formatCOP(lineTotal)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Disminuir cantidad de ${menuItem.name}`}
                        onClick={() => onUpdateQuantity(key, -1)}
                        className="w-8 h-8 rounded border border-[#E5E5E5] bg-[#FAF9F6] flex items-center justify-center text-[#141414] hover:border-[#C8961E] transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold text-[#141414] tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Aumentar cantidad de ${menuItem.name}`}
                        onClick={() => onUpdateQuantity(key, 1)}
                        className="w-8 h-8 rounded border border-[#E5E5E5] bg-[#FAF9F6] flex items-center justify-center text-[#141414] hover:border-[#C8961E] transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Eliminar ${menuItem.name}`}
                        onClick={() => onRemoveFromCart(key)}
                        className="w-8 h-8 rounded text-[#525252] hover:text-[#DC2626] flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={itemNotes}
                    onChange={(e) => onUpdateItemNotes(key, e.target.value)}
                    placeholder="Observación del plato (ej. sin cebolla, salsa aparte)"
                    className="w-full px-2.5 py-1.5 rounded border border-[#E5E5E5] bg-[#FAF9F6] text-xs text-[#141414] placeholder:text-[#525252]/65 focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                  />
                </li>
              ))}
            </ul>

            {/* Totals Breakdown */}
            <div className="pt-4 border-t border-[#E5E5E5] space-y-2 text-sm">
              <div className="flex items-center justify-between text-[#525252]">
                <span>Domicilio (Agustín Codazzi)</span>
                <span className="font-medium text-[#A67B14]">Gratis · $0</span>
              </div>
              <div className="flex items-center justify-between text-base font-semibold text-[#141414] pt-2 border-t border-[#E5E5E5]/70">
                <span>Total (COP)</span>
                <span className="tabular-nums">{formatCOP(subtotal)}</span>
              </div>
            </div>

            {/* Delivery Form */}
            <form
              onSubmit={handleCheckoutSubmit}
              noValidate
              className="pt-4 border-t border-[#E5E5E5] space-y-3.5"
            >
              <p className="font-editorial text-base font-semibold text-[#141414]">
                Datos de entrega
              </p>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-2.5 text-xs text-[#DC2626]"
                >
                  {submitError}
                </div>
              )}

              <div>
                <label htmlFor="ord-name" className="block text-xs font-medium text-[#141414] mb-1">
                  Nombre completo
                </label>
                <input
                  id="ord-name"
                  type="text"
                  required
                  value={customer.fullName}
                  onChange={(e) => {
                    setCustomer((prev) => ({ ...prev, fullName: e.target.value }));
                    if (formErrors.fullName) setFormErrors((prev) => ({ ...prev, fullName: '' }));
                  }}
                  placeholder="Tu nombre y apellido"
                  className="w-full px-3 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                />
                {formErrors.fullName && (
                  <p className="mt-1 text-xs text-[#DC2626]">{formErrors.fullName}</p>
                )}
              </div>

              <div>
                <label htmlFor="ord-phone" className="block text-xs font-medium text-[#141414] mb-1">
                  Teléfono de contacto
                </label>
                <input
                  id="ord-phone"
                  type="tel"
                  required
                  value={customer.phone}
                  onChange={(e) => {
                    setCustomer((prev) => ({ ...prev, phone: e.target.value }));
                    if (formErrors.phone) setFormErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  placeholder="Ej. 300 123 4567"
                  className="w-full px-3 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] tabular-nums focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                />
                {formErrors.phone && (
                  <p className="mt-1 text-xs text-[#DC2626]">{formErrors.phone}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="ord-address"
                    className="block text-xs font-medium text-[#141414] mb-1"
                  >
                    Dirección
                  </label>
                  <input
                    id="ord-address"
                    type="text"
                    required
                    value={customer.address}
                    onChange={(e) => {
                      setCustomer((prev) => ({ ...prev, address: e.target.value }));
                      if (formErrors.address) setFormErrors((prev) => ({ ...prev, address: '' }));
                    }}
                    placeholder="Calle / Carrera #"
                    className="w-full px-3 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                  />
                  {formErrors.address && (
                    <p className="mt-1 text-xs text-[#DC2626]">{formErrors.address}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="ord-neighborhood"
                    className="block text-xs font-medium text-[#141414] mb-1"
                  >
                    Barrio
                  </label>
                  <input
                    id="ord-neighborhood"
                    type="text"
                    required
                    value={customer.neighborhood}
                    onChange={(e) => {
                      setCustomer((prev) => ({ ...prev, neighborhood: e.target.value }));
                      if (formErrors.neighborhood)
                        setFormErrors((prev) => ({ ...prev, neighborhood: '' }));
                    }}
                    placeholder="Ej. Centro, Las Flores"
                    className="w-full px-3 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                  />
                  {formErrors.neighborhood && (
                    <p className="mt-1 text-xs text-[#DC2626]">{formErrors.neighborhood}</p>
                  )}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#141414] mb-1.5">
                  Método de pago
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map((method) => {
                    const active = customer.paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() =>
                          setCustomer((prev) => ({ ...prev, paymentMethod: method }))
                        }
                        className={`py-2.5 px-2 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#141414] text-[#FAF9F6] border-[#141414]'
                            : 'bg-[#FAF9F6] text-[#141414] border-[#E5E5E5] hover:border-[#C8961E]'
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="ord-notes" className="block text-xs font-medium text-[#141414] mb-1">
                  Notas generales de entrega o cocina (opcional)
                </label>
                <textarea
                  id="ord-notes"
                  rows={2}
                  value={customer.kitchenNotes}
                  onChange={(e) =>
                    setCustomer((prev) => ({ ...prev, kitchenNotes: e.target.value }))
                  }
                  placeholder="Casa esquinera, timbre dañado, cambio de billete..."
                  className="w-full px-3 py-2 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E] focus-visible:ring-offset-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin text-[#C8961E]" />}
                <span>{submitting ? 'Enviando pedido a cocina...' : 'Confirmar pedido'}</span>
              </button>
            </form>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="py-8 sm:py-12 min-h-[calc(100vh-4rem)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Top Back Navigation & Editorial Heading */}
        <div className="pb-6 border-b border-[#E5E5E5] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#525252] hover:text-[#141414] transition-colors mb-4"
            >
              <ArrowLeft className="w-4 h-4 text-[#C8961E]" />
              <span>Volver a la portada</span>
            </button>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141414]">
              Carta y Pedidos en Línea
            </h1>
            <p className="mt-2 text-sm text-[#525252]">
              Domicilio gratis en Agustín Codazzi ·{' '}
              <span className="font-medium text-[#A67B14]">
                Menú en etapa Beta mientras terminamos ajustes de carta
              </span>
            </p>
          </div>

          {/* Mobile inline cart summary trigger */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setMobileCartOpen(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-[#C8961E]" />
              <span>Ver carrito ({totalItems})</span>
              {subtotal > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#C8961E]">
                    ·
                  </span>
                  <span className="tabular-nums">{formatCOP(subtotal)}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="py-6 flex items-center justify-between gap-3 overflow-x-auto">
          <div
            role="tablist"
            aria-label="Filtrar carta por categoría"
            className="inline-flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategoryId === 'all'}
              onClick={() => setSelectedCategoryId('all')}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedCategoryId === 'all'
                  ? 'bg-[#FFFFFF] text-[#141414] shadow-xs'
                  : 'text-[#525252] hover:text-[#141414]'
              }`}
            >
              Todos
            </button>
            {categories.map((cat) => {
              const active = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FFFFFF] text-[#141414] shadow-xs'
                      : 'text-[#525252] hover:text-[#141414]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 2-Column Catalog + Sticky Cart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Catalog Grid */}
          <div className="lg:col-span-7 xl:col-span-8">
            {menuLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/3] bg-[#EFECE5]" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 w-24 bg-[#EFECE5] rounded" />
                      <div className="h-5 w-3/4 bg-[#EFECE5] rounded" />
                      <div className="h-4 w-full bg-[#EFECE5] rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : menuError ? (
              <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-8 text-center space-y-3">
                <p className="font-editorial text-lg text-[#141414]">
                  No pudimos cargar el menú en vivo
                </p>
                <p className="text-sm text-[#525252]">{menuError}</p>
                <button
                  type="button"
                  onClick={onRefreshMenu}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#141414] text-[#FAF9F6] text-xs font-semibold hover:bg-[#2A2A2A]"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#C8961E]" />
                  <span>Reintentar</span>
                </button>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-10 text-center">
                <p className="font-editorial text-lg text-[#141414]">
                  No hay productos activos en esta categoría
                </p>
                <p className="text-sm text-[#525252] mt-1">
                  Selecciona otra categoría o vuelve pronto mientras actualizamos la carta.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {filteredItems.map((item) => {
                  const categoryName = categoryMap.get(item.category_id)?.name || 'Carta';
                  const visual = resolveMenuItemVisual(item.name, categoryName);
                  const canSelectSpecial =
                    item.has_special_variant && item.special_price !== null;
                  const isSpecialSelected = canSelectSpecial
                    ? Boolean(variantChoice[item.id])
                    : false;
                  const displayedPrice =
                    isSpecialSelected && item.special_price !== null
                      ? item.special_price
                      : item.price;
                  const qty = getCartLineQty(item.id, isSpecialSelected);
                  const lineKey = `${item.id}:${isSpecialSelected ? 'special' : 'normal'}`;

                  return (
                    <article
                      key={item.id}
                      className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div className="aspect-[4/3] w-full bg-[#F3EFE6] overflow-hidden">
                        <SafeImage
                          src={visual.src}
                          alt={item.name}
                          fallbackTitle={item.name}
                          variant={visual.variant}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="p-5 flex flex-col flex-1">
                        {/* Unboxed Editorial Metadata */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mb-1.5">
                          <span className="text-[#525252]">{categoryName}</span>
                          {canSelectSpecial && (
                            <>
                              <span aria-hidden="true" className="text-[#525252]">
                                ·
                              </span>
                              <span className="font-semibold text-[#DC2626]">
                                Opción Especial disponible
                              </span>
                            </>
                          )}
                        </div>

                        <h2 className="font-editorial text-xl font-semibold text-[#141414] leading-snug">
                          {item.name}
                        </h2>

                        {item.description && (
                          <p className="mt-2 text-sm text-[#525252] leading-relaxed flex-1">
                            {item.description}
                          </p>
                        )}

                        {/* Normal vs Special Variant Selector */}
                        {canSelectSpecial && item.special_price !== null && (
                          <div className="mt-4">
                            <span className="block text-xs font-medium text-[#525252] mb-1.5">
                              Elige versión
                            </span>
                            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#FAF9F6] border border-[#E5E5E5] rounded-lg">
                              <button
                                type="button"
                                onClick={() =>
                                  setVariantChoice((prev) => ({ ...prev, [item.id]: false }))
                                }
                                className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                                  !isSpecialSelected
                                    ? 'bg-[#FFFFFF] text-[#141414] shadow-xs'
                                    : 'text-[#525252] hover:text-[#141414]'
                                }`}
                              >
                                Normal · {formatCOP(item.price)}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setVariantChoice((prev) => ({ ...prev, [item.id]: true }))
                                }
                                className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                                  isSpecialSelected
                                    ? 'bg-[#141414] text-[#FAF9F6] shadow-xs'
                                    : 'text-[#525252] hover:text-[#141414]'
                                }`}
                              >
                                Especial · {formatCOP(item.special_price)}
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="mt-5 pt-4 border-t border-[#E5E5E5] flex items-end justify-between gap-3">
                          <div>
                            <p className="text-base font-semibold text-[#141414] tabular-nums">
                              {formatCOP(displayedPrice)}
                            </p>
                            {isSpecialSelected && (
                              <p className="text-xs font-medium text-[#A67B14] mt-0.5">
                                Versión Especial
                              </p>
                            )}
                          </div>

                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => onAddToCart(item.id, isSpecialSelected)}
                              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#141414] text-[#FAF9F6] text-xs font-semibold hover:bg-[#2A2A2A] transition-colors whitespace-nowrap shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5 text-[#C8961E]" />
                              <span>Agregar</span>
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                aria-label={`Quitar uno de ${item.name}`}
                                onClick={() => onUpdateQuantity(lineKey, -1)}
                                className="w-9 h-9 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] flex items-center justify-center text-[#141414] hover:border-[#C8961E] transition-colors"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="w-7 text-center text-sm font-semibold text-[#141414] tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Agregar otro ${item.name}`}
                                onClick={() => onUpdateQuantity(lineKey, 1)}
                                className="w-9 h-9 rounded-md bg-[#141414] text-[#FAF9F6] flex items-center justify-center hover:bg-[#2A2A2A] transition-colors"
                              >
                                <Plus className="w-4 h-4 text-[#C8961E]" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Mobile Inline Checkout Block below Catalog */}
            <div className="mt-10 mb-14 lg:hidden bg-[#FFFFFF] border border-[#E5E5E5] rounded-2xl p-6 shadow-xs">
              {renderCartContent()}
            </div>
          </div>

          {/* Desktop Sticky Sidebar Cart */}
          <aside
            id="order-cart-summary"
            className="hidden lg:block lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 mb-16"
          >
            <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-2xl p-6 shadow-xs">
              {renderCartContent()}
            </div>
          </aside>
        </div>
      </div>

      {/* Animated Mobile Slide-Up Cart Sheet */}
      <AnimatePresence>
        {mobileCartOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Resumen del carrito"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-[#141414]/55 backdrop-blur-xs"
              onClick={() => setMobileCartOpen(false)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 bg-[#FFFFFF] rounded-t-2xl border-t border-[#E5E5E5] max-h-[88vh] overflow-y-auto p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  aria-label="Cerrar carrito"
                  onClick={() => setMobileCartOpen(false)}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-md text-[#141414] hover:bg-[#FAF9F6]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderCartContent()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

