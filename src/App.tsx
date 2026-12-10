import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Bike,
  Package,
  ShoppingBag,
  UtensilsCrossed,
  Wallet,
  Navigation,
  ClipboardList,
  Layers,
  BarChart3,
  Ticket,
  User,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { KampusGoAppIcon, KampusGoWordmark } from './components/KampusGoBrand';
import { UserEatView } from './components/UserEatView';
import { t } from './lib/i18n';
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
const ProfilePage = lazy(() =>
  import('./components/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = lazy(() =>
  import('./components/SettingsPage').then((m) => ({ default: m.SettingsPage }))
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
  const [pendingChallenge, setPendingChallenge] = useState<{
    label: string;
    resolve: (ok: boolean) => void;
  } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [autoFullscreen, setAutoFullscreen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem('kampusgo_fullscreen_default_v1');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const apiAvailableRef = useRef<boolean>(false);

  const canFullscreen =
    typeof document !== 'undefined' &&
    Boolean(document.fullscreenEnabled || (document as Document & { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled);

  const updateAutoFullscreen = useCallback((enabled: boolean) => {
    setAutoFullscreen(enabled);
    try {
      window.localStorage.setItem('kampusgo_fullscreen_default_v1', String(enabled));
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  const enterFullscreenSafe = useCallback(async () => {
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (document.fullscreenElement || doc.webkitFullscreenElement) return;
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
    } catch {
      // Ignore if host iframe or browser blocks programmatic Fullscreen; full-viewport 100dvh shell remains active
    }
  }, []);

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
        updateAutoFullscreen(false);
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        updateAutoFullscreen(true);
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore if host iframe blocks native Fullscreen API; full-viewport shell remains active
    }
  }, [updateAutoFullscreen]);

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

  useEffect(() => {
    if (!autoFullscreen || !canFullscreen) return;
    void enterFullscreenSafe();

    const onFirstInteraction = () => {
      void enterFullscreenSafe();
      window.removeEventListener('pointerdown', onFirstInteraction, true);
      window.removeEventListener('keydown', onFirstInteraction, true);
    };
    window.addEventListener('pointerdown', onFirstInteraction, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstInteraction, { capture: true, passive: true });

    return () => {
      window.removeEventListener('pointerdown', onFirstInteraction, true);
      window.removeEventListener('keydown', onFirstInteraction, true);
    };
  }, [autoFullscreen, canFullscreen, enterFullscreenSafe]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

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

  const handleChangeModeFromSettings = useCallback((nextMode: AppMode) => {
    setMode(nextMode);
    if (nextMode === 'cafe') {
      setCafeTab('settings');
    } else {
      setUserTab('settings');
    }
  }, []);

  const userNavItems: {
    id: UserTab;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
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
      mobileLabel: lang === 'en' ? 'Parcels' : t(lang, 'navParcels'),
      icon: <Package className="w-[18px] h-[18px]" />,
    },
    {
      id: 'track',
      label: t(lang, 'navTrack'),
      mobileLabel: lang === 'en' ? 'Track' : t(lang, 'navTrack'),
      icon: <Navigation className="w-[18px] h-[18px]" />,
    },
    {
      id: 'profile',
      label: t(lang, 'navProfile'),
      mobileLabel: t(lang, 'navProfile'),
      icon: <User className="w-[18px] h-[18px]" />,
      badge: unreadCount,
    },
    {
      id: 'settings',
      label: t(lang, 'navSettings'),
      mobileLabel: t(lang, 'navSettings'),
      icon: <Settings className="w-[18px] h-[18px]" />,
    },
  ];

  const cafeNavItems: {
    id: CafeTab;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'orders',
      label: t(lang, 'navCafeOrders'),
      mobileLabel: t(lang, 'navCafeOrders'),
      icon: <ClipboardList className="w-[18px] h-[18px]" />,
    },
    {
      id: 'menu',
      label: t(lang, 'navCafeMenu'),
      mobileLabel: lang === 'en' ? 'Menu' : t(lang, 'navCafeMenu'),
      icon: <Layers className="w-[18px] h-[18px]" />,
    },
    {
      id: 'wallet',
      label: t(lang, 'navCafeWallet'),
      mobileLabel: t(lang, 'navCafeWallet'),
      icon: <Wallet className="w-[18px] h-[18px]" />,
    },
    {
      id: 'analytics',
      label: t(lang, 'navCafeAnalytics'),
      mobileLabel: t(lang, 'navCafeAnalytics'),
      icon: <BarChart3 className="w-[18px] h-[18px]" />,
    },
    {
      id: 'profile',
      label: t(lang, 'navProfile'),
      mobileLabel: t(lang, 'navProfile'),
      icon: <User className="w-[18px] h-[18px]" />,
      badge: unreadCount,
    },
    {
      id: 'settings',
      label: t(lang, 'navSettings'),
      mobileLabel: t(lang, 'navSettings'),
      icon: <Settings className="w-[18px] h-[18px]" />,
    },
  ];

  const primaryUserItems = userNavItems.slice(0, 5);
  const utilityUserItems = userNavItems.slice(5);
  const primaryCafeItems = cafeNavItems.slice(0, 4);
  const utilityCafeItems = cafeNavItems.slice(4);

  const renderSidebarNavContent = () => (
    <>
      {/* Sidebar Brand & Close Button */}
      <div className="shrink-0 px-3 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3 border-b border-black/6 dark:border-white/8 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (mode === 'user') setUserTab('eat');
            else setCafeTab('orders');
            setSidebarOpen(false);
          }}
          aria-label="KampusGo Home"
          title="KampusGo"
          className="inline-flex items-center gap-2.5 min-w-0 rounded-xl p-1 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
        >
          <KampusGoAppIcon className="w-8 h-8 rounded-[9px] shadow-xs shrink-0" />
          <KampusGoWordmark className="h-[22px] w-auto shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Hide sidebar"
          title="Hide sidebar"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors shrink-0"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Sidebar Navigation Items */}
      <nav
        aria-label="Primary Sidebar Navigation"
        className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-2.5 py-3 space-y-1"
      >
        {(mode === 'user' ? primaryUserItems : primaryCafeItems).map((item) => {
          const active = mode === 'user' ? userTab === item.id : cafeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (mode === 'user') setUserTab(item.id as UserTab);
                else setCafeTab(item.id as CafeTab);
                setSidebarOpen(false);
              }}
              className={`w-full min-h-[44px] px-3 gap-3 rounded-xl flex items-center justify-start transition-colors duration-150 active:scale-[0.98] ${
                active
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <span className="relative shrink-0">{item.icon}</span>
              <span className="text-[13px] font-medium whitespace-nowrap truncate">
                {item.label}
              </span>
            </button>
          );
        })}

        <div className="my-2.5 border-t border-black/6 dark:border-white/8" />

        {(mode === 'user' ? utilityUserItems : utilityCafeItems).map((item) => {
          const active = mode === 'user' ? userTab === item.id : cafeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (mode === 'user') setUserTab(item.id as UserTab);
                else setCafeTab(item.id as CafeTab);
                setSidebarOpen(false);
              }}
              className={`w-full min-h-[44px] px-3 gap-3 rounded-xl flex items-center justify-between transition-colors duration-150 active:scale-[0.98] ${
                active
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center min-w-0 gap-3">
                <span className="relative shrink-0">{item.icon}</span>
                <span className="text-[13px] font-medium whitespace-nowrap truncate">
                  {item.label}
                </span>
              </span>

              {item.badge && item.badge > 0 ? (
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold font-mono-tabular flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-brand-solid text-white'
                      : 'bg-brand/15 text-brand-ink dark:text-brand-glow'
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Sidebar Bottom Utility & Action Area */}
      <div className="shrink-0 p-2.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] border-t border-black/6 dark:border-white/8 space-y-2">
        {mode === 'user' && (
          <button
            type="button"
            onClick={() => {
              setUserTab('eat');
              setCartOpen(true);
              setSidebarOpen(false);
            }}
            aria-label="Open Order Bag"
            className="w-full min-h-[44px] px-3 rounded-xl bg-brand-solid text-white hover:bg-brand-hover active:scale-[0.98] transition-colors flex items-center justify-between gap-2 shadow-xs"
          >
            <span className="flex items-center gap-2.5">
              <ShoppingBag className="w-[18px] h-[18px] shrink-0" />
              <span className="text-[13px] font-semibold whitespace-nowrap">
                {t(lang, 'bag')} ({cartSummary.count})
              </span>
            </span>

            {cartSummary.subtotal > 0 && (
              <span className="text-xs font-mono-tabular font-semibold">
                RM {cartSummary.subtotal.toFixed(2)}
              </span>
            )}
          </button>
        )}

        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => {
              setNotifOpen(true);
              setSidebarOpen(false);
            }}
            aria-label={t(lang, 'notifications')}
            className="relative flex-1 min-h-[38px] px-2.5 rounded-xl text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors flex items-center justify-center gap-2"
          >
            <span className="relative">
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[13px] h-[13px] px-0.5 rounded-full bg-brand-solid text-white text-[8.5px] font-semibold font-mono-tabular flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </span>
            <span className="text-xs font-medium whitespace-nowrap truncate">Alerts</span>
          </button>

          {canFullscreen && (
            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              title={isFullscreen ? 'Exit Full Screen' : 'Full Screen App'}
              className="w-10 min-h-[38px] rounded-xl text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors flex items-center justify-center shrink-0"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-brand dark:text-brand-glow" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>
    </>
  );

  return (
    <MapsApiKeyContext.Provider value={mapsApiKey}>
      <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[#F5F7FA] dark:bg-[#0D1114] text-slate-900 dark:text-slate-50">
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

        {/* Full-Screen Canvas with Hidden Left Sidebar Triggered by Button */}
        <div className="flex-1 min-h-0 flex w-full overflow-hidden relative">
          {/* Floating Sidebar Toggle Button (Shown when sidebar is hidden) */}
          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              title="Open menu"
              className="fixed top-[max(0.85rem,env(safe-area-inset-top))] left-[max(0.85rem,env(safe-area-inset-left))] z-30 min-h-[44px] px-2.5 rounded-2xl liquid-glass-dock flex items-center gap-2 text-zinc-800 dark:text-zinc-100 hover:scale-[1.02] active:scale-95 transition-transform"
            >
              <KampusGoAppIcon className="w-6 h-6 rounded-[7px] shrink-0" />
              <PanelLeftOpen className="w-4 h-4 text-zinc-600 dark:text-zinc-300 shrink-0" />
              {unreadCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-brand-solid text-white text-[10px] font-semibold font-mono-tabular flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          )}

          {/* Slide-Out Left Icon Sidebar Backdrop */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs transition-opacity"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* Slide-Out Left Sidebar Drawer (Hidden by default off-canvas) */}
          <aside
            aria-hidden={!sidebarOpen}
            className={`fixed inset-y-0 left-0 z-50 w-[252px] max-w-[82vw] flex flex-col bg-white/95 dark:bg-[#12171B]/95 backdrop-blur-xl border-r border-black/10 dark:border-white/10 shadow-2xl pl-[env(safe-area-inset-left)] transition-transform duration-200 ease-out ${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
            }`}
          >
            {renderSidebarNavContent()}
          </aside>

          {/* Full-Screen Scrollable Content Pane */}
          <main className="flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-y-contain px-4 sm:px-6 lg:px-8 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(4.5rem,calc(env(safe-area-inset-top)+3.75rem))] sm:pt-[4.75rem] pb-28 sm:pb-32">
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

                {userTab === 'profile' && (
                  <Suspense fallback={<TabFallback />}>
                    <ProfilePage
                      lang={lang}
                      mode={mode}
                      store={store}
                      unreadCount={unreadCount}
                      onTopUpWallet={handleTopUpWallet}
                      onOpenNotifications={() => setNotifOpen(true)}
                      onOpenSettings={() => setUserTab('settings')}
                      onOpenVouchers={() => setUserTab('vouchers')}
                    />
                  </Suspense>
                )}

                {userTab === 'settings' && (
                  <Suspense fallback={<TabFallback />}>
                    <SettingsPage
                      mode={mode}
                      onChangeMode={handleChangeModeFromSettings}
                      lang={lang}
                      onChangeLang={setLang}
                      darkMode={darkMode}
                      onChangeDarkMode={setDarkMode}
                      canFullscreen={canFullscreen}
                      isFullscreen={isFullscreen}
                      autoFullscreen={autoFullscreen}
                      onChangeAutoFullscreen={(enabled) => {
                        updateAutoFullscreen(enabled);
                        if (enabled) {
                          void enterFullscreenSafe();
                        } else if (isFullscreen) {
                          void handleToggleFullscreen();
                        }
                      }}
                      onToggleFullscreen={handleToggleFullscreen}
                      deviceAuth={deviceAuth}
                      onOpenDeviceAuth={() => setAuthSettingsOpen(true)}
                      onLockNow={() => setIsAppLocked(true)}
                      unreadCount={unreadCount}
                      onOpenNotifications={() => setNotifOpen(true)}
                      onExportCsv={handleExportCsv}
                      store={store}
                    />
                  </Suspense>
                )}
              </>
            ) : cafeTab === 'profile' ? (
              <Suspense fallback={<TabFallback />}>
                <ProfilePage
                  lang={lang}
                  mode={mode}
                  store={store}
                  unreadCount={unreadCount}
                  onTopUpWallet={handleTopUpWallet}
                  onOpenNotifications={() => setNotifOpen(true)}
                  onOpenSettings={() => setCafeTab('settings')}
                />
              </Suspense>
            ) : cafeTab === 'settings' ? (
              <Suspense fallback={<TabFallback />}>
                <SettingsPage
                  mode={mode}
                  onChangeMode={handleChangeModeFromSettings}
                  lang={lang}
                  onChangeLang={setLang}
                  darkMode={darkMode}
                  onChangeDarkMode={setDarkMode}
                  canFullscreen={canFullscreen}
                  isFullscreen={isFullscreen}
                  autoFullscreen={autoFullscreen}
                  onChangeAutoFullscreen={(enabled) => {
                    updateAutoFullscreen(enabled);
                    if (enabled) {
                      void enterFullscreenSafe();
                    } else if (isFullscreen) {
                      void handleToggleFullscreen();
                    }
                  }}
                  onToggleFullscreen={handleToggleFullscreen}
                  deviceAuth={deviceAuth}
                  onOpenDeviceAuth={() => setAuthSettingsOpen(true)}
                  onLockNow={() => setIsAppLocked(true)}
                  unreadCount={unreadCount}
                  onOpenNotifications={() => setNotifOpen(true)}
                  onExportCsv={handleExportCsv}
                  store={store}
                />
              </Suspense>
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

          {/* Bottom Floating Liquid Glass Pill Navigation Dock */}
          <nav
            aria-label="Primary Pill Navigation"
            className="fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-0.75rem)] sm:w-[calc(100%-1.5rem)] max-w-[780px]"
          >
            <div className="liquid-glass-dock rounded-full p-1.5 flex items-center gap-1">
              <div className="flex-1 min-w-0 flex items-center justify-between gap-1 overflow-x-auto no-scrollbar">
                {(mode === 'user' ? userNavItems : cafeNavItems).map((item) => {
                  const active = mode === 'user' ? userTab === item.id : cafeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (mode === 'user') setUserTab(item.id as UserTab);
                        else setCafeTab(item.id as CafeTab);
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`min-h-[44px] flex-1 shrink-0 rounded-full px-2.5 sm:px-3 py-1.5 flex items-center justify-center gap-1.5 transition-colors duration-150 active:scale-[0.97] ${
                        active
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="relative shrink-0 flex items-center justify-center">
                        {item.icon}
                        {item.badge && item.badge > 0 ? (
                          <span
                            className={`absolute -top-1.5 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full text-[9px] font-semibold font-mono-tabular flex items-center justify-center ${
                              active
                                ? 'bg-brand-solid text-white'
                                : 'bg-brand-solid text-white'
                            }`}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-[11px] sm:text-xs font-medium whitespace-nowrap">
                        {item.mobileLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {mode === 'user' && (
                <button
                  type="button"
                  onClick={() => {
                    setUserTab('eat');
                    setCartOpen(true);
                  }}
                  aria-label="Open Order Bag"
                  title="Order Bag"
                  className="relative w-11 h-11 rounded-full bg-brand-solid text-white hover:bg-brand-hover active:scale-95 transition-colors flex items-center justify-center shrink-0 shadow-sm"
                >
                  <ShoppingBag className="w-[18px] h-[18px]" />
                  {cartSummary.count > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[10px] font-semibold font-mono-tabular flex items-center justify-center shadow-xs">
                      {cartSummary.count}
                    </span>
                  )}
                </button>
              )}
            </div>
          </nav>
        </div>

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
