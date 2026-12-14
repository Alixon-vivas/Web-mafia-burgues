export type NewsCategory = 'Lanzamientos' | 'Eventos' | 'Promociones';

export type PaymentMethod = 'Efectivo' | 'Nequi' | 'Bancolombia';

export type ReservationStatus = 'pendiente' | 'confirmada' | 'cancelada';

export type ApplicationStatus = 'nuevo' | 'revisado';

export type JobRoleOption =
  | 'Cocina / Parrilla'
  | 'Mesero / Atención'
  | 'Domiciliario'
  | 'Caja / Administración';

/** Row in Supabase `web_config` (id = 1) */
export interface WebConfigRow {
  id: number;
  logo_url: string | null;
  hero_banner_url: string | null;
  quienes_somos: string | null;
  mision: string | null;
  vision: string | null;
  horarios: string | null;
  whatsapp_numero: string | null;
  tiktok_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  email_empleo: string | null;
  updated_at?: string | null;
}

/** Resolved UI config combining Supabase values with editorial fallbacks */
export interface ResolvedWebConfig {
  id: number;
  brandName: string;
  logo_url: string | null;
  hero_banner_url: string;
  quienes_somos: string;
  mision: string;
  vision: string;
  horarios: string;
  whatsapp_numero: string | null;
  tiktok_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  email_empleo: string | null;
  location: string;
  address: string;
  heroHeadline: string;
  heroSubtitle: string;
}

/** Row in Supabase `web_noticias` */
export interface NewsArticleRow {
  id: string | number;
  titulo: string;
  categoria: string;
  imagen_url: string | null;
  resumen: string | null;
  contenido: string | null;
  created_at: string;
}

/** Row in Supabase `web_reservas` */
export interface ReservationRow {
  id: string | number;
  nombre_cliente: string;
  telefono: string;
  fecha: string;
  hora: string;
  personas: number;
  motivo: string | null;
  estado: ReservationStatus | string;
  created_at: string;
}

/** Row in Supabase `web_postulaciones` */
export interface JobApplicationRow {
  id: string | number;
  nombre: string;
  telefono: string;
  cargo: string;
  experiencia: string | null;
  disponibilidad: string | null;
  estado: ApplicationStatus | string;
  created_at: string;
}

/** Row in Supabase `categories` */
export interface CategoryRow {
  id: number;
  name: string;
  printer_station: string | null;
}

/** Row in Supabase `menu_items` */
export interface MenuItemRow {
  id: number;
  category_id: number;
  name: string;
  description: string | null;
  price: number;
  active: boolean;
  has_special_variant: boolean;
  special_price: number | null;
}

/** Gallery showcase item */
export interface GalleryItem {
  id: string;
  image: string;
  caption: string;
  category: string;
  imagePosition?: string;
}

/** Active cart line (supports normal vs special variant + per-dish notes) */
export interface CartLine {
  key: string; // `${menuItemId}:${isSpecial ? 'special' : 'normal'}`
  menuItemId: number;
  isSpecial: boolean;
  quantity: number;
  itemNotes: string;
}

export interface CustomerDeliveryInfo {
  fullName: string;
  phone: string;
  address: string;
  neighborhood: string;
  paymentMethod: PaymentMethod;
  kitchenNotes: string;
}

export interface SubmittedOrderReceipt {
  orderId: string;
  orderNumber: number;
  totalAmount: number;
  items: Array<{
    name: string;
    isSpecial: boolean;
    quantity: number;
    unitPrice: number;
    notes: string;
  }>;
  customer: CustomerDeliveryInfo;
  createdAt: string;
}
