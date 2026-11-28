import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Fingerprint,
  SlidersHorizontal,
  X,
  ChevronRight,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { KampusGoAppIcon, KampusGoWordmark } from './components/KampusGoBrand';
import { UserEatView } from './components/UserEatView';
import { LANGUAGE_LABELS, t } from './lib/i18n';
import { loadDeviceAuthState, saveDeviceAuthState, type DeviceAuthState } from './lib/deviceAuth';
import {
  loadInitialStore,
  localAddMenuItem,
  localAdvanceOrder,
  localClaimOrder,
  localClaimParcel,
  localClaimVoucher,
  localMarkAllRead,
  localPatchMenuItem,
  localPlaceOrder,
  localRateOrder,
  localRateParcel,
  localRequestParcel,
  localTopUpWallet,
  localUpdateParcelStatus,
  localWithdrawCafeWallet,
  saveStoreToLocal,
} from './lib/localStore';
import { MapsApiKeyContext } from './lib/mapsContext';
import type {
  AppMode,
  AppNotification,
  CafeTab,
  FoodOrder,
  FulfillmentType,
  Language,
  MenuItem,
  OrderItem,
  OrderStatus,
  ParcelJob,
  ParcelStatus,
  StoreState,
  UserTab,
} from './types';

const UserCourierView = lazy(() =>
  import('./components/UserCourierView').then((m) => ({ default: m.UserCourierView }))
);
const UserVouchersView = lazy(() =>
  import('./components/UserVouchersView').then((m) => ({ default: m.UserVouchersView }))
);
const UserParcelView = lazy(() =>
  import('./components/UserParcelView').then((m) => ({ default: m.UserParcelView }))
);
const UserTrackView = lazy(() =>
  import('./components/UserTrackView').then((m) => ({ default: m.UserTrackView }))
);
const CafeConsoleView = lazy(() =>
  import('./components/CafeConsoleView').then((m) => ({ default: m.CafeConsoleView }))
);
const NotificationCenter = lazy(() =>
  import('./components/NotificationCenter').then((m) => ({ default: m.NotificationCenter }))
);
const DeviceAuthSettingsModal = lazy(() =>
  import('./components/DeviceAuthModal').then((m) => ({ default: m.DeviceAuthSettingsModal }))
);
const DeviceAuthChallengeModal = lazy(() =>
  import('./components/DeviceAuthModal').then((m) => ({ default: m.DeviceAuthChallengeModal }))
);
const DeviceLockOverlay = lazy(() =>
  import('./components/DeviceAuthModal').then((m) => ({ default: m.DeviceLockOverlay }))
);

const TabFallback = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {[1, 2].map((n) => (
      <div
        key={n}
        className="h-48 rounded-[22px] border border-black/5 dark:border-white/8 bg-white dark:bg-[#1C1C1E] animate-pulse"
      />
    ))}
  </div>
);

