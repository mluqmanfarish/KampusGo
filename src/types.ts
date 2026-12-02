export type AppMode = 'user' | 'cafe';
export type UserTab = 'eat' | 'deliver' | 'vouchers' | 'parcels' | 'track' | 'profile' | 'settings';
export type CafeTab = 'orders' | 'menu' | 'wallet' | 'analytics' | 'profile' | 'settings';
export type Language = 'en' | 'ms' | 'zh' | 'es';

export type OrderStatus =
  | 'new'
  | 'preparing'
  | 'ready'
  | 'en_route'
  | 'delivered'
  | 'rejected';

export type ParcelStatus =
  | 'pending_pickup'
  | 'claimed'
  | 'collected_hub'
  | 'en_route'
  | 'delivered';

export type FulfillmentType = 'student_courier' | 'self_pickup';

export type ImageKey =
  | 'ramen'
  | 'burger'
  | 'matcha'
  | 'pasta'
  | 'poke'
  | 'parcel';

export interface CampusNode {
  id: string;
  name: string;
  shortName: string;
  type: 'cafe' | 'dorm' | 'parcel_hub' | 'academic';
  x: number; // 0..1000 SVG coordinate
  y: number; // 0..600 SVG coordinate
  zone: string;
  walkMinutesFromQuad: number;
}

export interface DetectedUserLocation {
  lat: number;
  lng: number;
  accuracyMeters: number;
  nearestPlaceName: string | null;
  nearestAddress: string | null;
}

export interface MenuBoardImage {
  title: string;
  imageUrl: string;
}

export interface Cafe {
  id: string;
  name: string;
  cuisine: string;
  nodeId: string;
  rating: number;
  reviewCount: number;
  prepTimeMins: number;
  isOpen: boolean;
  heroImage: ImageKey;
  description: string;
  walletBalance: number;
  pendingBalance: number;
  menuBoards?: MenuBoardImage[];
}

export type MenuCategory =
  | 'Nasi Goreng'
  | 'Nasi & Lauk'
  | 'Mee & Noodles'
  | 'Western & Grill'
  | 'Burgers'
  | 'Chicken & Snacks'
  | 'Sayur & Telur'
  | 'Bowls'
  | 'Coffee & Tea'
  | 'Pasta'
  | 'Bakery';

export interface MenuItem {
  id: string;
  cafeId: string;
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  prepMins: number;
  stock: number;
  available: boolean;
  calories: number;
  imageKey: ImageKey;
  soldToday: number;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  imageKey: ImageKey;
}

export interface CourierRating {
  stars: number;
  tags: string[];
  comment: string;
  createdAt: string;
}

export interface FoodOrder {
  id: string;
  cafeId: string;
  cafeName: string;
  cafeNodeId: string;
  customerName: string;
  dropoffNodeId: string;
  dropoffLabel: string;
  fulfillment: FulfillmentType;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  tip: number;
  total: number;
  paymentMethod: 'Campus Wallet' | 'Visa •••• 4929' | 'Mastercard •••• 5227';
  status: OrderStatus;
  courierId: string | null;
  courierName: string | null;
  courierRatingScore: number | null;
  progressPct: number; // 0..100 along campus route
  createdAt: string;
  updatedAt: string;
  rating?: CourierRating;
  notes?: string;
  voucherCode?: string | null;
  discountAmount?: number;
}

export interface Voucher {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'flat' | 'percent' | 'free_delivery';
  value: number;
  minSpend: number;
  cafeId?: string;
  claimed: boolean;
  used: boolean;
  expiresLabel: string;
}

export interface ParcelJob {
  id: string;
  trackingCode: string;
  lockerBay: string;
  carrier: 'Amazon Hub' | 'DHL Express' | 'FedEx Campus' | 'University Post';
  size: 'Small Box' | 'Medium Crate' | 'Textbook Bundle';
  weightKg: number;
  pickupNodeId: string;
  dropoffNodeId: string;
  dropoffLabel: string;
  requesterName: string;
  bounty: number;
  safeVerified: boolean;
  status: ParcelStatus;
  courierId: string | null;
  courierName: string | null;
  progressPct: number;
  createdAt: string;
  updatedAt: string;
  rating?: CourierRating;
}

export interface CourierProfile {
  id: string;
  name: string;
  studentId: string;
  major: string;
  rating: number;
  totalDeliveries: number;
  onTimeRate: number;
  walletBalance: number;
  recentReviews: {
    id: string;
    author: string;
    stars: number;
    comment: string;
    tags: string[];
    date: string;
  }[];
}

export interface WalletTransaction {
  id: string;
  ownerType: 'cafe' | 'student';
  cafeId?: string;
  title: string;
  category: 'order_income' | 'courier_payout' | 'parcel_bounty' | 'withdrawal' | 'payment';
  amount: number;
  status: 'settled' | 'pending';
  timestamp: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  kind: 'order' | 'courier' | 'parcel' | 'wallet';
  timestamp: string;
  read: boolean;
}

export interface HourlyTrafficPoint {
  hour: string;
  orders: number;
  revenue: number;
}

export interface StoreState {
  cafes: Cafe[];
  menuItems: MenuItem[];
  vouchers: Voucher[];
  orders: FoodOrder[];
  parcels: ParcelJob[];
  courierProfile: CourierProfile;
  studentWalletBalance: number;
  transactions: WalletTransaction[];
  notifications: AppNotification[];
  hourlyTraffic: HourlyTrafficPoint[];
}
