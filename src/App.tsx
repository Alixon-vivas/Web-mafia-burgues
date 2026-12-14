/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AboutSection } from './components/AboutSection';
import { AdminPanel } from './components/AdminPanel';
import { CareersModal } from './components/CareersModal';
import { CateringSection } from './components/CateringSection';
import { FloatingControls } from './components/FloatingControls';
import { Footer } from './components/Footer';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { Reveal } from './components/MotionPrimitives';
import { Navbar } from './components/Navbar';
import { NewsSection } from './components/NewsSection';
import { OrderView } from './components/OrderView';
import { ReservationSection } from './components/ReservationSection';
import { DEFAULT_GALLERY, DEFAULT_WEB_CONFIG } from './data/defaultConfig';
import {
  fetchLiveMenu,
  fetchNews,
  fetchWebConfig,
} from './services/supabaseService';
import {
  CartLine,
  CategoryRow,
  MenuItemRow,
  NewsArticleRow,
  ResolvedWebConfig,
} from './types/mafia';

export default function App() {
  const [config, setConfig] = useState<ResolvedWebConfig>(DEFAULT_WEB_CONFIG);
  const [news, setNews] = useState<NewsArticleRow[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemRow[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpenSignal, setCartOpenSignal] = useState(0);
  const [activeView, setActiveView] = useState<'home' | 'order'>('home');
  const [adminOpen, setAdminOpen] = useState(false);
  const [careersOpen, setCareersOpen] = useState(false);

  const loadMenu = useCallback(async () => {
    setMenuLoading(true);
    setMenuError(null);
    try {
      const { categories: liveCats, items: liveItems } = await fetchLiveMenu(false);
      setCategories(liveCats);
      setMenuItems(liveItems);
    } catch (err) {
      setMenuError(
        err instanceof Error ? err.message : 'No se pudo conectar con el menú en vivo.'
      );
    } finally {
      setMenuLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const [{ resolved }, newsRows] = await Promise.all([
          fetchWebConfig().catch(() => ({ raw: null, resolved: DEFAULT_WEB_CONFIG })),
          fetchNews().catch(() => [] as NewsArticleRow[]),
        ]);
        if (!active) return;
        setConfig(resolved);
        setNews(newsRows);
      } finally {
        if (active) setNewsLoading(false);
      }
    };

    void bootstrap();
    void loadMenu();

    return () => {
      active = false;
    };
  }, [loadMenu]);

  useEffect(() => {
    if (menuLoading) return;
    const activeIds = new Set(menuItems.filter((m) => m.active).map((m) => m.id));
    setCart((prev) => {
      const filtered = prev.filter((line) => activeIds.has(line.menuItemId));
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [menuItems, menuLoading]);

  const handleNavigateHome = useCallback(
    (sectionId?: string) => {
      if (activeView !== 'home') {
        setActiveView('home');
        setTimeout(() => {
          if (sectionId && sectionId !== 'inicio') {
            document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 80);
      } else if (sectionId && sectionId !== 'inicio') {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [activeView]
  );

  const handleOpenOrder = useCallback(() => {
    setActiveView('order');
  }, []);

  const handleOpenCartSummary = useCallback(() => {
    if (activeView !== 'order') {
      setActiveView('order');
      setTimeout(() => setCartOpenSignal((n) => n + 1), 100);
    } else {
      setCartOpenSignal((n) => n + 1);
    }
  }, [activeView]);

  const handleAddToCart = useCallback((menuItemId: number, isSpecial: boolean) => {
    const key = `${menuItemId}:${isSpecial ? 'special' : 'normal'}`;
    setCart((prev) => {
      const existing = prev.find((line) => line.key === key);
      if (existing) {
        return prev.map((line) =>
          line.key === key ? { ...line, quantity: line.quantity + 1 } : line
        );
      }
      return [...prev, { key, menuItemId, isSpecial, quantity: 1, itemNotes: '' }];
    });
  }, []);

  const handleUpdateQuantity = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((line) =>
          line.key === key ? { ...line, quantity: line.quantity + delta } : line
        )
        .filter((line) => line.quantity > 0)
    );
  }, []);

  const handleUpdateItemNotes = useCallback((key: string, itemNotes: string) => {
    setCart((prev) =>
      prev.map((line) => (line.key === key ? { ...line, itemNotes } : line))
    );
  }, []);

  const handleRemoveFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((line) => line.key !== key));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const { cartCount, cartTotal } = useMemo(() => {
    const map = new Map<number, MenuItemRow>();
    menuItems.forEach((m) => map.set(m.id, m));
    return cart.reduce(
      (acc, line) => {
        const item = map.get(line.menuItemId);
        if (!item) return acc;
        const unitPrice =
          line.isSpecial && item.has_special_variant && item.special_price !== null
            ? item.special_price
            : item.price;
        return {
          cartCount: acc.cartCount + line.quantity,
          cartTotal: acc.cartTotal + unitPrice * line.quantity,
        };
      },
      { cartCount: 0, cartTotal: 0 }
    );
  }, [cart, menuItems]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141414]">
        <Navbar
          config={config}
          activeView={activeView}
          cartCount={cartCount}
          onNavigateHome={handleNavigateHome}
          onOpenOrder={handleOpenOrder}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenCareers={() => setCareersOpen(true)}
        />

        <main className="flex-1">
          {activeView === 'home' ? (
            <>
              <HeroSection
                config={config}
                onOpenOrder={handleOpenOrder}
                onScrollToReservations={() => handleNavigateHome('reservas')}
              />
              <Reveal>
                <AboutSection config={config} />
              </Reveal>
              <Reveal>
                <NewsSection articles={news} loading={newsLoading} />
              </Reveal>
              <Reveal>
                <GallerySection items={DEFAULT_GALLERY} />
              </Reveal>
              <Reveal>
                <CateringSection
                  config={config}
                  onScrollToReservations={() => handleNavigateHome('reservas')}
                />
              </Reveal>
              <Reveal>
                <ReservationSection config={config} />
              </Reveal>
            </>
          ) : (
            <OrderView
              config={config}
              categories={categories}
              menuItems={menuItems}
              menuLoading={menuLoading}
              menuError={menuError}
              onRefreshMenu={() => void loadMenu()}
              cart={cart}
              cartOpenSignal={cartOpenSignal}
              onAddToCart={handleAddToCart}
              onUpdateQuantity={handleUpdateQuantity}
              onUpdateItemNotes={handleUpdateItemNotes}
              onRemoveFromCart={handleRemoveFromCart}
              onClearCart={handleClearCart}
              onBackHome={() => handleNavigateHome('inicio')}
            />
          )}
        </main>

        <Footer
          config={config}
          onNavigateHome={handleNavigateHome}
          onOpenOrder={handleOpenOrder}
          onOpenCareers={() => setCareersOpen(true)}
        />

        <FloatingControls
          config={config}
          cartCount={cartCount}
          cartTotal={cartTotal}
          onOpenCartSummary={handleOpenCartSummary}
        />

        <CareersModal
          isOpen={careersOpen}
          config={config}
          onClose={() => setCareersOpen(false)}
        />

        <AdminPanel
          isOpen={adminOpen}
          config={config}
          news={news}
          onConfigUpdated={setConfig}
          onNewsUpdated={setNews}
          onMenuUpdated={loadMenu}
          onClose={() => setAdminOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
