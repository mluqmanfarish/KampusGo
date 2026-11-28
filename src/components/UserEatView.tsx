import React, { Suspense, lazy, memo, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Star,
  Plus,
  Minus,
  ShoppingBag,
  ShieldCheck,
  CreditCard,
  Wallet,
  Bike,
  Store,
  X,
  CheckCircle2,
  MapPin,
  ArrowRight,
  Ticket,
  Crosshair,
  ChevronDown,
  ChevronUp,
  Fingerprint,
  ScanFace,
  FileText,
} from 'lucide-react';
import { CAMPUS_NODES } from '../data/campus';
import { IMAGE_MAP } from '../lib/images';
import { t } from '../lib/i18n';
import { useGoogleMapsAvailable } from '../lib/mapsContext';
import type { DeviceAuthState } from '../lib/deviceAuth';
import { buildOrderInvoice, type InvoiceData } from '../lib/invoice';
import { CampusMap } from './CampusMap';
import { InvoiceReceiptModal } from './InvoiceReceiptModal';
import type {
  Cafe,
  DetectedUserLocation,
  FoodOrder,
  FulfillmentType,
  ImageKey,
  Language,
  MenuCategory,
  MenuItem,
  OrderItem,
  Voucher,
} from '../types';

const GoogleMapsHost = lazy(() =>
  import('./RealCampusGoogleMap').then((m) => ({ default: m.GoogleMapsHost }))
);

interface OrderSubmitPayload {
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
}

interface MenuDishCardProps {
  item: MenuItem;
  cafeName?: string;
  qty: number;
  differentCafeInCart: boolean;
  onUpdateCart: (menuItemId: string, delta: number) => void;
}