export default function App() {
  const [store, setStore] = useState<StoreState>(() => loadInitialStore());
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
  const [deviceAuth, setDeviceAuth] = useState<DeviceAuthState>(() => loadDeviceAuthState());
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => {
    const initial = loadDeviceAuthState();
    return initial.enabled && initial.requireOnAppOpen;
  });
  const [authSettingsOpen, setAuthSettingsOpen] = useState<boolean>(false);
  const [mobilePrefsOpen, setMobilePrefsOpen] = useState<boolean>(false);
  const [pendingChallenge, setPendingChallenge] = useState<{
    label: string;
    resolve: (ok: boolean) => void;
  } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const apiAvailableRef = useRef<boolean>(false);

  const canFullscreen =
    typeof document !== 'undefined' &&
    Boolean(document.fullscreenEnabled || (document as Document & { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void>;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      const active = Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
      if (active) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore if host iframe blocks native Fullscreen API; full-viewport shell remains active
    }
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  const updateDeviceAuth = useCallback((next: DeviceAuthState) => {
    setDeviceAuth(next);
    saveDeviceAuthState(next);
  }, []);

  const requestDeviceAuth = useCallback((actionLabel: string): Promise<boolean> => {
    return new Promise((resolve) => {
      setPendingChallenge({ label: actionLabel, resolve });
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const pushToast = useCallback((incoming: AppNotification) => {
    setActiveToasts((prev) => [incoming, ...prev].slice(0, 3));
    setTimeout(() => {
      setActiveToasts((prev) => prev.filter((item) => item.id !== incoming.id));
    }, 4800);
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(incoming.title, { body: incoming.message });
    }
  }, []);

  useEffect(() => {
    let active = true;
    let evtSource: EventSource | null = null;
    const controller = new AbortController();

    async function probeBackend() {
      try {
        if (!mapsApiKey) {
          fetch('/api/config', { signal: controller.signal })
            .then(async (r) => {
              const ct = r.headers.get('content-type') || '';
              if (!r.ok || !ct.includes('application/json')) return null;
              return r.json() as Promise<{ googleMapsApiKey?: string }>;
            })
            .then((cfg) => {
              if (active && cfg?.googleMapsApiKey) {
                setMapsApiKey(cfg.googleMapsApiKey);
              }
            })
            .catch(() => {
              // Static deployment (e.g. Cloudflare Pages) — use Vite env key
            });
        }

        const stateRes = await fetch('/api/state', { signal: controller.signal });
        const contentType = stateRes.headers.get('content-type') || '';
        if (!stateRes.ok || !contentType.includes('application/json')) {
          apiAvailableRef.current = false;
          return;
        }
        const data = (await stateRes.json()) as StoreState;
        if (!active || !data || !Array.isArray(data.cafes)) return;

        apiAvailableRef.current = true;
        setStore(data);
        saveStoreToLocal(data);

        evtSource = new EventSource('/api/stream');
        evtSource.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data) as {
              type: string;
              state?: StoreState;
              orders?: FoodOrder[];
              parcels?: ParcelJob[];
              notification?: AppNotification | null;
            };
            if (parsed.type === 'progress_tick' && parsed.orders && parsed.parcels) {
              setStore((prev) => {
                const next = { ...prev, orders: parsed.orders!, parcels: parsed.parcels! };
                saveStoreToLocal(next);
                return next;
              });
            } else if (parsed.state) {
              setStore(parsed.state);
              saveStoreToLocal(parsed.state);
            }
            if (parsed.notification) {
              pushToast(parsed.notification);
            }
          } catch {
            // Ignore heartbeat
          }
        };
        evtSource.onerror = () => {
          // Avoid background reconnect storms when hosted statically or temporarily disconnected
          evtSource?.close();
          evtSource = null;
        };
      } catch {
        apiAvailableRef.current = false;
      }
    }

    void probeBackend();

    return () => {
      active = false;
      controller.abort();
      evtSource?.close();
    };
  }, [mapsApiKey, pushToast]);

  const applyLocalMutation = useCallback((updater: (prev: StoreState) => StoreState) => {
    setStore((prev) => {
      const next = updater(prev);
      saveStoreToLocal(next);
      return next;
    });
  }, []);

  const menuIndex = useMemo(() => {
    const map = new Map<string, MenuItem>();
    for (const item of store.menuItems) {
      map.set(item.id, item);
    }
    return map;
  }, [store.menuItems]);

  const cartSummary = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    for (const [id, qty] of Object.entries(cart)) {
      if (qty > 0) {
        const item = menuIndex.get(id);
        if (item) {
          count += qty;
          subtotal += item.price * qty;
        }
      }
    }
    return { count, subtotal };
  }, [cart, menuIndex]);

  const unreadCount = useMemo(
    () => (store.notifications || []).filter((n) => !n.read).length,
    [store.notifications]
  );

  const handleUpdateCart = useCallback((menuItemId: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[menuItemId] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[menuItemId];
        return copy;
      }
      return { ...prev, [menuItemId]: next };
    });
  }, []);

  const handleExportCsv = () => {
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
    a.download = `kampusgo-daily-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitOrder = async (payload: {
    cafeId: string;
    customerName: string;
    dropoffNodeId: string;
    dropoffLabel: string;
    fulfillment: FulfillmentType;
    items: OrderItem[];
    tip: number;
    paymentMethod: FoodOrder['paymentMethod'];
    notes: string;
    voucherCode: string | null;
  }): Promise<FoodOrder> => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          return (await res.json()) as FoodOrder;
        }
      } catch {
        // Fallback to local state if API unreachable
      }
    }
    const { nextStore, created } = localPlaceOrder(store, payload);
    setStore(nextStore);
    saveStoreToLocal(nextStore);
    return created;
  };

  const handleClaimOrder = async (orderId: string) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch(`/api/orders/${orderId}/claim`, { method: 'POST' });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localClaimOrder(prev, orderId));
  };

  const handleAdvanceOrder = async (orderId: string, status: OrderStatus) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch(`/api/orders/${orderId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localAdvanceOrder(prev, orderId, status));
  };

  const handleRateOrder = async (
    orderId: string,
    payload: { stars: number; tags: string[]; comment: string }
  ) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch(`/api/orders/${orderId}/rate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localRateOrder(prev, orderId, payload));
  };

  const handleRequestParcel = async (payload: Partial<ParcelJob>) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch('/api/parcels', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localRequestParcel(prev, payload));
  };

  const handleClaimParcel = async (parcelId: string) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch(`/api/parcels/${parcelId}/claim`, { method: 'POST' });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localClaimParcel(prev, parcelId));
  };

  const handleUpdateParcelStatus = async (parcelId: string, status: ParcelStatus) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch(`/api/parcels/${parcelId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localUpdateParcelStatus(prev, parcelId, status));
  };

  const handleRateParcel = async (
    parcelId: string,
    payload: { stars: number; tags: string[]; comment: string }
  ) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch(`/api/parcels/${parcelId}/rate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localRateParcel(prev, parcelId, payload));
  };

  const handleAddMenuItem = async (item: Partial<MenuItem>) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch('/api/menu', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localAddMenuItem(prev, item));
  };

  const handlePatchMenuItem = async (id: string, patch: Partial<MenuItem>) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch(`/api/menu/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localPatchMenuItem(prev, id, patch));
  };

  const handleWithdrawCafeWallet = async (cafeId: string, amount: number) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch(`/api/cafes/${cafeId}/withdraw`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount }),
        });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localWithdrawCafeWallet(prev, cafeId, amount));
  };

  const handleTopUpWallet = async (amount: number) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch('/api/wallet/topup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount }),
        });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localTopUpWallet(prev, amount));
  };

  const handleMarkAllRead = async () => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch('/api/notifications/read', { method: 'POST' });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localMarkAllRead(prev));
  };

  const handleClaimVoucher = async (voucherId: string) => {
    if (apiAvailableRef.current) {
      try {
        const res = await fetch(`/api/vouchers/${voucherId}/claim`, { method: 'POST' });
        if (res.ok) return;
      } catch {
        // Fallback locally
      }
    }
    applyLocalMutation((prev) => localClaimVoucher(prev, voucherId));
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

  return (
    <MapsApiKeyContext.Provider value={mapsApiKey}>
      <div className="h-[100dvh] w-full flex flex-col overflow-hidden ambient-stage bg-[#F3F7F8] dark:bg-[#080C0E] text-slate-900 dark:text-slate-50">
        {gmpQuotaExceeded && (
          <div className="shrink-0 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200 px-4 py-2 text-xs text-center z-50">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold hover:opacity-80"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        {/* Apple Liquid Glass Top Navigation Bar (Edge-to-Edge Full-Screen App Shell) */}
        <header className="shrink-0 z-40 liquid-glass pt-safe">
          <div className="w-full px-4 sm:px-6 lg:px-8 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] h-14 flex items-center justify-between gap-3 sm:gap-6">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setMode('user');
                setUserTab('eat');
              }}
              aria-label="KampusGo Home"
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <KampusGoAppIcon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-[8px] sm:rounded-[9px] shadow-xs" />
              <KampusGoWordmark className="h-[22px] sm:h-[26px] w-auto shrink-0" />
            </a>

            {/* Segmented Mode Control */}
            <div className="inline-flex p-0.5 sm:p-1 rounded-full liquid-glass-pill shrink-0">
              <button
                type="button"
                onClick={() => setMode('user')}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 active:scale-[0.97] min-h-[34px] ${
                  mode === 'user'
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <span className="sm:hidden">Student</span>
                <span className="hidden sm:inline">{t(lang, 'userMode')}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('cafe')}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 active:scale-[0.97] min-h-[34px] ${
                  mode === 'cafe'
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <span className="sm:hidden">Cafe</span>
                <span className="hidden sm:inline">{t(lang, 'cafeMode')}</span>
              </button>
            </div>

            {/* Right Utility Controls (Uncrowded 2-button layout on mobile, expanded on sm+) */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full liquid-glass-pill text-xs">
                <Wallet className="w-3.5 h-3.5 text-brand dark:text-brand-glow" />
                <span className="font-mono-tabular font-semibold">
                  RM {store.studentWalletBalance.toFixed(2)}
                </span>
              </div>

              <label className="hidden sm:inline-flex items-center gap-1 px-2.5 h-10 rounded-full liquid-glass-pill text-xs cursor-pointer">
                <Globe className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Language)}
                  aria-label="Select language"
                  className="bg-transparent font-semibold focus:outline-none cursor-pointer"
                >
                  {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                    <option key={code} value={code} className="bg-white dark:bg-[#1C1C1E] text-zinc-900 dark:text-white">
                      {code.toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label={t(lang, 'notifications')}
                className="relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full liquid-glass-pill text-zinc-800 dark:text-zinc-100 active:scale-95 transition-transform"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-brand-solid text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setAuthSettingsOpen(true)}
                aria-label="Device Auth & Biometrics"
                title={
                  deviceAuth.enabled
                    ? `${deviceAuth.biometricEnrolled ? deviceAuth.deviceLabel : 'Device PIN'} Active`
                    : 'Set up Fingerprint / Face ID'
                }
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full liquid-glass-pill text-zinc-800 dark:text-zinc-100 active:scale-95 transition-transform"
              >
                <Fingerprint className={`w-4 h-4 ${deviceAuth.enabled ? 'text-emerald-600 dark:text-emerald-400' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label="Toggle dark mode"
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full liquid-glass-pill text-zinc-800 dark:text-zinc-100 active:scale-95 transition-transform"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {canFullscreen && (
                <button
                  type="button"
                  onClick={() => void handleToggleFullscreen()}
                  aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
                  title={isFullscreen ? 'Exit Full Screen' : 'Full Screen App'}
                  className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full liquid-glass-pill text-zinc-800 dark:text-zinc-100 active:scale-95 transition-transform"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4 text-brand dark:text-brand-glow" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobilePrefsOpen(true)}
                aria-label="App Preferences"
                className="sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-full liquid-glass-pill text-zinc-800 dark:text-zinc-100 active:scale-95 transition-transform"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              {mode === 'user' ? (
                <button
                  type="button"
                  onClick={() => {
                    setUserTab('eat');
                    setCartOpen(true);
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover active:scale-[0.97] transition-all whitespace-nowrap shrink-0 shadow-xs"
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
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover active:scale-[0.97] transition-all whitespace-nowrap shrink-0 shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t(lang, 'exportReport')}</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Full-Screen Scrollable Content Pane */}
        <main className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain w-full px-4 sm:px-6 lg:px-8 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-4 sm:pt-6 pb-28 sm:pb-32">
          {mode === 'user' ? (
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
                  onSubmitOrder={handleSubmitOrder}
                  onOrderPlaced={() => setUserTab('track')}
                  onTopUpWallet={handleTopUpWallet}
                  onClaimVoucher={handleClaimVoucher}
                  deviceAuth={deviceAuth}
                  onOpenDeviceAuth={() => setAuthSettingsOpen(true)}
                  onVerifyDeviceAuth={requestDeviceAuth}
                />
              )}

              {userTab === 'deliver' && (
                <Suspense fallback={<TabFallback />}>
                  <UserCourierView
                    lang={lang}
                    orders={store.orders}
                    courierProfile={store.courierProfile}
                    onClaimOrder={handleClaimOrder}
                    onAdvanceOrder={handleAdvanceOrder}
                  />
                </Suspense>
              )}

              {userTab === 'vouchers' && (
                <Suspense fallback={<TabFallback />}>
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
                </Suspense>
              )}

              {userTab === 'parcels' && (
                <Suspense fallback={<TabFallback />}>
                  <UserParcelView
                    lang={lang}
                    parcels={store.parcels}
                    courierId={store.courierProfile.id}
                    onRequestParcel={handleRequestParcel}
                    onClaimParcel={handleClaimParcel}
                    onUpdateParcelStatus={handleUpdateParcelStatus}
                  />
                </Suspense>
              )}

              {userTab === 'track' && (
                <Suspense fallback={<TabFallback />}>
                  <UserTrackView
                    lang={lang}
                    orders={store.orders}
                    parcels={store.parcels}
                    onRateOrder={handleRateOrder}
                    onRateParcel={handleRateParcel}
                  />
                </Suspense>
              )}
            </>
          ) : (
            <Suspense fallback={<TabFallback />}>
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
                deviceAuth={deviceAuth}
                onOpenDeviceAuth={() => setAuthSettingsOpen(true)}
                onVerifyDeviceAuth={requestDeviceAuth}
              />
            </Suspense>
          )}
        </main>

        {/* Bottom-Screen Floating Liquid Glass Pill Dock */}
        <nav
          aria-label="Primary Pill Navigation"
          className="fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-0.75rem)] sm:w-[calc(100%-1.5rem)] max-w-[580px]"
        >
          {mode === 'user' ? (
            <div className="rounded-full liquid-glass-dock px-1.5 sm:px-2 py-1.5 flex items-center justify-between gap-0.5 sm:gap-1">
              {userNavItems.map((item) => {
                const active = userTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setUserTab(item.id)}
                    className={`flex-1 min-w-0 min-h-[44px] sm:min-h-[46px] px-0.5 sm:px-2 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-150 active:scale-95 ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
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
                className="relative ml-0.5 sm:ml-1 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-brand-solid text-white flex items-center justify-center shadow-md shadow-brand/30 hover:bg-brand-hover active:scale-95 transition-transform shrink-0"
              >
                <ShoppingBag className="w-5 h-5" />
                {cartSummary.count > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-slate-900 dark:bg-white text-white dark:text-brand-ink text-[10px] font-bold font-mono-tabular flex items-center justify-center shadow">
                    {cartSummary.count}
                  </span>
                )}
              </button>
            </div>
          ) : (
            <div className="rounded-full liquid-glass-dock px-1.5 sm:px-2 py-1.5 flex items-center justify-between gap-1">
              {cafeNavItems.slice(0, 2).map((item) => {
                const active = cafeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCafeTab(item.id)}
                    className={`flex-1 min-w-0 min-h-[44px] sm:min-h-[46px] px-1.5 sm:px-2 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-150 active:scale-95 ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span className="text-[9.5px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap truncate max-w-full">
                      {item.label}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setCafeTab('menu')}
                aria-label="Manage Menu"
                className="relative mx-0.5 sm:mx-1 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-brand-solid text-white flex items-center justify-center shadow-md shadow-brand/30 hover:bg-brand-hover active:scale-95 transition-transform shrink-0"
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
                    className={`flex-1 min-w-0 min-h-[44px] sm:min-h-[46px] px-1.5 sm:px-2 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-150 active:scale-95 ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span className="text-[9.5px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap truncate max-w-full">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        {/* Push Notifications Overlay + Drawer (only loaded when toasts exist or drawer opens) */}
        {(notifOpen || activeToasts.length > 0) && (
          <Suspense fallback={null}>
            <NotificationCenter
              notifications={store.notifications || []}
              activeToasts={activeToasts}
              open={notifOpen}
              onClose={() => setNotifOpen(false)}
              onDismissToast={(id) =>
                setActiveToasts((prev) => prev.filter((item) => item.id !== id))
              }
              onMarkAllRead={handleMarkAllRead}
            />
          </Suspense>
        )}

        {/* Device Auth Settings Modal */}
        {authSettingsOpen && (
          <Suspense fallback={null}>
            <DeviceAuthSettingsModal
              open={authSettingsOpen}
              state={deviceAuth}
              onChangeState={updateDeviceAuth}
              onLockNow={() => setIsAppLocked(true)}
              onClose={() => setAuthSettingsOpen(false)}
            />
          </Suspense>
        )}

        {/* Device Auth Action Verification Modal (Checkout / Bank Payout) */}
        {pendingChallenge && (
          <Suspense fallback={null}>
            <DeviceAuthChallengeModal
              open={Boolean(pendingChallenge)}
              actionLabel={pendingChallenge.label}
              state={deviceAuth}
              onSuccess={() => {
                updateDeviceAuth({ ...deviceAuth, lastVerifiedAt: new Date().toISOString() });
                pendingChallenge.resolve(true);
                setPendingChallenge(null);
              }}
              onCancel={() => {
                pendingChallenge.resolve(false);
                setPendingChallenge(null);
              }}
            />
          </Suspense>
        )}

        {/* Mobile Preferences Bottom Sheet */}
        {mobilePrefsOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:hidden"
            onClick={() => setMobilePrefsOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[28px] liquid-glass-sheet p-5 pb-safe space-y-4"
            >
              <div className="w-10 h-1 rounded-full bg-zinc-400/50 dark:bg-white/25 mx-auto" />
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-zinc-900 dark:text-white">Preferences</h2>
                <button
                  type="button"
                  onClick={() => setMobilePrefsOpen(false)}
                  aria-label="Close preferences"
                  className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] divide-y divide-black/6 dark:divide-white/8 overflow-hidden">
                <div className="px-4 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Wallet className="w-4 h-4 text-brand dark:text-brand-glow" />
                    <span className="text-sm font-medium">Campus Wallet</span>
                  </div>
                  <span className="text-sm font-bold font-mono-tabular">
                    RM {store.studentWalletBalance.toFixed(2)}
                  </span>
                </div>

                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {darkMode ? (
                      <Moon className="w-4 h-4 text-zinc-400" />
                    ) : (
                      <Sun className="w-4 h-4 text-amber-500" />
                    )}
                    <span className="text-sm font-medium">Appearance</span>
                  </div>
                  <div className="inline-flex p-0.5 rounded-full bg-zinc-100 dark:bg-white/10">
                    <button
                      type="button"
                      onClick={() => setDarkMode(false)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        !darkMode
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      Light
                    </button>
                    <button
                      type="button"
                      onClick={() => setDarkMode(true)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        darkMode
                          ? 'bg-zinc-800 text-white shadow-xs'
                          : 'text-zinc-500'
                      }`}
                    >
                      Dark
                    </button>
                  </div>
                </div>

                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Globe className="w-4 h-4 text-zinc-400" />
                    <span className="text-sm font-medium">Language</span>
                  </div>
                  <div className="inline-flex p-0.5 rounded-full bg-zinc-100 dark:bg-white/10">
                    {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLang(code)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                          lang === code
                            ? 'bg-brand-solid text-white shadow-xs'
                            : 'text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {code.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobilePrefsOpen(false);
                    setAuthSettingsOpen(true);
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                >
                  <div className="flex items-center gap-3">
                    <Fingerprint
                      className={`w-4 h-4 ${
                        deviceAuth.enabled ? 'text-emerald-500' : 'text-zinc-400'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-medium">Biometrics &amp; Security PIN</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {deviceAuth.enabled
                          ? `${deviceAuth.biometricEnrolled ? deviceAuth.deviceLabel : '4-digit PIN'} active`
                          : 'Tap to enable Face ID or Fingerprint'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-400" />
                </button>

                {canFullscreen && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobilePrefsOpen(false);
                      void handleToggleFullscreen();
                    }}
                    className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-3">
                      {isFullscreen ? (
                        <Minimize2 className="w-4 h-4 text-brand dark:text-brand-glow" />
                      ) : (
                        <Maximize2 className="w-4 h-4 text-zinc-400" />
                      )}
                      <div>
                        <p className="text-sm font-medium">
                          {isFullscreen ? 'Exit Full Screen' : 'Full Screen App'}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {isFullscreen ? 'Tap to restore browser bars' : 'Expand across entire display'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-400" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Optional App Lock Screen when requireOnAppOpen is enabled */}
        {isAppLocked && deviceAuth.enabled && (
          <Suspense fallback={null}>
            <DeviceLockOverlay
              open={isAppLocked}
              state={deviceAuth}
              onUnlocked={() => {
                updateDeviceAuth({ ...deviceAuth, lastVerifiedAt: new Date().toISOString() });
                setIsAppLocked(false);
              }}
            />
          </Suspense>
        )}
      </div>
    </MapsApiKeyContext.Provider>
  );
}
