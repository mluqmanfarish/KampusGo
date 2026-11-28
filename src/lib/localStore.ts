import { createSeedState } from '../data/seedStore';
import type {
  FoodOrder,
  MenuItem,
  OrderItem,
  OrderStatus,
  ParcelJob,
  ParcelStatus,
  StoreState,
} from '../types';

const STORAGE_KEY = 'quaddrop_store_v3';

export function loadInitialStore(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && Array.isArray(parsed.cafes) && Array.isArray(parsed.menuItems)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  const seed = createSeedState();
  saveStoreToLocal(seed);
  return seed;
}

export function saveStoreToLocal(store: StoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function localClaimVoucher(store: StoreState, voucherId: string): StoreState {
  return {
    ...store,
    vouchers: (store.vouchers || []).map((v) =>
      v.id === voucherId ? { ...v, claimed: true } : v
    ),
  };
}

export function localPlaceOrder(
  store: StoreState,
  payload: {
    cafeId: string;
    customerName?: string;
    dropoffNodeId?: string;
    dropoffLabel?: string;
    fulfillment?: FoodOrder['fulfillment'];
    items: OrderItem[];
    tip?: number;
    paymentMethod?: FoodOrder['paymentMethod'];
    notes?: string;
    voucherCode?: string | null;
  }
): { nextStore: StoreState; created: FoodOrder } {
  const cafe = store.cafes.find((c) => c.id === payload.cafeId) || store.cafes[0];
  const subtotal = Number(
    payload.items.reduce((acc, i) => acc + Number(i.price) * Number(i.quantity), 0).toFixed(2)
  );
  const deliveryFee = payload.fulfillment === 'self_pickup' ? 0 : 2.75;
  const tip = payload.fulfillment === 'self_pickup' ? 0 : Number(payload.tip || 0);

  let discountAmount = 0;
  let appliedCode: string | null = null;
  const vouchers = [...(store.vouchers || [])];
  if (payload.voucherCode) {
    const vIdx = vouchers.findIndex(
      (v) => v.code.toUpperCase() === payload.voucherCode?.toUpperCase() && !v.used
    );
    if (vIdx >= 0) {
      const v = vouchers[vIdx];
      const cafeMatch = !v.cafeId || v.cafeId === cafe.id;
      if (cafeMatch && subtotal >= v.minSpend) {
        if (v.discountType === 'free_delivery' && deliveryFee > 0) {
          discountAmount = deliveryFee;
        } else if (v.discountType === 'flat') {
          discountAmount = Math.min(subtotal, v.value);
        } else if (v.discountType === 'percent') {
          discountAmount = Number(((subtotal * v.value) / 100).toFixed(2));
        }
        if (discountAmount > 0) {
          appliedCode = v.code;
          vouchers[vIdx] = { ...v, claimed: true, used: true };
        }
      }
    }
  }

  const total = Number(Math.max(0, subtotal + deliveryFee + tip - discountAmount).toFixed(2));
  const now = new Date().toISOString();
  const created: FoodOrder = {
    id: `QD-${Math.floor(8420 + Math.random() * 1500)}`,
    cafeId: cafe.id,
    cafeName: cafe.name,
    cafeNodeId: cafe.nodeId,
    customerName: payload.customerName || 'Sufi',
    dropoffNodeId: payload.dropoffNodeId || 'mahallah-zahrawi',
    dropoffLabel: payload.dropoffLabel || 'Mahallah Zahrawi',
    fulfillment: payload.fulfillment || 'student_courier',
    items: payload.items,
    subtotal,
    deliveryFee,
    tip,
    total,
    paymentMethod: payload.paymentMethod || 'Campus Wallet',
    status: 'new',
    courierId: null,
    courierName: null,
    courierRatingScore: null,
    progressPct: 0,
    createdAt: now,
    updatedAt: now,
    notes: payload.notes || '',
    voucherCode: appliedCode,
    discountAmount,
  };

  const nextStore: StoreState = {
    ...store,
    vouchers,
    studentWalletBalance:
      created.paymentMethod === 'Campus Wallet'
        ? Number(Math.max(0, store.studentWalletBalance - total).toFixed(2))
        : store.studentWalletBalance,
    cafes: store.cafes.map((c) =>
      c.id === cafe.id
        ? { ...c, pendingBalance: Number((c.pendingBalance + subtotal).toFixed(2)) }
        : c
    ),
    orders: [created, ...store.orders],
    notifications: [
      {
        id: `notif-${Date.now()}`,
        title: `Order Placed · #${created.id}`,
        message: `${cafe.name} received your RM ${total.toFixed(2)} order.`,
        kind: 'order' as const,
        timestamp: now,
        read: false,
      },
      ...store.notifications,
    ].slice(0, 30),
  };

  return { nextStore, created };
}

export function localClaimOrder(store: StoreState, orderId: string): StoreState {
  const now = new Date().toISOString();
  return {
    ...store,
    orders: store.orders.map((o) =>
      o.id === orderId && !o.courierId
        ? {
            ...o,
            courierId: store.courierProfile.id,
            courierName: store.courierProfile.name,
            courierRatingScore: store.courierProfile.rating,
            status: o.status === 'ready' ? 'en_route' : o.status,
            progressPct: o.status === 'ready' ? 18 : o.progressPct,
            updatedAt: now,
          }
        : o
    ),
  };
}

export function localAdvanceOrder(
  store: StoreState,
  orderId: string,
  status: OrderStatus
): StoreState {
  const now = new Date().toISOString();
  return {
    ...store,
    orders: store.orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            status,
            progressPct: status === 'delivered' ? 100 : status === 'en_route' ? Math.max(o.progressPct, 20) : o.progressPct,
            updatedAt: now,
          }
        : o
    ),
  };
}