const MenuDishCard: React.FC<MenuDishCardProps> = memo(
  ({ item, cafeName, qty, differentCafeInCart, onUpdateCart }) => {
    const outOfStock = !item.available || item.stock <= 0;

    return (
      <article className="card-perf surface-card rounded-[20px] sm:rounded-[24px] overflow-hidden flex flex-row sm:flex-col items-center sm:items-stretch justify-between gap-3 sm:gap-0 p-3 sm:p-0 transition-all duration-150 sm:hover:-translate-y-0.5 sm:hover:shadow-md">
        <div className="relative w-22 h-22 sm:w-full sm:aspect-[4/3] rounded-2xl sm:rounded-none bg-zinc-200 dark:bg-zinc-800 overflow-hidden shrink-0">
          <img
            src={IMAGE_MAP[item.imageKey]}
            alt={item.name}
            width={400}
            height={300}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover ${
              outOfStock ? 'opacity-40 grayscale' : ''
            }`}
          />
          {outOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-[2px]">
              <span className="px-2.5 py-1 rounded-full bg-black/80 text-white text-[10px] sm:text-xs font-semibold">
                Sold Out
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch sm:p-4 sm:pb-3">
          <div>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {cafeName} · {item.prepMins}m
            </p>
            <h3 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white mt-0.5 leading-snug truncate sm:whitespace-normal">
              {item.name}
            </h3>
            <p className="hidden sm:line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
              {item.description}
            </p>
          </div>

          <div className="mt-2 sm:mt-4 sm:pt-3 sm:border-t sm:border-black/5 sm:dark:border-white/6 flex items-center justify-between gap-2">
            <div>
              <span className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white font-mono-tabular">
                RM {item.price.toFixed(2)}
              </span>
              <span className="hidden sm:block text-[11px] text-zinc-500 dark:text-zinc-400 font-mono-tabular">
                {item.stock} left · {item.calories} kcal
              </span>
            </div>

            {qty > 0 ? (
              <div className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-[#242428] p-0.5 sm:p-1">
                <button
                  type="button"
                  onClick={() => onUpdateCart(item.id, -1)}
                  aria-label={`Remove one ${item.name}`}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-white/10 transition-colors"
                >
                  <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <span className="w-5 sm:w-6 text-center text-xs sm:text-sm font-semibold font-mono-tabular">
                  {qty}
                </span>
                <button
                  type="button"
                  disabled={qty >= item.stock}
                  onClick={() => onUpdateCart(item.id, 1)}
                  aria-label={`Add one ${item.name}`}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-brand-solid text-white hover:bg-brand-hover disabled:opacity-40 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={outOfStock || differentCafeInCart}
                onClick={() => onUpdateCart(item.id, 1)}
                aria-label={`Add ${item.name}`}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center hover:bg-brand-solid hover:text-white dark:hover:bg-brand-solid dark:hover:text-white disabled:opacity-35 transition-colors active:scale-95 shrink-0"
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }
);

interface UserEatViewProps {
  lang: Language;
  cafes: Cafe[];
  menuItems: MenuItem[];
  vouchers: Voucher[];
  studentWalletBalance: number;
  selectedCafeId: string;
  onSelectCafeId: (cafeId: string) => void;
  selectedVoucherCode: string | null;
  onSelectVoucherCode: (code: string | null) => void;
  onOpenVouchersPage: () => void;
  cartOpen: boolean;
  onSetCartOpen: (open: boolean) => void;
  cart: Record<string, number>;
  onUpdateCart: (menuItemId: string, delta: number) => void;
  onClearCart: () => void;
  onSubmitOrder: (payload: OrderSubmitPayload) => Promise<FoodOrder>;
  onOrderPlaced: (order: FoodOrder) => void;
  onTopUpWallet: (amount: number) => Promise<void>;
  onClaimVoucher: (voucherId: string) => Promise<void>;
  deviceAuth?: DeviceAuthState;
  onOpenDeviceAuth?: () => void;
  onVerifyDeviceAuth?: (actionLabel: string) => Promise<boolean>;
}

const DISH_PAGE_SIZE = 18;

const CATEGORIES: { id: 'All' | MenuCategory; thumb: ImageKey }[] = [
  { id: 'All', thumb: 'ramen' },
  { id: 'Nasi Goreng', thumb: 'ramen' },
  { id: 'Nasi & Lauk', thumb: 'ramen' },
  { id: 'Mee & Noodles', thumb: 'ramen' },
  { id: 'Chicken & Snacks', thumb: 'burger' },
  { id: 'Western & Grill', thumb: 'pasta' },
  { id: 'Burgers', thumb: 'burger' },
  { id: 'Sayur & Telur', thumb: 'poke' },
  { id: 'Bowls', thumb: 'poke' },
  { id: 'Coffee & Tea', thumb: 'matcha' },
  { id: 'Pasta', thumb: 'pasta' },
  { id: 'Bakery', thumb: 'matcha' },
];

export const UserEatView: React.FC<UserEatViewProps> = ({
  lang,
  cafes,
  menuItems,
  vouchers,
  studentWalletBalance,
  selectedCafeId,
  onSelectCafeId,
  selectedVoucherCode,
  onSelectVoucherCode,
  onOpenVouchersPage,
  cartOpen,
  onSetCartOpen,
  cart,
  onUpdateCart,
  onClearCart,
  onSubmitOrder,
  onOrderPlaced,
  onTopUpWallet,
  onClaimVoucher,
  deviceAuth,
  onOpenDeviceAuth,
  onVerifyDeviceAuth,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(DISH_PAGE_SIZE);
  const [activePoster, setActivePoster] = useState<{ title: string; imageUrl: string } | null>(null);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [claimingVoucherId, setClaimingVoucherId] = useState<string | null>(null);

  const [fulfillment, setFulfillment] = useState<FulfillmentType>('student_courier');
  const [dropoffNodeId, setDropoffNodeId] = useState<string>('mahallah-zahrawi');
  const [roomDetail, setRoomDetail] = useState<string>('Block B · Room 204');
  const [tip, setTip] = useState<number>(1.5);
  const [paymentMethod, setPaymentMethod] = useState<
    'Campus Wallet' | 'Mastercard •••• 5227' | 'Visa •••• 4929'
  >('Mastercard •••• 5227');
  const [cardPin, setCardPin] = useState<string>('4820');
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<FoodOrder | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);
  const googleMapsAvailable = useGoogleMapsAvailable();
  const [showGoogleMapVisual, setShowGoogleMapVisual] = useState(false);
  const [autoDetectMap, setAutoDetectMap] = useState(false);
  const [detectedLocation, setDetectedLocation] = useState<DetectedUserLocation | null>(null);

  const handleLocationDetected = (info: DetectedUserLocation) => {
    setDetectedLocation(info);
    const haystack = `${info.nearestPlaceName || ''} ${info.nearestAddress || ''}`.toLowerCase();
    const matchedDorm = CAMPUS_NODES.find(
      (n) =>
        n.type === 'dorm' &&
        haystack.includes(n.name.replace('Mahallah ', '').toLowerCase())
    );
    if (matchedDorm) {
      setDropoffNodeId(matchedDorm.id);
    }
  };

  const cafeById = useMemo(
    () => new Map(cafes.map((c) => [c.id, c])),
    [cafes]
  );

  const activeCafe = useMemo(
    () => (selectedCafeId === 'all' ? null : cafeById.get(selectedCafeId) || null),
    [cafeById, selectedCafeId]
  );

  const availableCategories = useMemo(() => {
    const cafeItems =
      selectedCafeId === 'all'
        ? menuItems
        : menuItems.filter((item) => item.cafeId === selectedCafeId);
    const present = new Set(cafeItems.map((i) => i.category));
    return CATEGORIES.filter((cat) => cat.id === 'All' || present.has(cat.id));
  }, [menuItems, selectedCafeId]);

  const effectiveCategory = availableCategories.some((c) => c.id === selectedCategory)
    ? selectedCategory
    : 'All';

  useEffect(() => {
    setVisibleCount(DISH_PAGE_SIZE);
  }, [selectedCafeId, effectiveCategory, searchQuery]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCafeId !== 'all' && item.cafeId !== selectedCafeId) return false;
      if (effectiveCategory !== 'All' && item.category !== effectiveCategory) return false;
      if (q) {
        const cafeName = cafeById.get(item.cafeId)?.name.toLowerCase() || '';
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          cafeName.includes(q)
        );
      }
      return true;
    });
  }, [menuItems, selectedCafeId, effectiveCategory, searchQuery, cafeById]);

  const visibleDishes = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  const cafeItemCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of menuItems) {
      counts.set(item.cafeId, (counts.get(item.cafeId) || 0) + 1);
    }
    return counts;
  }, [menuItems]);

  const visibleCafes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return cafes;
    return cafes.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.cuisine.toLowerCase().includes(q)
    );
  }, [cafes, searchQuery]);

  const featuredDish = useMemo(
    () => filteredItems[0] || menuItems[0] || null,
    [filteredItems, menuItems]
  );

  const cartItems: (MenuItem & { qty: number })[] = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = menuItems.find((m) => m.id === id);
        return item ? { ...item, qty } : null;
      })
      .filter((x): x is MenuItem & { qty: number } => x !== null);
  }, [cart, menuItems]);

  const cartCafe = useMemo(() => {
    if (cartItems.length === 0) return cafes[0];
    return cafes.find((c) => c.id === cartItems[0].cafeId) || cafes[0];
  }, [cartItems, cafes]);

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = fulfillment === 'student_courier' && cartItems.length > 0 ? 2.75 : 0;
  const activeTip = fulfillment === 'student_courier' && cartItems.length > 0 ? tip : 0;

  const selectedVoucher = useMemo(() => {
    if (!selectedVoucherCode) return null;
    return (
      vouchers.find(
        (v) => v.code.toUpperCase() === selectedVoucherCode.toUpperCase() && !v.used
      ) || null
    );
  }, [vouchers, selectedVoucherCode]);

  const voucherValidation = useMemo(() => {
    if (!selectedVoucher) return { eligible: false, discount: 0, reason: null as string | null };
    if (cartItems.length === 0) {
      return { eligible: false, discount: 0, reason: 'Add dishes to apply this voucher.' };
    }
    if (selectedVoucher.cafeId && cartCafe && selectedVoucher.cafeId !== cartCafe.id) {
      const targetCafeName =
        cafes.find((c) => c.id === selectedVoucher.cafeId)?.name || 'selected cafe';
      return {
        eligible: false,
        discount: 0,
        reason: `Valid only for ${targetCafeName} orders.`,
      };
    }
    if (subtotal < selectedVoucher.minSpend) {
      return {
        eligible: false,
        discount: 0,
        reason: `Add RM ${(selectedVoucher.minSpend - subtotal).toFixed(2)} more (min RM ${selectedVoucher.minSpend.toFixed(2)}).`,
      };
    }
    if (selectedVoucher.discountType === 'free_delivery') {
      if (deliveryFee === 0) {
        return {
          eligible: false,
          discount: 0,
          reason: 'Switch to Student Courier delivery to use free delivery.',
        };
      }
      return { eligible: true, discount: deliveryFee, reason: null };
    }
    if (selectedVoucher.discountType === 'flat') {
      return {
        eligible: true,
        discount: Math.min(subtotal, selectedVoucher.value),
        reason: null,
      };
    }
    return {
      eligible: true,
      discount: Number(((subtotal * selectedVoucher.value) / 100).toFixed(2)),
      reason: null,
    };
  }, [selectedVoucher, cartItems.length, cartCafe, cafes, subtotal, deliveryFee]);

  const discountAmount = voucherValidation.eligible ? voucherValidation.discount : 0;
  const grandTotal = Number(Math.max(0, subtotal + deliveryFee + activeTip - discountAmount).toFixed(2));

  const handleClaimAndSelectVoucher = async (voucher: Voucher) => {
    setClaimingVoucherId(voucher.id);
    try {
      await onClaimVoucher(voucher.id);
      onSelectVoucherCode(voucher.code);
      setPromoMessage(null);
    } finally {
      setClaimingVoucherId(null);
    }
  };

  const handleApplyPromoCode = async () => {
    const code = promoCodeInput.trim().toUpperCase();
    if (!code) return;
    const match = vouchers.find((v) => v.code.toUpperCase() === code);
    if (!match) {
      setPromoMessage(`Code "${code}" was not found.`);
      return;
    }
    if (match.used) {
      setPromoMessage(`Code "${code}" has already been redeemed.`);
      return;
    }
    if (!match.claimed) {
      await onClaimVoucher(match.id);
    }
    onSelectVoucherCode(match.code);
    setPromoCodeInput('');
    setPromoMessage(null);
  };

  const selectedDropoffNode =
    CAMPUS_NODES.find((n) => n.id === dropoffNodeId) || CAMPUS_NODES[5];

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0 || !cartCafe) return;
    setCheckoutError(null);

    if (paymentMethod === 'Campus Wallet' && studentWalletBalance < grandTotal) {
      setCheckoutError('Insufficient Campus Wallet balance. Top up or select a card.');
      return;
    }

    if (deviceAuth?.enabled && deviceAuth.requireOnCheckout && onVerifyDeviceAuth) {
      const approved = await onVerifyDeviceAuth(
        `Authorize RM ${grandTotal.toFixed(2)} · ${cartCafe.name}`
      );
      if (!approved) {
        setCheckoutError('Device authentication cancelled. Order not submitted.');
        return;
      }
    } else if (cardPin.trim().length < 4) {
      setCheckoutError('Enter your 4-digit Security PIN.');
      return;
    }

    setSubmitting(true);
    try {
      const payloadItems: OrderItem[] = cartItems.map((c) => ({
        menuItemId: c.id,
        name: c.name,
        price: c.price,
        quantity: c.qty,
        imageKey: c.imageKey,
      }));

      const created = await onSubmitOrder({
        cafeId: cartCafe.id,
        customerName: 'Sufi',
        dropoffNodeId,
        dropoffLabel: `${selectedDropoffNode.name}${roomDetail ? ` · ${roomDetail}` : ''}`,
        fulfillment,
        items: payloadItems,
        tip: activeTip,
        paymentMethod,
        notes,
        voucherCode: voucherValidation.eligible && selectedVoucher ? selectedVoucher.code : null,
      });
      onClearCart();
      onSelectVoucherCode(null);
      setOrderSuccess(created);
      onOrderPlaced(created);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Payment error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* Compact Location Strip + Hero Headline + Single Unified Search */}
      <section className="space-y-3.5 sm:space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-brand dark:text-brand-glow shrink-0" />
            <span className="truncate">
              {selectedDropoffNode.name}
              {detectedLocation ? ` · GPS (${detectedLocation.lat.toFixed(3)}, ${detectedLocation.lng.toFixed(3)})` : ''}
            </span>
          </div>

          {googleMapsAvailable && (
            <div className="flex items-center gap-1.5 shrink-0">
              {!showGoogleMapVisual && (
                <button
                  type="button"
                  onClick={() => {
                    setAutoDetectMap(true);
                    setShowGoogleMapVisual(true);
                  }}
                  className="liquid-glass-pill inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-full text-[11px] font-semibold text-brand-ink dark:text-brand-glow hover:bg-brand/10 active:scale-95 transition-all"
                >
                  <Crosshair className="w-3 h-3" />
                  <span>GPS</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!showGoogleMapVisual) setAutoDetectMap(false);
                  setShowGoogleMapVisual((v) => !v);
                }}
                className="liquid-glass-pill inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-full text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 active:scale-95 transition-all"
              >
                <span>{showGoogleMapVisual ? 'Hide Map' : 'Map'}</span>
                {showGoogleMapVisual ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Hungry? <span className="font-normal text-zinc-500 dark:text-zinc-400">Order &amp; Eat.</span>
          </h1>

          <div className="relative w-full sm:w-80 lg:w-96">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(lang, 'searchMenu')}
              className="w-full min-h-[44px] pl-10 pr-9 py-2.5 rounded-full bg-white dark:bg-[#11171B] border border-black/8 dark:border-white/10 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-brand"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 absolute right-1.5 top-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Expandable Google Maps Visual (hidden until tapped so mobile stays clean) */}
        {googleMapsAvailable && showGoogleMapVisual && (
          <Suspense
            fallback={
              <div className="h-[240px] sm:h-[300px] rounded-2xl bg-zinc-100 dark:bg-[#14161B] flex items-center justify-center text-xs text-zinc-500">
                Loading Google Maps...
              </div>
            }
          >
            <GoogleMapsHost
              heightClass="h-[240px] sm:h-[300px]"
              onLocationDetected={handleLocationDetected}
              autoDetectOnMount={autoDetectMap}
            />
          </Suspense>
        )}
      </section>

      {/* Horizontal Campus Cafes Rail (Mobile Carousel -> Desktop Grid) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            {t(lang, 'chooseCafe')}
          </h2>
          {selectedCafeId !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCafeId('all')}
              className="text-xs font-semibold text-brand-ink dark:text-brand-glow hover:underline"
            >
              Show All
            </button>
          )}
        </div>

        <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-1 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-5 sm:gap-3">
          {visibleCafes.map((cafe) => {
            const active = selectedCafeId === cafe.id;
            const itemCount = cafeItemCounts.get(cafe.id) || 0;
            return (
              <button
                key={cafe.id}
                type="button"
                onClick={() => {
                  onSelectCafeId(active ? 'all' : cafe.id);
                  setSelectedCategory('All');
                }}
                className={`w-[205px] sm:w-auto shrink-0 snap-start text-left rounded-[20px] p-3 transition-all flex items-center gap-3 active:scale-[0.98] ${
                  active
                    ? 'border border-brand bg-brand/10'
                    : 'surface-card hover:border-zinc-300 dark:hover:border-white/20'
                }`}
              >
                <img
                  src={IMAGE_MAP[cafe.heroImage]}
                  alt={cafe.name}
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white truncate">
                    {cafe.name}
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1 font-mono-tabular truncate">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                    <span>{cafe.rating.toFixed(1)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{itemCount} items</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Chef's Pick + Sleek Promo Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        {featuredDish && (
          <div className="lg:col-span-7 relative rounded-[22px] overflow-hidden border border-black/8 dark:border-white/10 min-h-[148px] sm:min-h-[168px] flex items-end justify-between p-4 sm:p-5 bg-zinc-900 text-white">
            <img
              src={IMAGE_MAP[featuredDish.imageKey]}
              alt={featuredDish.name}
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25" />

            <div className="relative z-10 min-w-0 pr-3">
              <p className="text-[11px] font-medium text-brand-glow">Chef’s Pick</p>
              <h2 className="text-lg sm:text-xl font-bold mt-0.5 leading-snug truncate">
                {featuredDish.name}
              </h2>
              <p className="text-xs text-zinc-200 font-mono-tabular mt-0.5">
                RM {featuredDish.price.toFixed(2)} · {featuredDish.prepMins}m
              </p>
            </div>

            <button
              type="button"
              onClick={() => onUpdateCart(featuredDish.id, 1)}
              aria-label={`Quick add ${featuredDish.name}`}
              className="relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/95 text-slate-900 flex items-center justify-center hover:bg-white active:scale-95 transition-all shrink-0 shadow-md"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        )}

        {vouchers.length > 0 && (
          <button
            type="button"
            onClick={onOpenVouchersPage}
            className="lg:col-span-5 surface-card rounded-[22px] p-4 sm:p-5 flex items-center justify-between gap-3.5 text-left hover:border-brand/40 active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-brand/12 text-brand dark:text-brand-glow flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                  {selectedVoucher
                    ? `Voucher Active: ${selectedVoucher.code}`
                    : `${vouchers.filter((v) => !v.used).length} Campus Vouchers Ready`}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                  {selectedVoucher
                    ? selectedVoucher.title
                    : 'Claim free delivery & student meal deals'}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink dark:text-brand-glow shrink-0">
              <span className="hidden sm:inline">View</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        )}
      </section>

      {/* Official Menu Posters Strip when RBSB or CAFE BIRUNI is selected */}
      {activeCafe?.menuBoards && activeCafe.menuBoards.length > 0 && (
        <section className="surface-card rounded-[22px] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white truncate">
              {activeCafe.name} Official Menu Boards
            </h2>
            <span className="text-[11px] font-mono-tabular text-brand-ink dark:text-brand-glow font-semibold shrink-0">
              {activeCafe.menuBoards.length} board{activeCafe.menuBoards.length > 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto snap-x no-scrollbar sm:grid sm:grid-cols-3">
            {activeCafe.menuBoards.map((board) => (
              <button
                key={board.imageUrl}
                type="button"
                onClick={() => setActivePoster(board)}
                className="w-[210px] sm:w-auto shrink-0 snap-start group relative rounded-xl overflow-hidden border border-black/8 dark:border-white/10 bg-zinc-100 dark:bg-black/40 text-left aspect-[16/10] hover:border-brand transition-colors"
              >
                <img
                  src={board.imageUrl}
                  alt={board.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-2.5">
                  <p className="text-[11px] font-semibold text-white truncate">{board.title}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Clean Single-Row Category Filter Chips */}
      <section className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5 flex-1 min-w-0">
          {availableCategories.map((cat) => {
            const active = effectiveCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 min-h-[38px] active:scale-95 ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                    : 'bg-white dark:bg-[#11171B] text-zinc-600 dark:text-zinc-300 border border-black/8 dark:border-white/10 hover:border-brand/40'
                }`}
              >
                {cat.id === 'All' ? t(lang, 'allCategories') : cat.id}
              </button>
            );
          })}
        </div>
        <span className="hidden sm:inline text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400 shrink-0">
          {filteredItems.length} dish{filteredItems.length === 1 ? '' : 'es'}
        </span>
      </section>

      {/* Menu Dishes (Compact Mobile List -> Multi-Column Desktop Grid) */}
      <section className="space-y-4">
        {filteredItems.length === 0 ? (
          <div className="surface-card rounded-[22px] p-10 text-center space-y-2">
            <p className="text-sm text-zinc-500">
              No dishes match your filter. Try clearing search or selecting another cafe.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onSelectCafeId('all');
                setSelectedCategory('All');
              }}
              className="text-xs font-semibold text-brand-ink dark:text-brand-glow hover:underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-5">
              {visibleDishes.map((item) => {
                const cafeName = cafeById.get(item.cafeId)?.name;
                const qty = cart[item.id] || 0;
                const differentCafeInCart =
                  cartItems.length > 0 && cartItems[0].cafeId !== item.cafeId;

                return (
                  <MenuDishCard
                    key={item.id}
                    item={item}
                    cafeName={cafeName}
                    qty={qty}
                    differentCafeInCart={differentCafeInCart}
                    onUpdateCart={onUpdateCart}
                  />
                );
              })}
            </div>

            {filteredItems.length > visibleDishes.length && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + DISH_PAGE_SIZE)}
                  className="min-h-[44px] px-6 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs sm:text-sm font-semibold hover:opacity-90 active:scale-95 transition-all"
                >
                  Show {Math.min(DISH_PAGE_SIZE, filteredItems.length - visibleDishes.length)} More (
                  {visibleDishes.length} / {filteredItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredItems.length)}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-white dark:bg-[#11171B] border border-black/8 dark:border-white/10 text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-200 hover:border-brand active:scale-95 transition-all"
                >
                  Show All ({filteredItems.length})
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Checkout Sheet Drawer (Liquid Glass Sheet) */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => {
            setOrderSuccess(null);
            onSetCartOpen(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[92dvh] sm:max-h-full h-auto sm:h-full rounded-t-[28px] sm:rounded-none liquid-glass-sheet flex flex-col overflow-hidden"
          >
            <div className="w-10 h-1 rounded-full bg-zinc-400/50 dark:bg-white/25 mx-auto mt-2.5 sm:hidden shrink-0" />
            <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-black/8 dark:border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-brand dark:text-brand-glow" />
                <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
                  {orderSuccess ? 'Order Confirmed' : 'Order confirmation'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOrderSuccess(null);
                  onSetCartOpen(false);
                }}
                aria-label="Close bag"
                className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {orderSuccess ? (
              <div className="p-6 flex-1 overflow-y-auto space-y-6">
                <div className="rounded-[20px] border border-emerald-500/30 bg-emerald-500/10 p-5 flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-bold">
                      Order #{orderSuccess.id} Sent to {orderSuccess.cafeName}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1">
                      Authorized via {orderSuccess.paymentMethod} · RM {orderSuccess.total.toFixed(2)}
                    </p>
                  </div>
                </div>

                <CampusMap
                  originNodeId={orderSuccess.cafeNodeId}
                  destinationNodeId={orderSuccess.dropoffNodeId}
                  title="Assigned Campus Delivery Route"
                  heightClass="h-[240px]"
                />

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveInvoice(buildOrderInvoice(orderSuccess))}
                    className="flex-1 min-h-[46px] py-3 rounded-full border border-brand/35 bg-brand/10 text-brand-ink dark:text-brand-glow text-sm font-semibold hover:bg-brand/15 inline-flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-4 h-4" />
                    <span>View Invoice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderSuccess(null);
                      onSetCartOpen(false);
                    }}
                    className="flex-1 min-h-[46px] py-3 rounded-full bg-brand-solid text-white text-sm font-semibold hover:bg-brand-hover"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : cartItems.length === 0 ? (
              <div className="p-10 flex-1 flex flex-col items-center justify-center text-center">
                <ShoppingBag className="w-10 h-10 text-zinc-400 mb-3" />
                <p className="text-sm font-semibold">Your bag is empty</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Tap + on any campus dish to start an order.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="flex-1 overflow-y-auto p-5 sm:p-6 pb-safe space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>From {cartCafe?.name}</span>
                    <button type="button" onClick={onClearCart} className="text-red-500 min-h-[36px] px-2">
                      Clear
                    </button>
                  </div>
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-zinc-50 dark:bg-[#2C2C2E]/70"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={IMAGE_MAP[item.imageKey]}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{item.name}</p>
                          <p className="text-xs text-zinc-500 font-mono-tabular">
                            RM {(item.price * item.qty).toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateCart(item.id, -1)}
                          className="w-9 h-9 rounded-full bg-white dark:bg-[#3A3A3C] flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-mono-tabular font-semibold">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateCart(item.id, 1)}
                          className="w-9 h-9 rounded-full bg-white dark:bg-[#3A3A3C] flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Fulfillment Picker */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFulfillment('student_courier')}
                    className={`p-3.5 rounded-2xl border text-left transition-colors min-h-[64px] ${
                      fulfillment === 'student_courier'
                        ? 'border-brand bg-brand/12'
                        : 'border-black/8 dark:border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Bike className="w-4 h-4 text-brand dark:text-brand-glow shrink-0" />
                      <span>{t(lang, 'assignStudentCourier')}</span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1">Dorm drop-off (RM 2.75)</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillment('self_pickup')}
                    className={`p-3.5 rounded-2xl border text-left transition-colors min-h-[64px] ${
                      fulfillment === 'self_pickup'
                        ? 'border-brand bg-brand/12'
                        : 'border-black/8 dark:border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Store className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>{t(lang, 'selfPickup')}</span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1">Counter pickup (RM 0.00)</p>
                  </button>
                </div>

                {fulfillment === 'student_courier' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        aria-label="CFS IIUM Mahallah Accommodation"
                        value={dropoffNodeId}
                        onChange={(e) => setDropoffNodeId(e.target.value)}
                        className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm"
                      >
                        {CAMPUS_NODES.filter((n) => n.type === 'dorm').map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.name} ({n.zone})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={roomDetail}
                        onChange={(e) => setRoomDetail(e.target.value)}
                        placeholder="Room / Wing"
                        className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[0, 1, 1.5, 2.5].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setTip(val)}
                          className={`min-h-[42px] py-2 rounded-full text-xs font-mono-tabular font-semibold ${
                            tip === val
                              ? 'bg-brand-solid text-white'
                              : 'bg-zinc-100 dark:bg-[#2C2C2E] text-zinc-500'
                          }`}
                        >
                          Tip RM {val.toFixed(2)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Delivery notes (optional)..."
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm"
                />

                {/* Payment Method Cards (inspired by image_02123bb8) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      Payment Method
                    </span>
                    <button
                      type="button"
                      onClick={() => onTopUpWallet(25)}
                      className="text-brand-ink dark:text-brand-glow font-medium hover:underline"
                    >
                      + Top Up Wallet (RM 25)
                    </button>
                  </div>

                  <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] divide-y divide-black/6 dark:divide-white/8 overflow-hidden">
                    {(
                      [
                        {
                          id: 'Mastercard •••• 5227',
                          sub: 'Credit card · Instant',
                          icon: <CreditCard className="w-4 h-4 text-brand dark:text-brand-glow" />,
                        },
                        {
                          id: 'Visa •••• 4929',
                          sub: 'Debit card · Student linked',
                          icon: <CreditCard className="w-4 h-4 text-sky-500" />,
                        },
                        {
                          id: 'Campus Wallet',
                          sub: `Balance: RM ${studentWalletBalance.toFixed(2)}`,
                          icon: <Wallet className="w-4 h-4 text-emerald-500" />,
                        },
                      ] as const
                    ).map((m) => {
                      const selected = paymentMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPaymentMethod(m.id)}
                          className={`w-full min-h-[54px] flex items-center justify-between px-4 py-3 text-left transition-colors ${
                            selected
                              ? 'bg-brand/10 text-zinc-900 dark:text-white'
                              : 'text-zinc-900 dark:text-zinc-200 hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {m.icon}
                            <div>
                              <p className="text-xs font-semibold">{m.id}</p>
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono-tabular">
                                {m.sub}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                              selected ? 'border-brand bg-brand' : 'border-zinc-400'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {deviceAuth?.enabled && deviceAuth.requireOnCheckout ? (
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5">
                      <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 min-w-0">
                        {/Face ID/i.test(deviceAuth.deviceLabel) ? (
                          <ScanFace className="w-4 h-4 shrink-0" />
                        ) : (
                          <Fingerprint className="w-4 h-4 shrink-0" />
                        )}
                        <span className="truncate">
                          {deviceAuth.biometricEnrolled
                            ? `${deviceAuth.deviceLabel} verifies on pay`
                            : '4-digit Device PIN verifies on pay'}
                        </span>
                      </div>
                      {onOpenDeviceAuth && (
                        <button
                          type="button"
                          onClick={onOpenDeviceAuth}
                          className="text-xs font-semibold text-brand-ink dark:text-brand-glow hover:underline shrink-0"
                        >
                          Manage
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 px-1 pt-1 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-500">4-digit Security PIN</span>
                        {onOpenDeviceAuth && (
                          <button
                            type="button"
                            onClick={onOpenDeviceAuth}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-ink dark:text-brand-glow hover:underline"
                          >
                            <Fingerprint className="w-3.5 h-3.5" />
                            <span>Enable Face ID / Fingerprint</span>
                          </button>
                        )}
                      </div>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={cardPin}
                        onChange={(e) => setCardPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        className="w-20 px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-center text-xs font-mono-tabular"
                      />
                    </div>
                  )}
                </div>

                {/* Voucher & Promo Code Section inside Checkout */}
                <div className="space-y-2.5 pt-2 border-t border-black/8 dark:border-white/10">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Ticket className="w-4 h-4 text-brand dark:text-brand-glow" />
                      {t(lang, 'vouchersTitle')}
                    </span>
                    {selectedVoucher && (
                      <button
                        type="button"
                        onClick={() => onSelectVoucherCode(null)}
                        className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white underline"
                      >
                        Clear ({selectedVoucher.code})
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoCodeInput}
                      onChange={(e) => setPromoCodeInput(e.target.value)}
                      placeholder="Enter promo code (e.g. CFSFREE)"
                      aria-label="Promo code"
                      className="flex-1 min-h-[42px] px-3.5 py-2 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-xs font-mono-tabular uppercase placeholder:normal-case focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromoCode}
                      className="min-h-[42px] px-4 py-2 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold shrink-0"
                    >
                      {t(lang, 'applyVoucher')}
                    </button>
                  </div>

                  {promoMessage && (
                    <p className="text-[11px] text-amber-500 font-medium">{promoMessage}</p>
                  )}

                  {selectedVoucher && voucherValidation.reason && (
                    <p className="text-[11px] text-amber-500 font-medium">
                      {selectedVoucher.code}: {voucherValidation.reason}
                    </p>
                  )}

                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {vouchers
                      .filter((v) => !v.used && (!v.cafeId || v.cafeId === cartCafe?.id))
                      .map((v) => {
                        const active = selectedVoucher?.code === v.code;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              if (!v.claimed) {
                                handleClaimAndSelectVoucher(v);
                              } else {
                                onSelectVoucherCode(active ? null : v.code);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                              active
                                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                                : 'border-black/10 dark:border-white/10 bg-zinc-100 dark:bg-[#2C2C2E] text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            <span className="font-mono-tabular font-semibold">{v.code}</span> · {v.title}
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs pt-3 border-t border-black/8 dark:border-white/10">
                  <div className="flex justify-between text-zinc-500">
                    <span>Subtotal</span>
                    <span className="font-mono-tabular">RM {subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-500">
                    <span>Courier &amp; Tip</span>
                    <span className="font-mono-tabular">
                      RM {(deliveryFee + activeTip).toFixed(2)}
                    </span>
                  </div>
                  {discountAmount > 0 && selectedVoucher && (
                    <div className="flex justify-between text-emerald-500 font-medium">
                      <span>Voucher ({selectedVoucher.code})</span>
                      <span className="font-mono-tabular">-RM {discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold pt-1">
                    <span>Total price</span>
                    <span className="font-mono-tabular">RM {grandTotal.toFixed(2)}</span>
                  </div>
                </div>

                {checkoutError && (
                  <p className="text-xs text-red-500 font-medium">{checkoutError}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] py-3.5 rounded-full bg-brand-solid text-white text-sm font-semibold hover:bg-brand-hover inline-flex items-center justify-center gap-2"
                >
                  <span>
                    {submitting
                      ? 'Authorizing...'
                      : `${t(lang, 'placeOrder')} · RM ${grandTotal.toFixed(2)}`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Official Menu Poster Lightbox Modal */}
      {activePoster && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85"
          onClick={() => setActivePoster(null)}
        >
          <div
            className="w-full max-w-4xl rounded-[24px] bg-[#1C1C1E] border border-white/15 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <h3 className="text-sm font-semibold text-white truncate pr-4">
                {activePoster.title}
              </h3>
              <button
                type="button"
                onClick={() => setActivePoster(null)}
                aria-label="Close menu poster"
                className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 sm:p-4 max-h-[80dvh] overflow-y-auto flex items-center justify-center bg-black/40">
              <img
                src={activePoster.imageUrl}
                alt={activePoster.title}
                className="w-full h-auto max-h-[74dvh] object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}

      <InvoiceReceiptModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
};
