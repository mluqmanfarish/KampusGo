import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Bike,
  Globe,
  Moon,
  Package,
  ShoppingBag,
  Sun,
  UtensilsCrossed,
  Wallet,
  Navigation,
  ClipboardList,
  Layers,
  BarChart3,
  Download,
  Plus,
  Ticket,
} from 'lucide-react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { CafeConsoleView } from './components/CafeConsoleView';
import { NotificationCenter } from './components/NotificationCenter';
import { UserCourierView } from './components/UserCourierView';
import { UserEatView } from './components/UserEatView';
import { UserParcelView } from './components/UserParcelView';
import { UserTrackView } from './components/UserTrackView';
import { UserVouchersView } from './components/UserVouchersView';
import { LANGUAGE_LABELS, t } from './lib/i18n';
import { MapsAvailabilityContext } from './lib/mapsContext';
import type {
  AppMode,
  AppNotification,
  CafeTab,
  FoodOrder,
  Language,
  MenuItem,
  OrderStatus,
  ParcelJob,
  ParcelStatus,
  StoreState,
  UserTab,
} from './types';

export default function App() {
  const [store, setStore] = useState<StoreState | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<AppMode>('user');
  const [userTab, setUserTab] = useState<UserTab>('eat');
  const [cafeTab, setCafeTab] = useState<CafeTab>('orders');
  const [lang, setLang] = useState<Language>('en');
  const [darkMode, setDarkMode] = useState<boolean>(true);

  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [eatCafeFilter, setEatCafeFilter] = useState<string>('all');
  const [selectedVoucherCode, setSelectedVoucherCode] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState<boolean>(false);
  const [activeToasts, setActiveToasts] = useState<AppNotification[]>([]);
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    () => (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || ''
  );
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    if (mapsApiKey) return;
    let active = true;
    fetch('/api/config')
      .then((r) => r.json())
      .then((cfg: { googleMapsApiKey?: string }) => {
        if (active && cfg.googleMapsApiKey) {
          setMapsApiKey(cfg.googleMapsApiKey);
        }
      })
      .catch(() => {
        // Ignore config fetch failure
      });
    return () => {
      active = false;
    };
  }, [mapsApiKey]);

  useEffect(() => {
    let active = true;
    fetch('/api/state')
      .then((r) => r.json())
      .then((data: StoreState) => {
        if (active) {
          setStore(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const evtSource = new EventSource('/api/stream');
    evtSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as {
          type: string;
          state: StoreState;
          notification: AppNotification | null;
        };
        if (parsed.state) {
          setStore(parsed.state);
          setLoading(false);
        }
        if (parsed.notification) {
          const incoming = parsed.notification;
          setActiveToasts((prev) => [incoming, ...prev].slice(0, 3));
          setTimeout(() => {
            setActiveToasts((prev) => prev.filter((item) => item.id !== incoming.id));
          }, 4800);

          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification(incoming.title, { body: incoming.message });
          }
        }
      } catch {
        // Ignore heartbeat
      }
    };

    return () => {
      active = false;
      evtSource.close();
    };
  }, []);

  const cartSummary = useMemo(() => {
    if (!store) return { count: 0, subtotal: 0 };
    let count = 0;
    let subtotal = 0;
    for (const [id, qty] of Object.entries(cart)) {
      if (qty > 0) {
        const item = store.menuItems.find((m) => m.id === id);
        if (item) {
          count += qty;
          subtotal += item.price * qty;
        }
      }
    }
    return { count, subtotal };
  }, [cart, store]);

  const unreadCount = useMemo(
    () => (store?.notifications || []).filter((n) => !n.read).length,
    [store]
  );

  const handleUpdateCart = (menuItemId: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[menuItemId] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[menuItemId];
        return copy;
      }
      return { ...prev, [menuItemId]: next };
    });
  };

  const handleExportCsv = () => {
    if (!store) return;
    const rows = [
      ['Hour', 'Orders', 'Revenue (RM)'],
      ...store.hourlyTraffic.map((h) => [h.hour, String(h.orders), h.revenue.toFixed(2)]),
      [],
      ['Menu Item', 'Category', 'Price (RM)', 'Sold Today', 'Stock Remaining'],
      ...store.menuItems.map((m) => [
        `"${m.name}"`,
        m.category,
        m.price.toFixed(2),
        String(m.soldToday),
        String(m.stock),
      ]),
    ];
    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quaddrop-daily-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClaimOrder = async (orderId: string) => {
    await fetch(`/api/orders/${orderId}/claim`, { method: 'POST' });
  };

  const handleAdvanceOrder = async (orderId: string, status: OrderStatus) => {
    await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  };

  const handleRateOrder = async (
    orderId: string,
    payload: { stars: number; tags: string[]; comment: string }
  ) => {
    await fetch(`/api/orders/${orderId}/rate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  };

  const handleRequestParcel = async (payload: Partial<ParcelJob>) => {
    await fetch('/api/parcels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  };

  const handleClaimParcel = async (parcelId: string) => {
    await fetch(`/api/parcels/${parcelId}/claim`, { method: 'POST' });
  };

  const handleUpdateParcelStatus = async (parcelId: string, status: ParcelStatus) => {
    await fetch(`/api/parcels/${parcelId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
  };

  const handleRateParcel = async (
    parcelId: string,
    payload: { stars: number; tags: string[]; comment: string }
  ) => {
    await fetch(`/api/parcels/${parcelId}/rate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  };

  const handleAddMenuItem = async (item: Partial<MenuItem>) => {
    await fetch('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
  };

  const handlePatchMenuItem = async (id: string, patch: Partial<MenuItem>) => {
    await fetch(`/api/menu/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
  };

  const handleWithdrawCafeWallet = async (cafeId: string, amount: number) => {
    await fetch(`/api/cafes/${cafeId}/withdraw`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    });
  };

  const handleTopUpWallet = async (amount: number) => {
    await fetch('/api/wallet/topup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    });
  };

  const handleMarkAllRead = async () => {
    await fetch('/api/notifications/read', { method: 'POST' });
  };

  const handleClaimVoucher = async (voucherId: string) => {
    await fetch(`/api/vouchers/${voucherId}/claim`, { method: 'POST' });
  };

  const userNavItems: { id: UserTab; label: string; mobileLabel: string; icon: React.ReactNode }[] = [
    {
      id: 'eat',
      label: t(lang, 'navEat'),
      mobileLabel: lang === 'en' ? 'Food' : t(lang, 'navEat'),
      icon: <UtensilsCrossed className="w-[18px] h-[18px]" />,
    },
    {
      id: 'deliver',
      label: t(lang, 'navDeliver'),
      mobileLabel: lang === 'en' ? 'Deliver' : t(lang, 'navDeliver'),
      icon: <Bike className="w-[18px] h-[18px]" />,
    },
    {
      id: 'vouchers',
      label: t(lang, 'navVouchers'),
      mobileLabel: t(lang, 'navVouchers'),
      icon: <Ticket className="w-[18px] h-[18px]" />,
    },
    {
      id: 'parcels',
      label: t(lang, 'navParcels'),
      mobileLabel: t(lang, 'navParcels'),
      icon: <Package className="w-[18px] h-[18px]" />,
    },
    {
      id: 'track',
      label: t(lang, 'navTrack'),
      mobileLabel: lang === 'en' ? 'Track' : t(lang, 'navTrack'),
      icon: <Navigation className="w-[18px] h-[18px]" />,
    },
  ];

  const cafeNavItems: { id: CafeTab; label: string; icon: React.ReactNode }[] = [
    { id: 'orders', label: t(lang, 'navCafeOrders'), icon: <ClipboardList className="w-[18px] h-[18px]" /> },
    { id: 'menu', label: t(lang, 'navCafeMenu'), icon: <Layers className="w-[18px] h-[18px]" /> },
    { id: 'wallet', label: t(lang, 'navCafeWallet'), icon: <Wallet className="w-[18px] h-[18px]" /> },
    { id: 'analytics', label: t(lang, 'navCafeAnalytics'), icon: <BarChart3 className="w-[18px] h-[18px]" /> },
  ];

  const appShell = (
    <div className="min-h-screen bg-[#F2F2F7] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-50 pb-32">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Apple HIG Translucent Top Bar */}
      <header className="sticky top-0 z-40 border-b border-black/8 dark:border-white/10 bg-white/85 dark:bg-[#1C1C1E]/85 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setMode('user');
              setUserTab('eat');
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-white whitespace-nowrap shrink-0"
          >
            QuadDrop
          </a>

          {/* Segmented Apple HIG Mode Control */}
          <div className="inline-flex p-0.5 sm:p-1 rounded-full bg-zinc-200/80 dark:bg-[#2C2C2E] border border-black/5 dark:border-white/8 shrink-0">
            <button
              type="button"
              onClick={() => setMode('user')}
              className={`px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 active:scale-[0.97] min-h-[34px] ${
                mode === 'user'
                  ? 'bg-white dark:bg-[#3A3A3C] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <span className="sm:hidden">Student</span>
              <span className="hidden sm:inline">{t(lang, 'userMode')}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('cafe')}
              className={`px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 active:scale-[0.97] min-h-[34px] ${
                mode === 'cafe'
                  ? 'bg-white dark:bg-[#3A3A3C] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <span className="sm:hidden">Cafe</span>
              <span className="hidden sm:inline">{t(lang, 'cafeMode')}</span>
            </button>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {store && (
              <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-200/70 dark:bg-[#2C2C2E] text-xs">
                <Wallet className="w-3.5 h-3.5 text-orange-500" />
                <span className="font-mono-tabular font-semibold">
                  RM {store.studentWalletBalance.toFixed(2)}
                </span>
              </div>
            )}

            <label className="inline-flex items-center gap-1 px-2.5 h-10 rounded-full bg-zinc-200/70 dark:bg-[#2C2C2E] text-xs cursor-pointer">
              <Globe className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 hidden sm:inline" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                aria-label="Select language"
                className="bg-transparent font-semibold focus:outline-none cursor-pointer"
              >
                {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                  <option key={code} value={code} className="bg-[#1C1C1E] text-white">
                    {code.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={t(lang, 'notifications')}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-zinc-200/70 dark:bg-[#2C2C2E] text-zinc-800 dark:text-zinc-100 active:scale-95 transition-transform"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle dark mode"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-zinc-200/70 dark:bg-[#2C2C2E] text-zinc-800 dark:text-zinc-100 active:scale-95 transition-transform"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {mode === 'user' ? (
              <button
                type="button"
                onClick={() => {
                  setUserTab('eat');
                  setCartOpen(true);
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>
                  {t(lang, 'bag')} ({cartSummary.count})
                </span>
                {cartSummary.subtotal > 0 && (
                  <span className="font-mono-tabular">· RM {cartSummary.subtotal.toFixed(2)}</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleExportCsv}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t(lang, 'exportReport')}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
        {loading || !store ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 rounded-[22px] border border-black/5 dark:border-white/8 bg-white dark:bg-[#1C1C1E] animate-pulse"
              />
            ))}
          </div>
        ) : mode === 'user' ? (
          <>
            {userTab === 'eat' && (
              <UserEatView
                lang={lang}
                cafes={store.cafes}
                menuItems={store.menuItems}
                vouchers={store.vouchers || []}
                studentWalletBalance={store.studentWalletBalance}
                selectedCafeId={eatCafeFilter}
                onSelectCafeId={setEatCafeFilter}
                selectedVoucherCode={selectedVoucherCode}
                onSelectVoucherCode={setSelectedVoucherCode}
                onOpenVouchersPage={() => setUserTab('vouchers')}
                cartOpen={cartOpen}
                onSetCartOpen={setCartOpen}
                cart={cart}
                onUpdateCart={handleUpdateCart}
                onClearCart={() => setCart({})}
                onOrderPlaced={(_order: FoodOrder) => {
                  setUserTab('track');
                }}
                onTopUpWallet={handleTopUpWallet}
                onClaimVoucher={handleClaimVoucher}
              />
            )}

            {userTab === 'deliver' && (
              <UserCourierView
                lang={lang}
                orders={store.orders}
                courierProfile={store.courierProfile}
                onClaimOrder={handleClaimOrder}
                onAdvanceOrder={handleAdvanceOrder}
              />
            )}

            {userTab === 'vouchers' && (
              <UserVouchersView
                lang={lang}
                vouchers={store.vouchers || []}
                cafes={store.cafes}
                selectedVoucherCode={selectedVoucherCode}
                onSelectVoucherCode={setSelectedVoucherCode}
                onClaimVoucher={handleClaimVoucher}
                onUseVoucherInOrder={(voucher) => {
                  setSelectedVoucherCode(voucher.code);
                  if (voucher.cafeId) {
                    setEatCafeFilter(voucher.cafeId);
                  }
                  setUserTab('eat');
                }}
              />
            )}

            {userTab === 'parcels' && (
              <UserParcelView
                lang={lang}
                parcels={store.parcels}
                courierId={store.courierProfile.id}
                onRequestParcel={handleRequestParcel}
                onClaimParcel={handleClaimParcel}
                onUpdateParcelStatus={handleUpdateParcelStatus}
              />
            )}

            {userTab === 'track' && (
              <UserTrackView
                lang={lang}
                orders={store.orders}
                parcels={store.parcels}
                onRateOrder={handleRateOrder}
                onRateParcel={handleRateParcel}
              />
            )}
          </>
        ) : (
          <CafeConsoleView
            lang={lang}
            activeTab={cafeTab}
            onSetTab={setCafeTab}
            cafes={store.cafes}
            menuItems={store.menuItems}
            orders={store.orders}
            transactions={store.transactions}
            hourlyTraffic={store.hourlyTraffic}
            onUpdateOrderStatus={handleAdvanceOrder}
            onAddMenuItem={handleAddMenuItem}
            onPatchMenuItem={handlePatchMenuItem}
            onWithdrawCafeWallet={handleWithdrawCafeWallet}
            onExportCsv={handleExportCsv}
          />
        )}
      </main>

      {/* Bottom-Screen Floating Pill Menu Dock */}
      <nav
        aria-label="Primary Pill Navigation"
        className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1rem)] sm:w-[calc(100%-1.5rem)] max-w-[580px]"
      >
        {mode === 'user' ? (
          <div className="rounded-full bg-[#1C1C1E]/94 dark:bg-[#1C1C1E]/95 backdrop-blur-2xl border border-white/12 shadow-[0_18px_45px_rgba(0,0,0,0.48)] px-1.5 sm:px-2 py-1.5 flex items-center justify-between gap-0.5 sm:gap-1">
            {userNavItems.map((item) => {
              const active = userTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setUserTab(item.id)}
                  className={`flex-1 min-w-0 min-h-[46px] px-1 sm:px-2 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                    active
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="text-[9.5px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap truncate max-w-full">
                    <span className="sm:hidden">{item.mobileLabel}</span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setUserTab('eat');
                setCartOpen(true);
              }}
              aria-label="Open Order Bag"
              className="relative ml-0.5 sm:ml-1 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/30 hover:bg-orange-600 active:scale-95 transition-all shrink-0"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartSummary.count > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-orange-600 text-[10px] font-bold font-mono-tabular flex items-center justify-center shadow">
                  {cartSummary.count}
                </span>
              )}
            </button>
          </div>
        ) : (
          <div className="rounded-full bg-[#1C1C1E]/94 dark:bg-[#1C1C1E]/95 backdrop-blur-2xl border border-white/12 shadow-[0_18px_45px_rgba(0,0,0,0.48)] px-1.5 sm:px-2 py-1.5 flex items-center justify-between gap-1">
            {cafeNavItems.slice(0, 2).map((item) => {
              const active = cafeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCafeTab(item.id)}
                  className={`flex-1 min-h-[46px] px-2 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                    active
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setCafeTab('menu')}
              aria-label="Manage Menu"
              className="relative mx-1 w-12 h-12 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/30 hover:bg-orange-600 active:scale-95 transition-all shrink-0"
            >
              <Plus className="w-5 h-5" />
            </button>

            {cafeNavItems.slice(2, 4).map((item) => {
              const active = cafeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCafeTab(item.id)}
                  className={`flex-1 min-h-[46px] px-2 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                    active
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </nav>

      {/* Push Notifications Overlay + Drawer */}
      <NotificationCenter
        notifications={store?.notifications || []}
        activeToasts={activeToasts}
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onDismissToast={(id) =>
          setActiveToasts((prev) => prev.filter((item) => item.id !== id))
        }
        onMarkAllRead={handleMarkAllRead}
      />
    </div>
  );

  if (mapsApiKey) {
    return (
      <MapsAvailabilityContext.Provider value={true}>
        <APIProvider
          apiKey={mapsApiKey}
          libraries={['places', 'marker', 'core']}
          language="en"
          region="MY"
        >
          {appShell}
        </APIProvider>
      </MapsAvailabilityContext.Provider>
    );
  }

  return (
    <MapsAvailabilityContext.Provider value={false}>
      {appShell}
    </MapsAvailabilityContext.Provider>
  );
}
