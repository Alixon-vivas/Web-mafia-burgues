import {
  MEDIA_BUCKET,
  SUPABASE_URL,
  WEB_WAITER_ID,
  supabase,
} from '../lib/supabase';
import { DEFAULT_WEB_CONFIG, DEFAULT_WHATSAPP_NUMBER } from '../data/defaultConfig';
import {
  ApplicationStatus,
  CategoryRow,
  CustomerDeliveryInfo,
  JobApplicationRow,
  MenuItemRow,
  NewsArticleRow,
  ReservationRow,
  ReservationStatus,
  ResolvedWebConfig,
  SubmittedOrderReceipt,
  WebConfigRow,
} from '../types/mafia';

// ---------------------------------------------------------------------------
// Formatting, Safe URL & WhatsApp Utilities
// ---------------------------------------------------------------------------

export function formatCOP(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatSpanishDate(dateInput: string): string {
  if (!dateInput) return '';
  const dateOnly = dateInput.includes('T') ? dateInput.split('T')[0] : dateInput;
  const parts = dateOnly.split('-');
  if (parts.length === 3) {
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat('es-CO', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
    }
  }
  return dateInput;
}

/**
 * Validates and normalizes user-configured social URLs to block unsafe schemes (javascript:, data:).
 */
export function toSafeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isValidEmail(raw: string | null | undefined): boolean {
  if (!raw) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export function hasActiveWhatsapp(whatsappNumber: string | null | undefined): boolean {
  if (!whatsappNumber) return false;
  const digits = whatsappNumber.replace(/\D/g, '');
  return digits.length >= 10;
}

export function sanitizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('3')) {
    return `57${digits}`;
  }
  return digits;
}

