import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Briefcase,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  MessageCircle,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
  XCircle,
} from 'lucide-react';
import {
  ApplicationStatus,
  CategoryRow,
  JobApplicationRow,
  MenuItemRow,
  NewsArticleRow,
  NewsCategory,
  ReservationRow,
  ReservationStatus,
  ResolvedWebConfig,
} from '../types/mafia';
import {
  buildWhatsappUrl,
  createNewsWithLimit,
  deleteJobApplication,
  deleteNewsArticle,
  fetchJobApplications,
  fetchLiveMenu,
  fetchReservations,
  formatCOP,
  formatSpanishDate,
  saveMenuItem,
  toggleMenuItemActive,
  updateJobApplicationStatus,
  updateNewsArticle,
  updateReservationStatus,
  uploadCompressedMedia,
  upsertWebConfig,
  verifyAdminCredentials,
} from '../services/supabaseService';
import { BrandMark } from './BrandMark';
import { SafeImage } from './SafeImage';

interface AdminPanelProps {
  isOpen: boolean;
  config: ResolvedWebConfig;
  news: NewsArticleRow[];
  onConfigUpdated: (next: ResolvedWebConfig) => void;
  onNewsUpdated: (next: NewsArticleRow[]) => void;
  onMenuUpdated: () => Promise<void>;
  onClose: () => void;
}

type AdminTab = 'config' | 'news' | 'reservations' | 'jobs' | 'menu';
type ReservationFilter = 'todas' | ReservationStatus;
type JobFilter = 'todas' | ApplicationStatus;