export function localRateOrder(
  store: StoreState,
  orderId: string,
  payload: { stars: number; tags: string[]; comment: string }
): StoreState {
  const now = new Date().toISOString();
  const target = store.orders.find((o) => o.id === orderId);
  return {
    ...store,
    orders: store.orders.map((o) =>
      o.id === orderId ? { ...o, rating: { ...payload, createdAt: now } } : o
    ),
    courierProfile: target
      ? {
          ...store.courierProfile,
          recentReviews: [
            {
              id: `rev-${Date.now()}`,
              author: target.customerName,
              stars: payload.stars,
              comment: payload.comment || 'Smooth campus handoff.',
              tags: payload.tags || [],
              date: 'Just now',
            },
            ...store.courierProfile.recentReviews,
          ],
        }
      : store.courierProfile,
  };
}

export function localRequestParcel(store: StoreState, payload: Partial<ParcelJob>): StoreState {
  const now = new Date().toISOString();
  const bounty = Number(payload.bounty || 3.5);
  const parcel: ParcelJob = {
    id: `PRC-${Math.floor(9030 + Math.random() * 900)}`,
    trackingCode: payload.trackingCode || `HUB-${Math.floor(100000 + Math.random() * 899999)}`,
    lockerBay: payload.lockerBay || 'Hub Locker Bay B-12',
    carrier: payload.carrier || 'Amazon Hub',
    size: payload.size || 'Small Box',
    weightKg: Number(payload.weightKg || 1.5),
    pickupNodeId: 'parcel-hub',
    dropoffNodeId: payload.dropoffNodeId || 'mahallah-zahrawi',
    dropoffLabel: payload.dropoffLabel || 'Mahallah Zahrawi',
    requesterName: payload.requesterName || 'Sufi',
    bounty,
    safeVerified: true,
    status: 'pending_pickup',
    courierId: null,
    courierName: null,
    progressPct: 0,
    createdAt: now,
    updatedAt: now,
  };
  return {
    ...store,
    parcels: [parcel, ...store.parcels],
    studentWalletBalance: Number(Math.max(0, store.studentWalletBalance - bounty).toFixed(2)),
  };
}

export function localClaimParcel(store: StoreState, parcelId: string): StoreState {
  const now = new Date().toISOString();
  return {
    ...store,
    parcels: store.parcels.map((p) =>
      p.id === parcelId && !p.courierId
        ? {
            ...p,
            courierId: store.courierProfile.id,
            courierName: store.courierProfile.name,
            status: 'claimed',
            progressPct: 10,
            updatedAt: now,
          }
        : p
    ),
  };
}

export function localUpdateParcelStatus(
  store: StoreState,
  parcelId: string,
  status: ParcelStatus
): StoreState {
  const now = new Date().toISOString();
  return {
    ...store,
    parcels: store.parcels.map((p) =>
      p.id === parcelId
        ? {
            ...p,
            status,
            progressPct: status === 'delivered' ? 100 : status === 'en_route' ? 58 : p.progressPct,
            updatedAt: now,
          }
        : p
    ),
  };
}

export function localRateParcel(
  store: StoreState,
  parcelId: string,
  payload: { stars: number; tags: string[]; comment: string }
): StoreState {
  const now = new Date().toISOString();
  return {
    ...store,
    parcels: store.parcels.map((p) =>
      p.id === parcelId ? { ...p, rating: { ...payload, createdAt: now } } : p
    ),
  };
}

export function localAddMenuItem(store: StoreState, item: Partial<MenuItem>): StoreState {
  const nextItem: MenuItem = {
    id: `item-${Date.now()}`,
    cafeId: item.cafeId || store.cafes[0].id,
    name: item.name || 'New Campus Dish',
    description: item.description || 'Freshly prepared to order.',
    price: Number(item.price || 6.5),
    category: item.category || 'Bowls',
    imageKey: item.imageKey || 'ramen',
    prepMins: Number(item.prepMins || 10),
    calories: Number(item.calories || 480),
    stock: Number(item.stock ?? 20),
    available: item.available ?? true,
    soldToday: 0,
  };
  return { ...store, menuItems: [nextItem, ...store.menuItems] };
}

export function localPatchMenuItem(
  store: StoreState,
  id: string,
  patch: Partial<MenuItem>
): StoreState {
  return {
    ...store,
    menuItems: store.menuItems.map((m) => (m.id === id ? { ...m, ...patch } : m)),
  };
}

export function localWithdrawCafeWallet(
  store: StoreState,
  cafeId: string,
  amount: number
): StoreState {
  const cafe = store.cafes.find((c) => c.id === cafeId);
  const now = new Date();
  const mmddyy = `${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}${String(now.getFullYear()).slice(-2)}`;
  const tx = {
    id: `WDH${mmddyy}-${Date.now().toString().slice(-3)}`,
    ownerType: 'cafe' as const,
    cafeId,
    title: `KAMPUSGO WITHDRAWAL · ${cafe?.name || 'Merchant'}`,
    category: 'withdrawal' as const,
    amount: -amount,
    status: 'settled' as const,
    timestamp: now.toISOString(),
  };
  return {
    ...store,
    cafes: store.cafes.map((c) =>
      c.id === cafeId
        ? { ...c, walletBalance: Number(Math.max(0, c.walletBalance - amount).toFixed(2)) }
        : c
    ),
    transactions: [tx, ...store.transactions],
  };
}

export function localTopUpWallet(store: StoreState, amount: number): StoreState {
  return {
    ...store,
    studentWalletBalance: Number((store.studentWalletBalance + amount).toFixed(2)),
  };
}

export function localMarkAllRead(store: StoreState): StoreState {
  return {
    ...store,
    notifications: store.notifications.map((n) => ({ ...n, read: true })),
  };
}