export function buildWhatsappUrl(phoneNumber: string, message?: string): string {
  const clean = sanitizeWhatsappNumber(phoneNumber);
  if (!message) {
    return `https://wa.me/${clean}`;
  }
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

// ---------------------------------------------------------------------------
// 1. CONFIGURACIÓN GENERAL (tabla `web_config`, id = 1)
// ---------------------------------------------------------------------------

export function resolveWebConfig(row: WebConfigRow | null): ResolvedWebConfig {
  if (!row) return DEFAULT_WEB_CONFIG;

  const resolvedWhatsapp =
    row.whatsapp_numero === null || row.whatsapp_numero === undefined
      ? DEFAULT_WHATSAPP_NUMBER
      : row.whatsapp_numero.trim() || null;

  return {
    ...DEFAULT_WEB_CONFIG,
    id: row.id ?? 1,
    logo_url: row.logo_url?.trim() || null,
    hero_banner_url: row.hero_banner_url?.trim() || DEFAULT_WEB_CONFIG.hero_banner_url,
    quienes_somos: row.quienes_somos?.trim() || DEFAULT_WEB_CONFIG.quienes_somos,
    mision: row.mision?.trim() || DEFAULT_WEB_CONFIG.mision,
    vision: row.vision?.trim() || DEFAULT_WEB_CONFIG.vision,
    horarios: row.horarios?.trim() || DEFAULT_WEB_CONFIG.horarios,
    whatsapp_numero: resolvedWhatsapp,
    tiktok_url: toSafeExternalUrl(row.tiktok_url),
    instagram_url: toSafeExternalUrl(row.instagram_url),
    facebook_url: toSafeExternalUrl(row.facebook_url),
    email_empleo: row.email_empleo?.trim() || null,
  };
}

export async function fetchWebConfig(): Promise<{
  raw: WebConfigRow | null;
  resolved: ResolvedWebConfig;
}> {
  const { data, error } = await supabase
    .from('web_config')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo cargar la configuración general: ${error.message}`);
  }

  const row = (data as WebConfigRow | null) ?? null;
  return {
    raw: row,
    resolved: resolveWebConfig(row),
  };
}

export async function upsertWebConfig(payload: {
  logo_url: string | null;
  hero_banner_url: string | null;
  quienes_somos: string;
  mision: string;
  vision: string;
  horarios: string;
  whatsapp_numero: string | null;
  tiktok_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  email_empleo: string | null;
}): Promise<ResolvedWebConfig> {
  const { data, error } = await supabase
    .from('web_config')
    .upsert(
      {
        id: 1,
        logo_url: payload.logo_url || null,
        hero_banner_url: payload.hero_banner_url || null,
        quienes_somos: payload.quienes_somos.trim(),
        mision: payload.mision.trim(),
        vision: payload.vision.trim(),
        horarios: payload.horarios.trim(),
        whatsapp_numero: payload.whatsapp_numero?.trim() ?? '',
        tiktok_url: toSafeExternalUrl(payload.tiktok_url) ?? '',
        instagram_url: toSafeExternalUrl(payload.instagram_url) ?? '',
        facebook_url: toSafeExternalUrl(payload.facebook_url) ?? '',
        email_empleo: payload.email_empleo?.trim() ?? '',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (error) {
    throw new Error(`Error al guardar configuración en Supabase: ${error.message}`);
  }

  return resolveWebConfig(data as WebConfigRow);
}

// ---------------------------------------------------------------------------
// 2. IMÁGENES Y COMPRESIÓN (bucket público `web-media`)
// ---------------------------------------------------------------------------

export function compressImageToBlob(
  file: File,
  maxWidth = 1200,
  quality = 0.8
): Promise<{ blob: Blob; extension: 'webp' | 'jpg'; contentType: string }> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo seleccionado no es una imagen válida.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo procesar la imagen seleccionada.'));
    };

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Tu navegador no soporta compresión de imágenes en Canvas.'));
        return;
      }

      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob(
        (webpBlob) => {
          if (webpBlob && webpBlob.type === 'image/webp') {
            resolve({ blob: webpBlob, extension: 'webp', contentType: 'image/webp' });
            return;
          }
          canvas.toBlob(
            (jpegBlob) => {
              if (!jpegBlob) {
                reject(new Error('No se pudo generar la imagen comprimida.'));
                return;
              }
              resolve({ blob: jpegBlob, extension: 'jpg', contentType: 'image/jpeg' });
            },
            'image/jpeg',
            quality
          );
        },
        'image/webp',
        quality
      );
    };

    img.src = objectUrl;
  });
}

export function extractMediaPathFromUrl(publicUrl: string | null | undefined): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = publicUrl.slice(idx + marker.length).split('?')[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export async function uploadCompressedMedia(
  file: File,
  folder: 'logos' | 'banners' | 'noticias'
): Promise<string> {
  const { blob, extension, contentType } = await compressImageToBlob(file, 1200, 0.8);
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const filePath = `${folder}/${Date.now()}-${randomSuffix}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(filePath, blob, {
      contentType,
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`No se pudo subir la imagen al bucket ${MEDIA_BUCKET}: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(filePath);
  if (!data?.publicUrl) {
    return `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${filePath}`;
  }
  return data.publicUrl;
}

export async function removeMediaByPublicUrl(publicUrl: string | null | undefined): Promise<void> {
  const storagePath = extractMediaPathFromUrl(publicUrl);
  if (!storagePath) return;
  await supabase.storage.from(MEDIA_BUCKET).remove([storagePath]);
}

// ---------------------------------------------------------------------------
// 3. NOTICIAS (tabla `web_noticias`, máximo 5 activas)
// ---------------------------------------------------------------------------

export async function fetchNews(): Promise<NewsArticleRow[]> {
  const { data, error } = await supabase
    .from('web_noticias')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(5);

  if (error) {
    throw new Error(`No se pudieron cargar las noticias: ${error.message}`);
  }

  return (data as NewsArticleRow[]) || [];
}

export async function createNewsWithLimit(payload: {
  titulo: string;
  categoria: string;
  imagen_url: string | null;
  resumen: string;
  contenido: string;
}): Promise<NewsArticleRow[]> {
  const { data: existing, error: fetchError } = await supabase
    .from('web_noticias')
    .select('id, imagen_url, created_at')
    .order('created_at', { ascending: true });

  if (fetchError) {
    throw new Error(`Error al verificar límite de noticias: ${fetchError.message}`);
  }

  const rows = (existing as Array<{ id: string | number; imagen_url: string | null }>) || [];
  const excessCount = rows.length >= 5 ? rows.length - 4 : 0;

  if (excessCount > 0) {
    const oldestToRemove = rows.slice(0, excessCount);
    for (const oldRow of oldestToRemove) {
      if (oldRow.imagen_url) {
        await removeMediaByPublicUrl(oldRow.imagen_url);
      }
      const { error: delError } = await supabase
        .from('web_noticias')
        .delete()
        .eq('id', oldRow.id);
      if (delError) {
        throw new Error(`No se pudo eliminar la noticia más antigua: ${delError.message}`);
      }
    }
  }

  const { error: insertError } = await supabase.from('web_noticias').insert({
    titulo: payload.titulo.trim(),
    categoria: payload.categoria.trim(),
    imagen_url: payload.imagen_url || null,
    resumen: payload.resumen.trim(),
    contenido: payload.contenido.trim() || payload.resumen.trim(),
  });

  if (insertError) {
    throw new Error(`No se pudo publicar la noticia: ${insertError.message}`);
  }

  return fetchNews();
}

export async function updateNewsArticle(
  id: string | number,
  payload: {
    titulo: string;
    categoria: string;
    imagen_url: string | null;
    resumen: string;
    contenido: string;
  }
): Promise<NewsArticleRow[]> {
  const { error } = await supabase
    .from('web_noticias')
    .update({
      titulo: payload.titulo.trim(),
      categoria: payload.categoria.trim(),
      imagen_url: payload.imagen_url || null,
      resumen: payload.resumen.trim(),
      contenido: payload.contenido.trim() || payload.resumen.trim(),
    })
    .eq('id', id);

  if (error) {
    throw new Error(`No se pudo actualizar la noticia: ${error.message}`);
  }

  return fetchNews();
}

export async function deleteNewsArticle(article: NewsArticleRow): Promise<NewsArticleRow[]> {
  if (article.imagen_url) {
    await removeMediaByPublicUrl(article.imagen_url);
  }
  const { error } = await supabase.from('web_noticias').delete().eq('id', article.id);
  if (error) {
    throw new Error(`No se pudo eliminar la noticia: ${error.message}`);
  }
  return fetchNews();
}

// ---------------------------------------------------------------------------
// 4. RESERVAS DE MESA (tabla `web_reservas`)
// ---------------------------------------------------------------------------

export async function createReservation(payload: {
  nombre_cliente: string;
  telefono: string;
  fecha: string;
  hora: string;
  personas: number;
  motivo: string;
}): Promise<ReservationRow> {
  const { data, error } = await supabase
    .from('web_reservas')
    .insert({
      nombre_cliente: payload.nombre_cliente.trim(),
      telefono: payload.telefono.trim(),
      fecha: payload.fecha,
      hora: payload.hora,
      personas: payload.personas,
      motivo: payload.motivo.trim() || 'Cena casual',
      estado: 'pendiente',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(`No se pudo registrar la reserva: ${error.message}`);
  }

  return data as ReservationRow;
}

export async function fetchReservations(): Promise<ReservationRow[]> {
  const { data, error } = await supabase
    .from('web_reservas')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`No se pudieron cargar las reservas: ${error.message}`);
  }

  return (data as ReservationRow[]) || [];
}

export async function updateReservationStatus(
  id: string | number,
  estado: ReservationStatus
): Promise<ReservationRow[]> {
  const { error } = await supabase
    .from('web_reservas')
    .update({ estado })
    .eq('id', id);

  if (error) {
    throw new Error(`No se pudo actualizar el estado de la reserva: ${error.message}`);
  }

  return fetchReservations();
}

// ---------------------------------------------------------------------------
// 5. MENÚ EN VIVO Y PEDIDOS EN TIEMPO REAL (`categories`, `menu_items`, `orders`, `order_items`)
// ---------------------------------------------------------------------------

export async function fetchLiveMenu(includeInactive = false): Promise<{
  categories: CategoryRow[];
  items: MenuItemRow[];
}> {
  const catQuery = supabase
    .from('categories')
    .select('id, name, printer_station')
    .order('id', { ascending: true });

  let itemQuery = supabase
    .from('menu_items')
    .select('id, category_id, name, description, price, active, has_special_variant, special_price')
    .order('id', { ascending: true });

  if (!includeInactive) {
    itemQuery = itemQuery.eq('active', true);
  }

  const [{ data: cats, error: catError }, { data: items, error: itemError }] = await Promise.all([
    catQuery,
    itemQuery,
  ]);

  if (catError) {
    throw new Error(`No se pudieron cargar las categorías del menú: ${catError.message}`);
  }
  if (itemError) {
    throw new Error(`No se pudieron cargar los productos del menú: ${itemError.message}`);
  }

  return {
    categories: (cats as CategoryRow[]) || [],
    items: ((items as MenuItemRow[]) || []).map((item) => ({
      ...item,
      price: Number(item.price) || 0,
      special_price: item.special_price !== null ? Number(item.special_price) : null,
      has_special_variant: Boolean(item.has_special_variant),
      active: Boolean(item.active),
    })),
  };
}

export async function saveMenuItem(
  item: Omit<MenuItemRow, 'id'> & { id?: number }
): Promise<void> {
  const payload = {
    category_id: item.category_id,
    name: item.name.trim(),
    description: item.description?.trim() || null,
    price: Math.max(0, Number(item.price) || 0),
    active: item.active,
    has_special_variant: item.has_special_variant,
    special_price:
      item.has_special_variant && item.special_price !== null
        ? Math.max(0, Number(item.special_price) || 0)
        : null,
  };

  if (item.id) {
    const { error } = await supabase.from('menu_items').update(payload).eq('id', item.id);
    if (error) throw new Error(`Error al actualizar producto: ${error.message}`);
  } else {
    const { error } = await supabase.from('menu_items').insert(payload);
    if (error) throw new Error(`Error al crear producto: ${error.message}`);
  }
}

export async function toggleMenuItemActive(id: number, active: boolean): Promise<void> {
  const { error } = await supabase.from('menu_items').update({ active }).eq('id', id);
  if (error) throw new Error(`Error al actualizar disponibilidad: ${error.message}`);
}

export async function submitWebOrder(params: {
  lines: Array<{
    menuItem: MenuItemRow;
    isSpecial: boolean;
    quantity: number;
    unitPrice: number;
    itemNotes: string;
  }>;
  customer: CustomerDeliveryInfo;
  totalAmount: number;
}): Promise<SubmittedOrderReceipt> {
  const { lines, customer, totalAmount } = params;

  const fullAddress = customer.neighborhood.trim()
    ? `${customer.address.trim()}, Barrio ${customer.neighborhood.trim()}`
    : customer.address.trim();

  const orderHeaderNotes = `WEB DOMICILIO | Cliente: ${customer.fullName.trim()} | Tel: ${customer.phone.trim()} | Dir: ${fullAddress} | Pago: ${customer.paymentMethod} | Nota: ${customer.kitchenNotes.trim() || 'Sin notas adicionales'}`;

  const { data: orderData, error: orderError } = await supabase
    .from('orders')
    .insert({
      order_type: 'takeaway',
      waiter_id: WEB_WAITER_ID,
      table_id: null,
      status: 'open',
      total_amount: totalAmount,
      notes: orderHeaderNotes,
    })
    .select('id, order_number, created_at')
    .single();

  if (orderError || !orderData) {
    throw new Error(
      `No se pudo registrar el pedido en la base de datos: ${orderError?.message || 'Error desconocido'}`
    );
  }

  const createdOrder = orderData as { id: string; order_number: number; created_at: string };

  const orderItemsPayload = lines.map((line) => {
    const notesParts: string[] = [];
    if (line.isSpecial) {
      notesParts.push('Versión Especial');
    }
    if (line.itemNotes.trim()) {
      notesParts.push(line.itemNotes.trim());
    }
    return {
      order_id: createdOrder.id,
      menu_item_id: line.menuItem.id,
      quantity: line.quantity,
      unit_price: line.unitPrice,
      status: 'pending',
      notes: notesParts.length > 0 ? notesParts.join(' · ') : null,
    };
  });

  const { error: itemsError } = await supabase.from('order_items').insert(orderItemsPayload);

  if (itemsError) {
    await supabase.from('orders').delete().eq('id', createdOrder.id);
    throw new Error(`No se pudieron registrar los productos del pedido: ${itemsError.message}`);
  }

  return {
    orderId: createdOrder.id,
    orderNumber: createdOrder.order_number,
    totalAmount,
    items: lines.map((l) => ({
      name: l.menuItem.name,
      isSpecial: l.isSpecial,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      notes: l.itemNotes.trim(),
    })),
    customer: {
      ...customer,
      fullName: customer.fullName.trim(),
      phone: customer.phone.trim(),
      address: customer.address.trim(),
      neighborhood: customer.neighborhood.trim(),
      kitchenNotes: customer.kitchenNotes.trim(),
    },
    createdAt: createdOrder.created_at || new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// 6. AUTENTICACIÓN DE ADMINISTRADOR (tabla `users` — Usuario + PIN)
// ---------------------------------------------------------------------------

function normalizeIdentifier(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLowerCase();
}

export async function verifyAdminCredentials(
  username: string,
  pin: string
): Promise<{ valid: boolean; adminName?: string }> {
  const normalizedInputUser = normalizeIdentifier(username);
  const trimmedPin = pin.trim();

  if (!normalizedInputUser || !trimmedPin) {
    return { valid: false };
  }

  // Exact parameterized filter on role, active, and pin_hash in DB without returning pin_hash
  const { data, error } = await supabase
    .from('users')
    .select('id, name, role')
    .eq('role', 'admin')
    .eq('active', true)
    .eq('pin_hash', trimmedPin);

  if (error) {
    throw new Error('No se pudo verificar el acceso en este momento. Intenta nuevamente.');
  }

  const rows = (data as Array<{ id: string; name?: string | null; role: string }>) || [];
  const matched = rows.find(
    (row) => row.name && normalizeIdentifier(row.name) === normalizedInputUser
  );

  if (!matched) {
    return { valid: false };
  }

  return {
    valid: true,
    adminName: matched.name?.trim() || undefined,
  };
}

// ---------------------------------------------------------------------------
// 7. POSTULACIONES LABORALES (tabla `web_postulaciones`)
// ---------------------------------------------------------------------------

export async function createJobApplication(payload: {
  nombre: string;
  telefono: string;
  cargo: string;
  experiencia: string;
  disponibilidad: string;
}): Promise<JobApplicationRow> {
  const { data, error } = await supabase
    .from('web_postulaciones')
    .insert({
      nombre: payload.nombre.trim(),
      telefono: payload.telefono.trim(),
      cargo: payload.cargo.trim(),
      experiencia: payload.experiencia.trim(),
      disponibilidad: payload.disponibilidad.trim(),
      estado: 'nuevo',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(`No se pudo registrar tu postulación: ${error.message}`);
  }

  return data as JobApplicationRow;
}

export async function fetchJobApplications(): Promise<JobApplicationRow[]> {
  const { data, error } = await supabase
    .from('web_postulaciones')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`No se pudieron cargar las postulaciones: ${error.message}`);
  }

  return (data as JobApplicationRow[]) || [];
}

export async function updateJobApplicationStatus(
  id: string | number,
  estado: ApplicationStatus
): Promise<JobApplicationRow[]> {
  const { error } = await supabase
    .from('web_postulaciones')
    .update({ estado })
    .eq('id', id);

  if (error) {
    throw new Error(`No se pudo actualizar la postulación: ${error.message}`);
  }

  return fetchJobApplications();
}

export async function deleteJobApplication(id: string | number): Promise<JobApplicationRow[]> {
  const { error } = await supabase.from('web_postulaciones').delete().eq('id', id);
  if (error) {
    throw new Error(`No se pudo eliminar la postulación: ${error.message}`);
  }
  return fetchJobApplications();
}