const NEWS_CATEGORIES: NewsCategory[] = ['Lanzamientos', 'Eventos', 'Promociones'];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  config,
  news,
  onConfigUpdated,
  onNewsUpdated,
  onMenuUpdated,
  onClose,
}) => {
  const [authenticated, setAuthenticated] = useState(false);
  const [adminName, setAdminName] = useState<string | null>(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [verifyingAuth, setVerifyingAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('config');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Tab 1: web_config draft (including social URLs & email_empleo)
  const [configDraft, setConfigDraft] = useState({
    logo_url: config.logo_url || '',
    hero_banner_url: config.hero_banner_url || '',
    quienes_somos: config.quienes_somos,
    mision: config.mision,
    vision: config.vision,
    horarios: config.horarios,
    whatsapp_numero: config.whatsapp_numero || '',
    tiktok_url: config.tiktok_url || '',
    instagram_url: config.instagram_url || '',
    facebook_url: config.facebook_url || '',
    email_empleo: config.email_empleo || '',
  });
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  // Tab 2: web_noticias
  const [editingNews, setEditingNews] = useState<{
    id?: string | number;
    titulo: string;
    categoria: string;
    imagen_url: string;
    resumen: string;
    contenido: string;
  } | null>(null);
  const [uploadingNewsImage, setUploadingNewsImage] = useState(false);
  const [savingNews, setSavingNews] = useState(false);

  // Tab 3: web_reservas
  const [reservations, setReservations] = useState<ReservationRow[]>([]);
  const [reservationsLoading, setReservationsLoading] = useState(false);
  const [reservationFilter, setReservationFilter] = useState<ReservationFilter>('todas');
  const [updatingReservationId, setUpdatingReservationId] = useState<string | number | null>(null);

  // Tab 4: web_postulaciones (Trabajo)
  const [applications, setApplications] = useState<JobApplicationRow[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [jobFilter, setJobFilter] = useState<JobFilter>('todas');
  const [updatingJobId, setUpdatingJobId] = useState<string | number | null>(null);

  // Tab 5: menu_items (live POS menu)
  const [adminCategories, setAdminCategories] = useState<CategoryRow[]>([]);
  const [adminMenuItems, setAdminMenuItems] = useState<MenuItemRow[]>([]);
  const [menuLoading, setMenuLoading] = useState(false);
  const [editingItem, setEditingItem] = useState<{
    id?: number;
    category_id: number;
    name: string;
    description: string;
    price: number;
    active: boolean;
    has_special_variant: boolean;
    special_price: number | null;
  } | null>(null);
  const [savingMenuItem, setSavingMenuItem] = useState(false);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    setConfigDraft({
      logo_url: config.logo_url || '',
      hero_banner_url: config.hero_banner_url || '',
      quienes_somos: config.quienes_somos,
      mision: config.mision,
      vision: config.vision,
      horarios: config.horarios,
      whatsapp_numero: config.whatsapp_numero || '',
      tiktok_url: config.tiktok_url || '',
      instagram_url: config.instagram_url || '',
      facebook_url: config.facebook_url || '',
      email_empleo: config.email_empleo || '',
    });
  }, [config]);

  const loadReservations = useCallback(async () => {
    setReservationsLoading(true);
    try {
      const data = await fetchReservations();
      setReservations(data);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Error cargando reservas.');
    } finally {
      setReservationsLoading(false);
    }
  }, [notify]);

  const loadApplications = useCallback(async () => {
    setApplicationsLoading(true);
    try {
      const data = await fetchJobApplications();
      setApplications(data);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Error cargando postulaciones.');
    } finally {
      setApplicationsLoading(false);
    }
  }, [notify]);

  const loadAdminMenu = useCallback(async () => {
    setMenuLoading(true);
    try {
      const { categories, items } = await fetchLiveMenu(true);
      setAdminCategories(categories);
      setAdminMenuItems(items);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Error cargando menú en vivo.');
    } finally {
      setMenuLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (!isOpen) {
      setPinInput('');
      setAuthError('');
      setFeedback(null);
      setEditingNews(null);
      setEditingItem(null);
      return;
    }
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !authenticated) return;
    if (activeTab === 'reservations') {
      void loadReservations();
    }
    if (activeTab === 'jobs') {
      void loadApplications();
    }
    if (activeTab === 'menu') {
      void loadAdminMenu();
    }
  }, [isOpen, authenticated, activeTab, loadReservations, loadApplications, loadAdminMenu]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userVal = usernameInput.trim();
    const pinVal = pinInput.trim();

    if (!userVal) {
      setAuthError('Ingresa tu usuario de administrador.');
      return;
    }
    if (!pinVal) {
      setAuthError('Ingresa tu PIN de acceso.');
      return;
    }

    setVerifyingAuth(true);
    setAuthError('');
    try {
      const result = await verifyAdminCredentials(userVal, pinVal);
      if (result.valid) {
        setAuthenticated(true);
        setAdminName(result.adminName || userVal);
        setUsernameInput('');
        setPinInput('');
        setAuthError('');
      } else {
        setAuthError('Usuario o PIN incorrectos, o cuenta sin permisos activos de administrador.');
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No se pudo validar el acceso en este momento. Intenta nuevamente.'
      );
    } finally {
      setVerifyingAuth(false);
    }
  };

  // --- Tab 1 Handlers (web_config + web-media) ---
  const handleUploadLogo = async (file: File | undefined) => {
    if (!file) return;
    setUploadingLogo(true);
    try {
      const publicUrl = await uploadCompressedMedia(file, 'logos');
      setConfigDraft((prev) => ({ ...prev, logo_url: publicUrl }));
      notify('success', 'Logo comprimido y subido a web-media. Recuerda guardar los cambios.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Error al subir el logotipo.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleUploadBanner = async (file: File | undefined) => {
    if (!file) return;
    setUploadingBanner(true);
    try {
      const publicUrl = await uploadCompressedMedia(file, 'banners');
      setConfigDraft((prev) => ({ ...prev, hero_banner_url: publicUrl }));
      notify('success', 'Banner comprimido y subido a web-media. Recuerda guardar los cambios.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Error al subir el banner.');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const updated = await upsertWebConfig({
        logo_url: configDraft.logo_url.trim() || null,
        hero_banner_url: configDraft.hero_banner_url.trim() || null,
        quienes_somos: configDraft.quienes_somos,
        mision: configDraft.mision,
        vision: configDraft.vision,
        horarios: configDraft.horarios,
        whatsapp_numero: configDraft.whatsapp_numero.trim() || null,
        tiktok_url: configDraft.tiktok_url.trim() || null,
        instagram_url: configDraft.instagram_url.trim() || null,
        facebook_url: configDraft.facebook_url.trim() || null,
        email_empleo: configDraft.email_empleo.trim() || null,
      });
      onConfigUpdated(updated);
      notify('success', 'Configuración general, redes y empleo guardados en Supabase.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Error al guardar configuración.');
    } finally {
      setSavingConfig(false);
    }
  };

  // --- Tab 2 Handlers (web_noticias max 5) ---
  const handleUploadNewsImage = async (file: File | undefined) => {
    if (!file || !editingNews) return;
    setUploadingNewsImage(true);
    try {
      const publicUrl = await uploadCompressedMedia(file, 'noticias');
      setEditingNews((prev) => (prev ? { ...prev, imagen_url: publicUrl } : null));
      notify('success', 'Imagen de noticia comprimida y subida al bucket web-media.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Error al subir imagen de noticia.');
    } finally {
      setUploadingNewsImage(false);
    }
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNews) return;
    if (!editingNews.titulo.trim() || !editingNews.resumen.trim()) {
      notify('error', 'Completa el título y el resumen de la publicación.');
      return;
    }

    setSavingNews(true);
    try {
      let nextList: NewsArticleRow[];
      if (editingNews.id !== undefined) {
        nextList = await updateNewsArticle(editingNews.id, {
          titulo: editingNews.titulo,
          categoria: editingNews.categoria,
          imagen_url: editingNews.imagen_url || null,
          resumen: editingNews.resumen,
          contenido: editingNews.contenido,
        });
        notify('success', 'Noticia actualizada en Supabase.');
      } else {
        const hadMax = news.length >= 5;
        nextList = await createNewsWithLimit({
          titulo: editingNews.titulo,
          categoria: editingNews.categoria,
          imagen_url: editingNews.imagen_url || null,
          resumen: editingNews.resumen,
          contenido: editingNews.contenido,
        });
        notify(
          'success',
          hadMax
            ? 'Noticia publicada. Se eliminó automáticamente la publicación más antigua para mantener el límite de 5.'
            : 'Noticia publicada correctamente en Supabase.'
        );
      }
      onNewsUpdated(nextList);
      setEditingNews(null);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Error al guardar la noticia.');
    } finally {
      setSavingNews(false);
    }
  };

  const handleDeleteNews = async (article: NewsArticleRow) => {
    setSavingNews(true);
    try {
      const nextList = await deleteNewsArticle(article);
      onNewsUpdated(nextList);
      notify('success', 'Noticia e imagen asociada eliminadas.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Error al eliminar la noticia.');
    } finally {
      setSavingNews(false);
    }
  };

  // --- Tab 3 Handlers (web_reservas) ---
  const handleChangeReservationStatus = async (
    id: string | number,
    estado: ReservationStatus
  ) => {
    setUpdatingReservationId(id);
    try {
      const next = await updateReservationStatus(id, estado);
      setReservations(next);
      notify(
        'success',
        estado === 'confirmada' ? 'Reserva confirmada.' : 'Reserva marcada como cancelada.'
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'No se pudo actualizar la reserva.');
    } finally {
      setUpdatingReservationId(null);
    }
  };

  // --- Tab 4 Handlers (web_postulaciones / Trabajo) ---
  const handleMarkApplicationReviewed = async (id: string | number) => {
    setUpdatingJobId(id);
    try {
      const next = await updateJobApplicationStatus(id, 'revisado');
      setApplications(next);
      notify('success', 'Postulación marcada como revisada.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'No se pudo actualizar la postulación.');
    } finally {
      setUpdatingJobId(null);
    }
  };

  const handleDeleteApplication = async (id: string | number) => {
    setUpdatingJobId(id);
    try {
      const next = await deleteJobApplication(id);
      setApplications(next);
      notify('success', 'Postulación eliminada.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'No se pudo eliminar la postulación.');
    } finally {
      setUpdatingJobId(null);
    }
  };

  // --- Tab 5 Handlers (menu_items) ---
  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    if (!editingItem.name.trim()) {
      notify('error', 'El producto necesita un nombre.');
      return;
    }
    setSavingMenuItem(true);
    try {
      await saveMenuItem({
        id: editingItem.id,
        category_id: editingItem.category_id,
        name: editingItem.name,
        description: editingItem.description || null,
        price: editingItem.price,
        active: editingItem.active,
        has_special_variant: editingItem.has_special_variant,
        special_price: editingItem.has_special_variant ? editingItem.special_price : null,
      });
      await Promise.all([loadAdminMenu(), onMenuUpdated()]);
      setEditingItem(null);
      notify('success', 'Producto guardado en la carta en vivo.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Error al guardar el producto.');
    } finally {
      setSavingMenuItem(false);
    }
  };

  const handleToggleItemActive = async (item: MenuItemRow) => {
    try {
      await toggleMenuItemActive(item.id, !item.active);
      await Promise.all([loadAdminMenu(), onMenuUpdated()]);
      notify(
        'success',
        !item.active ? `${item.name} activado en carta.` : `${item.name} desactivado.`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'No se pudo cambiar el estado.');
    }
  };

  const filteredReservations = reservations.filter((r) =>
    reservationFilter === 'todas' ? true : r.estado === reservationFilter
  );

  const filteredApplications = applications.filter((a) =>
    jobFilter === 'todas' ? true : a.estado === jobFilter
  );

  const TABS: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'config', label: 'Configuración', icon: <Settings className="w-4 h-4" /> },
    { id: 'news', label: 'Noticias', icon: <Newspaper className="w-4 h-4" /> },
    { id: 'reservations', label: 'Reservas', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'jobs', label: 'Trabajo', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'menu', label: 'Menú en Vivo', icon: <UtensilsCrossed className="w-4 h-4" /> },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={authenticated ? 'Panel de Administración Mafia Burger' : 'Iniciar Sesión'}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#141414]/65 backdrop-blur-xs"
            onClick={onClose}
          />

          {!authenticated ? (
            <motion.div
              key="admin-login-modal"
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 m-4 bg-[#FFFFFF] border border-[#E5E5E5] rounded-2xl max-w-sm w-full p-7 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-md bg-[#FAF9F6] border border-[#E5E5E5] flex items-center justify-center">
                    <Lock className="w-4 h-4 text-[#C8961E]" />
                  </span>
                  <h2 className="font-editorial text-xl font-semibold text-[#141414]">
                    Iniciar Sesión
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Cerrar ventana"
                  onClick={onClose}
                  className="w-9 h-9 rounded-md flex items-center justify-center text-[#525252] hover:bg-[#FAF9F6]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-[#525252] mb-5">
                Acceso exclusivo para administradores de {config.brandName}. Ingresa tu usuario y
                PIN personal.
              </p>

              <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-user-identifier"
                    className="block text-xs font-medium text-[#141414] mb-1.5"
                  >
                    Usuario
                  </label>
                  <input
                    id="admin-user-identifier"
                    name="mafia-admin-user"
                    type="text"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    autoFocus
                    disabled={verifyingAuth}
                    value={usernameInput}
                    onChange={(e) => {
                      setUsernameInput(e.target.value);
                      setAuthError('');
                    }}
                    placeholder="Nombre de usuario"
                    className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-pin-code"
                    className="block text-xs font-medium text-[#141414] mb-1.5"
                  >
                    PIN
                  </label>
                  <input
                    id="admin-pin-code"
                    name="mafia-admin-pin"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    disabled={verifyingAuth}
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value);
                      setAuthError('');
                    }}
                    placeholder="••••••"
                    className="w-full px-4 py-3 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-center text-lg tracking-[0.35em] font-semibold text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] disabled:opacity-60"
                  />
                </div>

                {authError && <p className="text-xs text-[#DC2626]">{authError}</p>}

                <button
                  type="submit"
                  disabled={verifyingAuth}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] disabled:opacity-60 transition-colors"
                >
                  {verifyingAuth && <Loader2 className="w-4 h-4 animate-spin text-[#C8961E]" />}
                  <span>{verifyingAuth ? 'Verificando acceso...' : 'Ingresar al panel'}</span>
                </button>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="admin-dashboard-modal"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 bg-[#FAF9F6] w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-5xl sm:rounded-2xl border border-[#E5E5E5] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Admin Header */}
              <div className="px-5 sm:px-6 h-16 bg-[#FFFFFF] border-b border-[#E5E5E5] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <BrandMark
                    logoImage={config.logo_url}
                    brandName={config.brandName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <h2 className="font-editorial text-lg font-semibold text-[#141414] truncate">
                      Panel de Administración{adminName ? ` · ${adminName}` : ''}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthenticated(false);
                      setAdminName(null);
                      setUsernameInput('');
                      setPinInput('');
                    }}
                    className="px-3 py-2 text-xs font-medium text-[#525252] hover:text-[#141414] transition-colors whitespace-nowrap"
                  >
                    Cerrar sesión
                  </button>
                  <button
                    type="button"
                    aria-label="Cerrar panel de administración"
                    onClick={onClose}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E5E5E5] text-[#141414] hover:border-[#C8961E] transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="px-4 sm:px-6 py-3 bg-[#FFFFFF] border-b border-[#E5E5E5] overflow-x-auto shrink-0">
                <div className="inline-flex items-center gap-1 p-1 bg-[#FAF9F6] border border-[#E5E5E5] rounded-lg">
                  {TABS.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setEditingNews(null);
                          setEditingItem(null);
                        }}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#141414] text-[#FAF9F6]'
                            : 'text-[#525252] hover:text-[#141414]'
                        }`}
                      >
                        <span className={active ? 'text-[#C8961E]' : ''}>{tab.icon}</span>
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Status Feedback Banner */}
              {feedback && (
                <div
                  role="status"
                  className={`px-6 py-3 text-sm font-medium flex items-center gap-2 border-b shrink-0 ${
                    feedback.type === 'success'
                      ? 'bg-[#FFFDF5] text-[#141414] border-[#C8961E]/30'
                      : 'bg-[#FEF2F2] text-[#DC2626] border-[#DC2626]/20'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <Check className="w-4 h-4 shrink-0 text-[#A67B14]" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 text-[#DC2626]" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-7">
                {/* TAB 1: CONFIGURACIÓN GENERAL (web_config id = 1) */}
                {activeTab === 'config' && (
                  <form onSubmit={handleSaveConfig} className="space-y-6 max-w-3xl">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {/* Logo Upload */}
                      <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 space-y-3">
                        <p className="text-sm font-semibold text-[#141414]">Logotipo (web-media)</p>
                        <div className="flex items-center gap-4">
                          <BrandMark
                            logoImage={configDraft.logo_url || null}
                            brandName={config.brandName}
                          />
                          <div className="flex flex-wrap gap-2">
                            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-xs font-semibold text-[#141414] hover:border-[#C8961E] transition-colors">
                              {uploadingLogo ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C8961E]" />
                              ) : (
                                <Upload className="w-3.5 h-3.5 text-[#C8961E]" />
                              )}
                              <span>{uploadingLogo ? 'Subiendo...' : 'Subir logo'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploadingLogo}
                                className="hidden"
                                onChange={(e) => {
                                  void handleUploadLogo(e.target.files?.[0]);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            {configDraft.logo_url && (
                              <button
                                type="button"
                                onClick={() => setConfigDraft((prev) => ({ ...prev, logo_url: '' }))}
                                className="px-3 py-2 text-xs font-medium text-[#525252] hover:text-[#DC2626]"
                              >
                                Usar emblema MB
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Hero Banner Upload */}
                      <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 space-y-3">
                        <p className="text-sm font-semibold text-[#141414]">
                          Banner Principal (web-media)
                        </p>
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-12 rounded-md overflow-hidden border border-[#E5E5E5] shrink-0">
                            <SafeImage
                              src={configDraft.hero_banner_url}
                              alt="Vista previa portada"
                            />
                          </div>
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-xs font-semibold text-[#141414] hover:border-[#C8961E] transition-colors">
                            {uploadingBanner ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C8961E]" />
                            ) : (
                              <Upload className="w-3.5 h-3.5 text-[#C8961E]" />
                            )}
                            <span>{uploadingBanner ? 'Subiendo...' : 'Cambiar banner'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingBanner}
                              className="hidden"
                              onChange={(e) => {
                                void handleUploadBanner(e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Dedicated Section: Redes Sociales y Empleo */}
                    <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 sm:p-6 space-y-4">
                      <div>
                        <p className="font-editorial text-lg font-semibold text-[#141414]">
                          Redes Sociales y Empleo
                        </p>
                        <p className="text-xs text-[#525252] mt-0.5">
                          Los enlaces configurados aquí se sincronizan en vivo con el menú del logo.
                          Si dejas una red en blanco, su ícono se oculta automáticamente.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="cfg-tiktok"
                            className="block text-xs font-medium text-[#141414] mb-1"
                          >
                            Enlace de TikTok
                          </label>
                          <input
                            id="cfg-tiktok"
                            type="url"
                            value={configDraft.tiktok_url}
                            onChange={(e) =>
                              setConfigDraft((prev) => ({ ...prev, tiktok_url: e.target.value }))
                            }
                            placeholder="https://tiktok.com/@mafiaburger"
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="cfg-instagram"
                            className="block text-xs font-medium text-[#141414] mb-1"
                          >
                            Enlace de Instagram
                          </label>
                          <input
                            id="cfg-instagram"
                            type="url"
                            value={configDraft.instagram_url}
                            onChange={(e) =>
                              setConfigDraft((prev) => ({
                                ...prev,
                                instagram_url: e.target.value,
                              }))
                            }
                            placeholder="https://instagram.com/mafiaburger"
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="cfg-facebook"
                            className="block text-xs font-medium text-[#141414] mb-1"
                          >
                            Enlace de Facebook
                          </label>
                          <input
                            id="cfg-facebook"
                            type="url"
                            value={configDraft.facebook_url}
                            onChange={(e) =>
                              setConfigDraft((prev) => ({ ...prev, facebook_url: e.target.value }))
                            }
                            placeholder="https://facebook.com/mafiaburger"
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="cfg-email-empleo"
                            className="block text-xs font-medium text-[#141414] mb-1"
                          >
                            Correo para recibir hojas de vida / CV
                          </label>
                          <input
                            id="cfg-email-empleo"
                            type="email"
                            value={configDraft.email_empleo}
                            onChange={(e) =>
                              setConfigDraft((prev) => ({ ...prev, email_empleo: e.target.value }))
                            }
                            placeholder="talento@mafiaburger.co"
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Identity, Hours & WhatsApp */}
                    <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 sm:p-6 space-y-4">
                      <p className="font-editorial text-lg font-semibold text-[#141414]">
                        Identidad, Horarios y WhatsApp
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-[#141414] mb-1">
                            Número oficial de WhatsApp
                          </label>
                          <input
                            type="text"
                            value={configDraft.whatsapp_numero}
                            onChange={(e) =>
                              setConfigDraft((prev) => ({
                                ...prev,
                                whatsapp_numero: e.target.value,
                              }))
                            }
                            placeholder="Ej. 573018143115 (vacío = ocultar botón)"
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm tabular-nums focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          />
                          <p className="mt-1 text-xs text-[#525252]">
                            Controla el botón flotante de WhatsApp y enlaces directos.
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#141414] mb-1">
                            Horarios de atención
                          </label>
                          <input
                            type="text"
                            value={configDraft.horarios}
                            onChange={(e) =>
                              setConfigDraft((prev) => ({ ...prev, horarios: e.target.value }))
                            }
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#141414] mb-1">
                          Quiénes Somos (Nuestra Historia)
                        </label>
                        <textarea
                          rows={4}
                          value={configDraft.quienes_somos}
                          onChange={(e) =>
                            setConfigDraft((prev) => ({ ...prev, quienes_somos: e.target.value }))
                          }
                          className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-[#141414] mb-1">
                            Misión
                          </label>
                          <textarea
                            rows={4}
                            value={configDraft.mision}
                            onChange={(e) =>
                              setConfigDraft((prev) => ({ ...prev, mision: e.target.value }))
                            }
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#141414] mb-1">
                            Visión
                          </label>
                          <textarea
                            rows={4}
                            value={configDraft.vision}
                            onChange={(e) =>
                              setConfigDraft((prev) => ({ ...prev, vision: e.target.value }))
                            }
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingConfig || uploadingLogo || uploadingBanner}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] disabled:opacity-60 transition-colors"
                    >
                      {savingConfig ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#C8961E]" />
                      ) : (
                        <Save className="w-4 h-4 text-[#C8961E]" />
                      )}
                      <span>{savingConfig ? 'Guardando...' : 'Guardar configuración general'}</span>
                    </button>
                  </form>
                )}

                {/* TAB 2: NOTICIAS (web_noticias, máx. 5) */}
                {activeTab === 'news' && (
                  <div className="space-y-6">
                    {editingNews ? (
                      <form
                        onSubmit={handleSaveNews}
                        className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-6 space-y-4 max-w-2xl"
                      >
                        <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5]">
                          <h3 className="font-editorial text-xl font-semibold text-[#141414]">
                            {editingNews.id !== undefined
                              ? 'Editar noticia'
                              : 'Publicar nueva noticia'}
                          </h3>
                          <button
                            type="button"
                            onClick={() => setEditingNews(null)}
                            className="text-xs font-medium text-[#525252] hover:text-[#141414]"
                          >
                            Cancelar
                          </button>
                        </div>

                        {editingNews.id === undefined && news.length >= 5 && (
                          <p className="text-xs text-[#A67B14] bg-[#FFFDF5] border border-[#C8961E]/30 rounded-md px-3.5 py-2.5">
                            Ya existen 5 noticias activas. Al publicar esta nueva noticia se
                            eliminará automáticamente la más antigua junto con su imagen del
                            almacenamiento.
                          </p>
                        )}

                        <div>
                          <label className="block text-xs font-medium text-[#141414] mb-1">
                            Título
                          </label>
                          <input
                            type="text"
                            required
                            value={editingNews.titulo}
                            onChange={(e) =>
                              setEditingNews({ ...editingNews, titulo: e.target.value })
                            }
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#141414] mb-1">
                            Categoría
                          </label>
                          <select
                            value={editingNews.categoria}
                            onChange={(e) =>
                              setEditingNews({ ...editingNews, categoria: e.target.value })
                            }
                            className="w-full sm:w-64 px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          >
                            {NEWS_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <span className="block text-xs font-medium text-[#141414] mb-1">
                            Fotografía de la noticia (comprimida a máx. 1200px)
                          </span>
                          <div className="flex items-center gap-3">
                            <div className="w-16 h-12 rounded overflow-hidden border border-[#E5E5E5] shrink-0">
                              <SafeImage src={editingNews.imagen_url} alt="Vista previa" />
                            </div>
                            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-xs font-semibold text-[#141414] hover:border-[#C8961E]">
                              {uploadingNewsImage ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C8961E]" />
                              ) : (
                                <Upload className="w-3.5 h-3.5 text-[#C8961E]" />
                              )}
                              <span>{uploadingNewsImage ? 'Subiendo...' : 'Subir imagen'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploadingNewsImage}
                                className="hidden"
                                onChange={(e) => {
                                  void handleUploadNewsImage(e.target.files?.[0]);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#141414] mb-1">
                            Resumen breve
                          </label>
                          <textarea
                            rows={2}
                            required
                            value={editingNews.resumen}
                            onChange={(e) =>
                              setEditingNews({ ...editingNews, resumen: e.target.value })
                            }
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] resize-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#141414] mb-1">
                            Contenido completo
                          </label>
                          <textarea
                            rows={5}
                            value={editingNews.contenido}
                            onChange={(e) =>
                              setEditingNews({ ...editingNews, contenido: e.target.value })
                            }
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                          />
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                          <button
                            type="submit"
                            disabled={savingNews || uploadingNewsImage}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] disabled:opacity-60"
                          >
                            {savingNews ? (
                              <Loader2 className="w-4 h-4 animate-spin text-[#C8961E]" />
                            ) : (
                              <Save className="w-4 h-4 text-[#C8961E]" />
                            )}
                            <span>{savingNews ? 'Publicando...' : 'Guardar noticia'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNews(null)}
                            className="px-4 py-2.5 text-sm font-medium text-[#525252] hover:text-[#141414]"
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="font-editorial text-xl font-semibold text-[#141414]">
                              Noticias Activas ({news.length} / 5)
                            </h3>
                            <p className="text-xs text-[#525252] mt-0.5">
                              Ordenadas de la más reciente a la más antigua. El sistema conserva
                              máximo 5 publicaciones activas automáticamente.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingNews({
                                titulo: '',
                                categoria: 'Lanzamientos',
                                imagen_url: '',
                                resumen: '',
                                contenido: '',
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#141414] text-[#FAF9F6] text-xs font-semibold hover:bg-[#2A2A2A]"
                          >
                            <Plus className="w-4 h-4 text-[#C8961E]" />
                            <span>Nueva noticia</span>
                          </button>
                        </div>

                        {news.length === 0 ? (
                          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-8 text-center">
                            <p className="font-editorial text-base text-[#141414]">
                              No hay noticias publicadas en web_noticias
                            </p>
                            <p className="text-xs text-[#525252] mt-1">
                              Crea la primera publicación usando el botón &ldquo;Nueva
                              noticia&rdquo;.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {news.map((article) => (
                              <div
                                key={article.id}
                                className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                              >
                                <div className="flex items-center gap-4 min-w-0">
                                  <div className="w-16 h-12 rounded-md overflow-hidden border border-[#E5E5E5] shrink-0">
                                    <SafeImage
                                      src={article.imagen_url || ''}
                                      alt={article.titulo}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs text-[#A67B14] font-medium">
                                      {article.categoria} · {formatSpanishDate(article.created_at)}
                                    </p>
                                    <p className="font-editorial text-base font-semibold text-[#141414] truncate">
                                      {article.titulo}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingNews({
                                        id: article.id,
                                        titulo: article.titulo,
                                        categoria: article.categoria,
                                        imagen_url: article.imagen_url || '',
                                        resumen: article.resumen || '',
                                        contenido: article.contenido || '',
                                      })
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#E5E5E5] text-xs font-medium text-[#141414] hover:border-[#C8961E]"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    <span>Editar</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={savingNews}
                                    aria-label={`Eliminar noticia ${article.titulo}`}
                                    onClick={() => void handleDeleteNews(article)}
                                    className="inline-flex items-center justify-center w-8 h-8 rounded text-[#525252] hover:text-[#DC2626]"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* TAB 3: RESERVAS DE MESA (web_reservas) */}
                {activeTab === 'reservations' && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-editorial text-xl font-semibold text-[#141414]">
                          Reservas de Mesa ({reservations.length})
                        </h3>
                        <p className="text-xs text-[#525252] mt-0.5">
                          Confirma o cancela solicitudes recibidas en tiempo real desde la web.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void loadReservations()}
                        disabled={reservationsLoading}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E5E5E5] bg-[#FFFFFF] text-xs font-semibold text-[#141414] hover:border-[#C8961E]"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 text-[#C8961E] ${
                            reservationsLoading ? 'animate-spin' : ''
                          }`}
                        />
                        <span>Actualizar</span>
                      </button>
                    </div>

                    <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg">
                      {(
                        [
                          { id: 'todas', label: 'Todas' },
                          { id: 'pendiente', label: 'Pendientes' },
                          { id: 'confirmada', label: 'Confirmadas' },
                          { id: 'cancelada', label: 'Canceladas' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setReservationFilter(tab.id)}
                          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            reservationFilter === tab.id
                              ? 'bg-[#FFFFFF] text-[#141414] shadow-xs'
                              : 'text-[#525252] hover:text-[#141414]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {reservationsLoading ? (
                      <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#525252]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#C8961E]" />
                        <span>Cargando reservas...</span>
                      </div>
                    ) : filteredReservations.length === 0 ? (
                      <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-8 text-center">
                        <p className="font-editorial text-base text-[#141414]">
                          No hay reservas en esta vista
                        </p>
                        <p className="text-xs text-[#525252] mt-1">
                          Las nuevas solicitudes del formulario aparecerán aquí inmediatamente.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredReservations.map((res) => {
                          const isUpdating = updatingReservationId === res.id;
                          const statusLabel =
                            res.estado === 'confirmada'
                              ? 'Confirmada'
                              : res.estado === 'cancelada'
                                ? 'Cancelada'
                                : 'Pendiente';

                          return (
                            <div
                              key={res.id}
                              className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                            >
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span
                                    className={`inline-flex items-center gap-1 font-semibold ${
                                      res.estado === 'confirmada'
                                        ? 'text-[#15803D]'
                                        : res.estado === 'cancelada'
                                          ? 'text-[#DC2626]'
                                          : 'text-[#A67B14]'
                                    }`}
                                  >
                                    {res.estado === 'confirmada' ? (
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    ) : res.estado === 'cancelada' ? (
                                      <XCircle className="w-3.5 h-3.5" />
                                    ) : (
                                      <Clock className="w-3.5 h-3.5" />
                                    )}
                                    <span>{statusLabel}</span>
                                  </span>
                                  <span aria-hidden="true" className="text-[#525252]">
                                    ·
                                  </span>
                                  <span className="text-[#525252] tabular-nums">
                                    {formatSpanishDate(res.fecha)} · {res.hora}
                                  </span>
                                  <span aria-hidden="true" className="text-[#525252]">
                                    ·
                                  </span>
                                  <span className="font-medium text-[#141414] tabular-nums">
                                    {res.personas} {res.personas === 1 ? 'persona' : 'personas'}
                                  </span>
                                </div>

                                <p className="font-editorial text-lg font-semibold text-[#141414]">
                                  {res.nombre_cliente}
                                </p>

                                <p className="text-xs text-[#525252] tabular-nums">
                                  Tel: {res.telefono}
                                  {res.motivo ? ` · ${res.motivo}` : ''}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {res.estado !== 'confirmada' && (
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      void handleChangeReservationStatus(res.id, 'confirmada')
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#141414] text-[#FAF9F6] text-xs font-semibold hover:bg-[#2A2A2A] disabled:opacity-60 whitespace-nowrap"
                                  >
                                    <Check className="w-3.5 h-3.5 text-[#C8961E]" />
                                    <span>Confirmar</span>
                                  </button>
                                )}

                                {res.estado !== 'cancelada' && (
                                  <button
                                    type="button"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      void handleChangeReservationStatus(res.id, 'cancelada')
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-xs font-semibold text-[#DC2626] hover:border-[#DC2626] disabled:opacity-60 whitespace-nowrap"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>Cancelar</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: TRABAJO (web_postulaciones) */}
                {activeTab === 'jobs' && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-editorial text-xl font-semibold text-[#141414]">
                          Postulaciones Laborales ({applications.length})
                        </h3>
                        <p className="text-xs text-[#525252] mt-0.5">
                          Gestiona los perfiles recibidos desde &ldquo;Trabaja con Nosotros&rdquo;.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void loadApplications()}
                        disabled={applicationsLoading}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E5E5E5] bg-[#FFFFFF] text-xs font-semibold text-[#141414] hover:border-[#C8961E]"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 text-[#C8961E] ${
                            applicationsLoading ? 'animate-spin' : ''
                          }`}
                        />
                        <span>Actualizar</span>
                      </button>
                    </div>

                    <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg">
                      {(
                        [
                          { id: 'todas', label: 'Todas' },
                          { id: 'nuevo', label: 'Nuevas' },
                          { id: 'revisado', label: 'Revisadas' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setJobFilter(tab.id)}
                          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            jobFilter === tab.id
                              ? 'bg-[#FFFFFF] text-[#141414] shadow-xs'
                              : 'text-[#525252] hover:text-[#141414]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {applicationsLoading ? (
                      <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#525252]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#C8961E]" />
                        <span>Cargando postulaciones...</span>
                      </div>
                    ) : filteredApplications.length === 0 ? (
                      <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-8 text-center">
                        <p className="font-editorial text-base text-[#141414]">
                          No hay postulaciones en esta vista
                        </p>
                        <p className="text-xs text-[#525252] mt-1">
                          Cuando alguien aplique desde el menú del logo, aparecerá aquí.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredApplications.map((app) => {
                          const isBusy = updatingJobId === app.id;
                          const isReviewed = app.estado === 'revisado';
                          const contactHref = buildWhatsappUrl(
                            app.telefono,
                            `Hola ${app.nombre}, te escribimos de ${config.brandName} respecto a tu postulación para ${app.cargo}.`
                          );

                          return (
                            <div
                              key={app.id}
                              className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                            >
                              <div className="space-y-1.5 min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span
                                    className={`inline-flex items-center gap-1 font-semibold ${
                                      isReviewed ? 'text-[#15803D]' : 'text-[#A67B14]'
                                    }`}
                                  >
                                    {isReviewed ? (
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    ) : (
                                      <Clock className="w-3.5 h-3.5" />
                                    )}
                                    <span>{isReviewed ? 'Revisado' : 'Nuevo'}</span>
                                  </span>
                                  <span aria-hidden="true" className="text-[#525252]">
                                    ·
                                  </span>
                                  <span className="font-semibold text-[#141414]">{app.cargo}</span>
                                  <span aria-hidden="true" className="text-[#525252]">
                                    ·
                                  </span>
                                  <span className="text-[#525252]">
                                    {formatSpanishDate(app.created_at)}
                                  </span>
                                </div>

                                <p className="font-editorial text-lg font-semibold text-[#141414]">
                                  {app.nombre}
                                </p>

                                <p className="text-xs text-[#525252] tabular-nums">
                                  Tel: {app.telefono}
                                  {app.disponibilidad ? ` · ${app.disponibilidad}` : ''}
                                </p>

                                {app.experiencia && (
                                  <p className="text-sm text-[#525252] leading-relaxed pt-1">
                                    {app.experiencia}
                                  </p>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {!isReviewed && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleMarkApplicationReviewed(app.id)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#141414] text-[#FAF9F6] text-xs font-semibold hover:bg-[#2A2A2A] disabled:opacity-60 whitespace-nowrap"
                                  >
                                    <Check className="w-3.5 h-3.5 text-[#C8961E]" />
                                    <span>Marcar revisado</span>
                                  </button>
                                )}

                                <a
                                  href={contactHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-xs font-semibold text-[#141414] hover:border-[#C8961E] whitespace-nowrap"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 text-[#C8961E]" />
                                  <span>WhatsApp</span>
                                </a>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  aria-label={`Eliminar postulación de ${app.nombre}`}
                                  onClick={() => void handleDeleteApplication(app.id)}
                                  className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#E5E5E5] text-[#525252] hover:text-[#DC2626] hover:border-[#DC2626] disabled:opacity-60"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 5: MENÚ EN VIVO (categories & menu_items) */}
                {activeTab === 'menu' && (
                  <div className="space-y-6">
                    {editingItem ? (
                      <form
                        onSubmit={handleSaveMenuItem}
                        className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-6 space-y-4 max-w-2xl"
                      >
                        <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5]">
                          <h3 className="font-editorial text-xl font-semibold text-[#141414]">
                            {editingItem.id ? `Editar: ${editingItem.name}` : 'Nuevo plato en carta'}
                          </h3>
                          <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            className="text-xs font-medium text-[#525252] hover:text-[#141414]"
                          >
                            Cancelar
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium text-[#141414] mb-1">
                              Nombre
                            </label>
                            <input
                              type="text"
                              required
                              value={editingItem.name}
                              onChange={(e) =>
                                setEditingItem({ ...editingItem, name: e.target.value })
                              }
                              className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#141414] mb-1">
                              Categoría
                            </label>
                            <select
                              value={editingItem.category_id}
                              onChange={(e) =>
                                setEditingItem({
                                  ...editingItem,
                                  category_id: Number(e.target.value),
                                })
                              }
                              className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                            >
                              {adminCategories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#141414] mb-1">
                            Descripción
                          </label>
                          <textarea
                            rows={3}
                            value={editingItem.description}
                            onChange={(e) =>
                              setEditingItem({ ...editingItem, description: e.target.value })
                            }
                            className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium text-[#141414] mb-1">
                              Precio Normal (COP)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={500}
                              value={editingItem.price}
                              onChange={(e) =>
                                setEditingItem({
                                  ...editingItem,
                                  price: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm tabular-nums focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                            />
                          </div>

                          {editingItem.has_special_variant && (
                            <div>
                              <label className="block text-xs font-medium text-[#141414] mb-1">
                                Precio Versión Especial (COP)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step={500}
                                value={editingItem.special_price ?? 0}
                                onChange={(e) =>
                                  setEditingItem({
                                    ...editingItem,
                                    special_price: Number(e.target.value) || 0,
                                  })
                                }
                                className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm tabular-nums focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-5 pt-1 text-sm">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editingItem.active}
                              onChange={(e) =>
                                setEditingItem({ ...editingItem, active: e.target.checked })
                              }
                              className="accent-[#141414] w-4 h-4"
                            />
                            <span>Activo en carta</span>
                          </label>

                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editingItem.has_special_variant}
                              onChange={(e) =>
                                setEditingItem({
                                  ...editingItem,
                                  has_special_variant: e.target.checked,
                                  special_price:
                                    e.target.checked && editingItem.special_price === null
                                      ? editingItem.price + 3000
                                      : editingItem.special_price,
                                })
                              }
                              className="accent-[#C8961E] w-4 h-4"
                            />
                            <span>Tiene versión Especial</span>
                          </label>
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                          <button
                            type="submit"
                            disabled={savingMenuItem}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] disabled:opacity-60"
                          >
                            {savingMenuItem ? (
                              <Loader2 className="w-4 h-4 animate-spin text-[#C8961E]" />
                            ) : (
                              <Save className="w-4 h-4 text-[#C8961E]" />
                            )}
                            <span>Guardar producto</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            className="px-4 py-2.5 text-sm font-medium text-[#525252] hover:text-[#141414]"
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="font-editorial text-xl font-semibold text-[#141414]">
                              Productos en Supabase ({adminMenuItems.length})
                            </h3>
                            <p className="text-xs text-[#525252] mt-0.5">
                              Sincronizado directamente con las tablas categories y menu_items.
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void loadAdminMenu()}
                              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FFFFFF] text-xs font-semibold text-[#141414] hover:border-[#C8961E]"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 text-[#C8961E] ${
                                  menuLoading ? 'animate-spin' : ''
                                }`}
                              />
                              <span>Refrescar</span>
                            </button>
                            {adminCategories.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingItem({
                                    category_id: adminCategories[0].id,
                                    name: '',
                                    description: '',
                                    price: 20000,
                                    active: true,
                                    has_special_variant: false,
                                    special_price: null,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#141414] text-[#FAF9F6] text-xs font-semibold hover:bg-[#2A2A2A]"
                              >
                                <Plus className="w-4 h-4 text-[#C8961E]" />
                                <span>Nuevo plato</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {menuLoading ? (
                          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#525252]">
                            <Loader2 className="w-4 h-4 animate-spin text-[#C8961E]" />
                            <span>Cargando menú...</span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {adminMenuItems.map((item) => {
                              const catName =
                                adminCategories.find((c) => c.id === item.category_id)?.name ||
                                'Carta';
                              return (
                                <div
                                  key={item.id}
                                  className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-4 space-y-2.5"
                                >
                                  <div className="flex items-center justify-between gap-2 text-xs text-[#525252]">
                                    <span>{catName}</span>
                                    <span className="font-semibold text-[#141414] tabular-nums">
                                      {formatCOP(item.price)}
                                      {item.has_special_variant && item.special_price !== null
                                        ? ` / Esp. ${formatCOP(item.special_price)}`
                                        : ''}
                                    </span>
                                  </div>

                                  <p className="font-editorial text-base font-semibold text-[#141414]">
                                    {item.name}
                                  </p>

                                  {item.description && (
                                    <p className="text-xs text-[#525252] line-clamp-2">
                                      {item.description}
                                    </p>
                                  )}

                                  <div className="pt-1 flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => void handleToggleItemActive(item)}
                                      className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                                        item.active
                                          ? 'bg-[#FAF9F6] border-[#C8961E] text-[#141414]'
                                          : 'bg-[#FAF9F6] border-[#E5E5E5] text-[#525252]'
                                      }`}
                                    >
                                      {item.active ? 'Activo' : 'Inactivo'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingItem({
                                          id: item.id,
                                          category_id: item.category_id,
                                          name: item.name,
                                          description: item.description || '',
                                          price: item.price,
                                          active: item.active,
                                          has_special_variant: item.has_special_variant,
                                          special_price: item.special_price,
                                        })
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E5E5E5] text-xs font-medium text-[#141414] hover:border-[#C8961E]"
                                    >
                                      <Pencil className="w-3 h-3" />
                                      <span>Editar</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
};
