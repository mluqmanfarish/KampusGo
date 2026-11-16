import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  AppNotification,
  FoodOrder,
  MenuItem,
  OrderStatus,
  ParcelJob,
  ParcelStatus,
  StoreState,
  WalletTransaction,
} from './src/types';
import { INITIAL_MENU_ITEMS } from './src/data/menus';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'campus_store.json');

function nowIso(): string {
  return new Date().toISOString();
}

function minsAgo(mins: number): string {
  return new Date(Date.now() - mins * 60_000).toISOString();
}

function createSeedState(): StoreState {
  return {
    cafes: [
      {
        id: 'cafe-rbsb',
        name: 'RBSB',
        cuisine: 'Masakan Panas · Nasi Goreng · Western · Burger',
        nodeId: 'cafe-rbsb',
        rating: 4.8,
        reviewCount: 214,
        prepTimeMins: 11,
        isOpen: true,
        heroImage: 'ramen',
        description: 'RBSB Cafe Menu Masakan Panas: 29 Nasi Goreng varieties, Mee/Bihun/Kuey Teow, Western & Burgers.',
        walletBalance: 1482.5,
        pendingBalance: 146.2,
        menuBoards: [
          {
            title: 'RBSB Cafe — Menu Masakan Panas',
            imageUrl: '/assets/aistudio/image_409ecf0e.png',
          },
        ],
      },
      {
        id: 'cafe-biruni',
        name: 'CAFE BIRUNI',
        cuisine: 'Albiruni Tenders · Ayam Gunting · Megaplan Masakan Panas',
        nodeId: 'cafe-biruni',
        rating: 4.9,
        reviewCount: 302,
        prepTimeMins: 10,
        isOpen: true,
        heroImage: 'burger',
        description: 'Chicken Tender Albiruni, Corndog, Chicken Chop & Grill, Ayam Gunting Biruni & Megaplan Masakan Panas.',
        walletBalance: 1690.4,
        pendingBalance: 112.0,
        menuBoards: [
          {
            title: 'Chicken Tender Albiruni · Corndog · Chicken Grill',
            imageUrl: '/assets/aistudio/image_78447f07.png',
          },
          {
            title: 'Ayam Gunting Biruni · Ayam Lidi · Sosej Jumbo',
            imageUrl: '/assets/aistudio/image_1701327d.png',
          },
          {
            title: 'Megaplan Cafe — Menu Masakan Panas',
            imageUrl: '/assets/aistudio/image_8a3604ce.png',
          },
        ],
      },
      {
        id: 'cafe-umamah',
        name: 'CAFE UMAMAH',
        cuisine: 'Specialty Coffee · Bakery',
        nodeId: 'cafe-umamah',
        rating: 4.9,
        reviewCount: 389,
        prepTimeMins: 6,
        isOpen: true,
        heroImage: 'matcha',
        description: 'Ceremonial Uji matcha, cold brew espresso, and freshly baked croissants.',
        walletBalance: 1124.8,
        pendingBalance: 64.5,
      },
      {
        id: 'cafe-mega',
        name: 'CAFE MEGA TRADING',
        cuisine: 'Poke · Artisanal Pasta',
        nodeId: 'cafe-mega',
        rating: 4.7,
        reviewCount: 168,
        prepTimeMins: 14,
        isOpen: true,
        heroImage: 'pasta',
        description: 'Atlantic salmon poke bowls, wild mushroom pasta, and truffle tagliatelle.',
        walletBalance: 938.0,
        pendingBalance: 88.0,
      },
      {
        id: 'cafe-azdah',
        name: 'CAFE AZDAH',
        cuisine: 'Poke Bowls · Iced Tea',
        nodeId: 'cafe-azdah',
        rating: 4.8,
        reviewCount: 194,
        prepTimeMins: 9,
        isOpen: true,
        heroImage: 'poke',
        description: 'Fresh salmon avocado bowls, chilled matcha, and quick Mahallah snacks.',
        walletBalance: 845.2,
        pendingBalance: 54.0,
      },
    ],
    menuItems: INITIAL_MENU_ITEMS.map((item) => ({ ...item })),
    vouchers: [
      {
        id: 'vch-cfsfree',
        code: 'CFSFREE',
        title: 'Free Dorm Delivery',
        description: 'Waives RM 2.75 student courier fee on any campus food order.',
        discountType: 'free_delivery',
        value: 2.75,
        minSpend: 10.0,
        claimed: true,
        used: false,
        expiresLabel: 'Valid today · All Cafes',
      },
      {
        id: 'vch-rbsb2',
        code: 'RBSBPANAS',
        title: 'RM 2.00 Off Masakan Panas',
        description: 'Valid on Nasi Goreng, Mee & Western orders at RBSB.',
        discountType: 'flat',
        value: 2.0,
        minSpend: 12.0,
        cafeId: 'cafe-rbsb',
        claimed: false,
        used: false,
        expiresLabel: 'RBSB · Min RM 12',
      },
      {
        id: 'vch-biruni15',
        code: 'BIRUNIFRIED',
        title: '15% Off Ayam Gunting & Tenders',
        description: 'Save 15% on Albiruni Chicken Tenders, Ayam Gunting & Megaplan.',
        discountType: 'percent',
        value: 15,
        minSpend: 10.0,
        cafeId: 'cafe-biruni',
        claimed: false,
        used: false,
        expiresLabel: 'CAFE BIRUNI · Min RM 10',
      },
      {
        id: 'vch-mahallah3',
        code: 'MAHALLAH3',
        title: 'RM 3.00 Late-Night Drop',
        description: 'Extra RM 3.00 off supper orders delivered to any Mahallah.',
        discountType: 'flat',
        value: 3.0,
        minSpend: 15.0,
        claimed: true,
        used: false,
        expiresLabel: 'All Cafes · Min RM 15',
      },
      {
        id: 'vch-umamah15',
        code: 'UMAMAH15',
        title: '15% Off Matcha & Croissants',
        description: 'Morning study fuel discount on Ceremonial Matcha & Bakery at CAFE UMAMAH.',
        discountType: 'percent',
        value: 15,
        minSpend: 8.0,
        cafeId: 'cafe-umamah',
        claimed: false,
        used: false,
        expiresLabel: 'CAFE UMAMAH · Min RM 8',
      },
      {
        id: 'vch-megapasta',
        code: 'MEGAPASTA',
        title: 'RM 2.50 Off Artisanal Pasta',
        description: 'Save RM 2.50 on Black Truffle Tagliatelle & Wild Mushroom Pasta.',
        discountType: 'flat',
        value: 2.5,
        minSpend: 10.0,
        cafeId: 'cafe-mega',
        claimed: false,
        used: false,
        expiresLabel: 'MEGA TRADING · Min RM 10',
      },
      {
        id: 'vch-azdah2',
        code: 'AZDAH2',
        title: 'RM 2.00 Off Poke Bowls',
        description: 'Enjoy RM 2.00 off Salmon Avocado Poke or Matcha Sets at CAFE AZDAH.',
        discountType: 'flat',
        value: 2.0,
        minSpend: 10.0,
        cafeId: 'cafe-azdah',
        claimed: false,
        used: false,
        expiresLabel: 'CAFE AZDAH · Min RM 10',
      },
    ],
    orders: [
      {
        id: 'QD-8412',
        cafeId: 'cafe-rbsb',
        cafeName: 'RBSB',
        cafeNodeId: 'cafe-rbsb',
        customerName: 'Sufi',
        dropoffNodeId: 'mahallah-fatimah',
        dropoffLabel: 'Mahallah Fatimah · Block B 204',
        fulfillment: 'student_courier',
        items: [
          {
            menuItemId: 'rbsb-ng-rbsb',
            name: 'N.G. RBSB',
            price: 8.0,
            quantity: 1,
            imageKey: 'ramen',
          },
          {
            menuItemId: 'rbsb-char-kuey-teow',
            name: 'Char Kuey Teow',
            price: 6.0,
            quantity: 1,
            imageKey: 'ramen',
          },
        ],
        subtotal: 14.0,
        deliveryFee: 2.5,
        tip: 1.5,
        total: 18.0,
        paymentMethod: 'Campus Wallet',
        status: 'en_route',
        courierId: 'cour-jordan',
        courierName: 'Luqman',
        courierRatingScore: 4.92,
        progressPct: 58,
        createdAt: minsAgo(14),
        updatedAt: minsAgo(2),
        notes: 'Leave at Mahallah Fatimah lobby desk if I am in tutorial.',
      },
      {
        id: 'QD-8415',
        cafeId: 'cafe-rbsb',
        cafeName: 'RBSB',
        cafeNodeId: 'cafe-rbsb',
        customerName: 'Haiyul',
        dropoffNodeId: 'mahallah-zahrawi',
        dropoffLabel: 'Mahallah Zahrawi · Block A 112',
        fulfillment: 'student_courier',
        items: [
          {
            menuItemId: 'rbsb-west-chicken-chop',
            name: 'Chicken Chop',
            price: 8.0,
            quantity: 2,
            imageKey: 'burger',
          },
        ],
        subtotal: 16.0,
        deliveryFee: 2.5,
        tip: 1.5,
        total: 20.0,
        paymentMethod: 'Mastercard •••• 5227',
        status: 'ready',
        courierId: null,
        courierName: null,
        courierRatingScore: null,
        progressPct: 0,
        createdAt: minsAgo(9),
        updatedAt: minsAgo(1),
      },
      {
        id: 'QD-8418',
        cafeId: 'cafe-biruni',
        cafeName: 'CAFE BIRUNI',
        cafeNodeId: 'cafe-biruni',
        customerName: 'Izz',
        dropoffNodeId: 'mahallah-umamah',
        dropoffLabel: 'Mahallah Umamah · Wing 3B',
        fulfillment: 'student_courier',
        items: [
          {
            menuItemId: 'biruni-tender-cheese',
            name: 'Set Fries Chicken Tender Cheese',
            price: 7.0,
            quantity: 1,
            imageKey: 'burger',
          },
          {
            menuItemId: 'biruni-ayam-gunting-cheezy',
            name: 'Ayam Gunting Cheezy (NEW!)',
            price: 10.0,
            quantity: 1,
            imageKey: 'burger',
          },
        ],
        subtotal: 17.0,
        deliveryFee: 2.75,
        tip: 1.25,
        total: 21.0,
        paymentMethod: 'Visa •••• 4929',
        status: 'ready',
        courierId: null,
        courierName: null,
        courierRatingScore: null,
        progressPct: 0,
        createdAt: minsAgo(6),
        updatedAt: minsAgo(1),
      },
      {
        id: 'QD-8419',
        cafeId: 'cafe-rbsb',
        cafeName: 'RBSB',
        cafeNodeId: 'cafe-rbsb',
        customerName: 'Luqman',
        dropoffNodeId: 'mahallah-biruni',
        dropoffLabel: 'Mahallah Biruni · Ground Lobby',
        fulfillment: 'student_courier',
        items: [
          {
            menuItemId: 'rbsb-ng-pattaya',
            name: 'N.G. Pattaya',
            price: 7.0,
            quantity: 1,
            imageKey: 'ramen',
          },
          {
            menuItemId: 'rbsb-burger-special-cheese',
            name: 'Burger Special + Cheese',
            price: 6.0,
            quantity: 1,
            imageKey: 'burger',
          },
        ],
        subtotal: 13.0,
        deliveryFee: 2.5,
        tip: 1.0,
        total: 16.5,
        paymentMethod: 'Campus Wallet',
        status: 'new',
        courierId: null,
        courierName: null,
        courierRatingScore: null,
        progressPct: 0,
        createdAt: minsAgo(2),
        updatedAt: minsAgo(2),
      },
      {
        id: 'QD-8401',
        cafeId: 'cafe-azdah',
        cafeName: 'CAFE AZDAH',
        cafeNodeId: 'cafe-azdah',
        customerName: 'Sufi',
        dropoffNodeId: 'mahallah-aishah',
        dropoffLabel: 'Mahallah Aishah · Block C 108',
        fulfillment: 'student_courier',
        items: [
          {
            menuItemId: 'item-salmon-poke',
            name: 'Atlantic Salmon Avocado Poke',
            price: 14.2,
            quantity: 1,
            imageKey: 'poke',
          },
        ],
        subtotal: 14.2,
        deliveryFee: 2.5,
        tip: 2.0,
        total: 18.7,
        paymentMethod: 'Campus Wallet',
        status: 'delivered',
        courierId: 'cour-jordan',
        courierName: 'Haiyul',
        courierRatingScore: 4.92,
        progressPct: 100,
        createdAt: minsAgo(65),
        updatedAt: minsAgo(42),
      },
    ],
    parcels: [
      {
        id: 'PRC-9021',
        trackingCode: 'AMZ-85894N9',
        lockerBay: 'Darul Al-Hikmah Locker C-14',
        carrier: 'Amazon Hub',
        size: 'Medium Crate',
        weightKg: 2.4,
        pickupNodeId: 'parcel-hub',
        dropoffNodeId: 'mahallah-zahrawi',
        dropoffLabel: 'Mahallah Zahrawi · Lobby',
        requesterName: 'Sufi',
        bounty: 4.0,
        safeVerified: true,
        status: 'pending_pickup',
        courierId: null,
        courierName: null,
        progressPct: 0,
        createdAt: minsAgo(18),
        updatedAt: minsAgo(18),
      },
      {
        id: 'PRC-9024',
        trackingCode: 'FDX-314315',
        lockerBay: 'Student Centre Rack B-04',
        carrier: 'FedEx Campus',
        size: 'Textbook Bundle',
        weightKg: 3.8,
        pickupNodeId: 'parcel-hub',
        dropoffNodeId: 'mahallah-azdah',
        dropoffLabel: 'Mahallah Azdah · Front Desk',
        requesterName: 'Haiyul',
        bounty: 4.75,
        safeVerified: true,
        status: 'pending_pickup',
        courierId: null,
        courierName: null,
        progressPct: 0,
        createdAt: minsAgo(11),
        updatedAt: minsAgo(11),
      },
      {
        id: 'PRC-9017',
        trackingCode: 'DHL-77102K',
        lockerBay: 'Darul Al-Hikmah Locker A-09',
        carrier: 'DHL Express',
        size: 'Small Box',
        weightKg: 1.1,
        pickupNodeId: 'parcel-hub',
        dropoffNodeId: 'mahallah-biruni',
        dropoffLabel: 'Mahallah Biruni · Mailroom',
        requesterName: 'Izz',
        bounty: 3.5,
        safeVerified: true,
        status: 'en_route',
        courierId: 'cour-jordan',
        courierName: 'Luqman',
        progressPct: 64,
        createdAt: minsAgo(25),
        updatedAt: minsAgo(3),
      },
    ],
    courierProfile: {
      id: 'cour-jordan',
      name: 'Luqman',
      studentId: '2026-CFS-4418',
      major: 'CFS IIUM · Engineering Track',
      rating: 4.92,
      totalDeliveries: 64,
      onTimeRate: 98.4,
      walletBalance: 84.5,
      recentReviews: [
        {
          id: 'rev-1',
          author: 'Sufi',
          stars: 5,
          comment: 'Ramen arrived piping hot at Mahallah Fatimah before my 2pm class.',
          tags: ['On Time', 'Careful Handling'],
          date: 'Today · 1:15 PM',
        },
        {
          id: 'rev-2',
          author: 'Izz',
          stars: 5,
          comment: 'Picked up my heavy textbook box from Darul Al-Hikmah Hub in 8 mins!',
          tags: ['Fast Route', 'Friendly'],
          date: 'Yesterday',
        },
      ],
    },
    studentWalletBalance: 64.25,
    transactions: [
      {
        id: 'TX-301',
        ownerType: 'cafe',
        cafeId: 'cafe-rbsb',
        title: 'Order #QD-8412 · Sufi',
        category: 'order_income',
        amount: 26.3,
        status: 'pending',
        timestamp: minsAgo(14),
      },
      {
        id: 'TX-302',
        ownerType: 'cafe',
        cafeId: 'cafe-rbsb',
        title: 'Order #QD-8394 · Haiyul',
        category: 'order_income',
        amount: 34.8,
        status: 'settled',
        timestamp: minsAgo(95),
      },
      {
        id: 'TX-303',
        ownerType: 'cafe',
        cafeId: 'cafe-rbsb',
        title: 'Order #QD-8388 · Izz',
        category: 'order_income',
        amount: 19.4,
        status: 'settled',
        timestamp: minsAgo(170),
      },
      {
        id: 'TX-304',
        ownerType: 'student',
        title: 'Courier Payout · #QD-8401',
        category: 'courier_payout',
        amount: 4.5,
        status: 'settled',
        timestamp: minsAgo(42),
      },
      {
        id: 'TX-305',
        ownerType: 'student',
        title: 'Parcel Hub Bounty · #PRC-9012',
        category: 'parcel_bounty',
        amount: 4.25,
        status: 'settled',
        timestamp: minsAgo(130),
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        title: 'Courier En Route · #QD-8412',
        message: 'Luqman picked up your RBSB order and is 3 mins from Mahallah Fatimah.',
        kind: 'courier',
        timestamp: minsAgo(2),
        read: false,
      },
      {
        id: 'notif-2',
        title: 'New Parcel Hub Bounty (RM 4.75)',
        message: 'FedEx Textbook Bundle ready at Darul Al-Hikmah Rack B-04 for Mahallah Azdah.',
        kind: 'parcel',
        timestamp: minsAgo(11),
        read: false,
      },
      {
        id: 'notif-3',
        title: 'Cafe Order Received · #QD-8419',
        message: 'Luqman ordered N.G. Pattaya & Burger Special + Cheese from RBSB to Mahallah Biruni.',
        kind: 'order',
        timestamp: minsAgo(2),
        read: false,
      },
    ],
    hourlyTraffic: [
      { hour: '08:00', orders: 14, revenue: 132 },
      { hour: '10:00', orders: 26, revenue: 248 },
      { hour: '12:00', orders: 58, revenue: 742 },
      { hour: '14:00', orders: 39, revenue: 495 },
      { hour: '16:00', orders: 24, revenue: 280 },
      { hour: '18:00', orders: 64, revenue: 890 },
      { hour: '20:00', orders: 49, revenue: 640 },
      { hour: '22:00', orders: 36, revenue: 438 },
    ],
  };
}

function loadStore(): StoreState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seed = createSeedState();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2));
    return seed;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreState;
    const hasLegacyNodes =
      parsed.orders?.some((o) => o.dropoffNodeId?.startsWith('dorm-')) ||
      parsed.parcels?.some((p) => p.dropoffNodeId?.startsWith('dorm-')) ||
      !parsed.cafes?.some((c) => c.id === 'cafe-rbsb') ||
      !parsed.menuItems?.some((m) => m.id === 'rbsb-ng-biasa') ||
      !parsed.menuItems?.some((m) => m.id === 'biruni-tender-habanero');
    if (hasLegacyNodes) {
      const seed = createSeedState();
      fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2));
      return seed;
    }
    const seedVouchers = createSeedState().vouchers;
    if (!Array.isArray(parsed.vouchers)) {
      parsed.vouchers = seedVouchers;
      fs.writeFileSync(STORE_PATH, JSON.stringify(parsed, null, 2));
    } else {
      const existingIds = new Set(parsed.vouchers.map((v) => v.id));
      const missing = seedVouchers.filter((v) => !existingIds.has(v.id));
      if (missing.length > 0) {
        parsed.vouchers = [...parsed.vouchers, ...missing];
        fs.writeFileSync(STORE_PATH, JSON.stringify(parsed, null, 2));
      }
    }
    const nameMap: Record<string, string> = {
      'Jordan Vance': 'Luqman',
      'Maya Lin': 'Sufi',
      'Maya L.': 'Sufi',
      'Amirul Hakim': 'Haiyul',
      'Nurul Izzah': 'Izz',
      'Danial Harith': 'Luqman',
      'Sofia Chen': 'Sufi',
      'Hannah Kim': 'Sufi',
      'Aina Syafiqah': 'Haiyul',
      'Faiz Zulkifli': 'Izz',
      'Faiz Z.': 'Izz',
      'Ethan Brooks': 'Haiyul',
      'Priya Nair': 'Izz',
    };
    const replaceNamesInText = (text: string): string => {
      let next = text;
      for (const [oldName, newName] of Object.entries(nameMap)) {
        if (next.includes(oldName)) {
          next = next.split(oldName).join(newName);
        }
      }
      return next;
    };
    let migratedNames = false;
    if (parsed.courierProfile?.name && nameMap[parsed.courierProfile.name]) {
      parsed.courierProfile.name = nameMap[parsed.courierProfile.name];
      migratedNames = true;
    }
    parsed.courierProfile?.recentReviews?.forEach((rev) => {
      if (nameMap[rev.author]) {
        rev.author = nameMap[rev.author];
        migratedNames = true;
      }
    });
    parsed.orders?.forEach((order) => {
      if (nameMap[order.customerName]) {
        order.customerName = nameMap[order.customerName];
        migratedNames = true;
      }
      if (order.courierName && nameMap[order.courierName]) {
        order.courierName = nameMap[order.courierName];
        migratedNames = true;
      }
    });
    parsed.parcels?.forEach((parcel) => {
      if (nameMap[parcel.requesterName]) {
        parcel.requesterName = nameMap[parcel.requesterName];
        migratedNames = true;
      }
      if (parcel.courierName && nameMap[parcel.courierName]) {
        parcel.courierName = nameMap[parcel.courierName];
        migratedNames = true;
      }
    });
    parsed.transactions?.forEach((tx) => {
      const updated = replaceNamesInText(tx.title);
      if (updated !== tx.title) {
        tx.title = updated;
        migratedNames = true;
      }
    });
    parsed.notifications?.forEach((n) => {
      const nextTitle = replaceNamesInText(n.title);
      const nextMsg = replaceNamesInText(n.message);
      if (nextTitle !== n.title || nextMsg !== n.message) {
        n.title = nextTitle;
        n.message = nextMsg;
        migratedNames = true;
      }
    });
    if (migratedNames) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(parsed, null, 2));
    }
    return parsed;
  } catch {
    const seed = createSeedState();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2));
    return seed;
  }
}

let store: StoreState = loadStore();
const sseClients = new Set<express.Response>();

function persistAndBroadcast(latestNotification?: AppNotification) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
  const payload = JSON.stringify({
    type: 'state_update',
    state: store,
    notification: latestNotification || null,
  });
  for (const res of sseClients) {
    res.write(`data: ${payload}\n\n`);
  }
}

function pushNotification(
  title: string,
  message: string,
  kind: AppNotification['kind']
): AppNotification {
  const notif: AppNotification = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title,
    message,
    kind,
    timestamp: nowIso(),
    read: false,
  };
  store.notifications = [notif, ...store.notifications].slice(0, 30);
  return notif;
}

// Gentle live campus route ticker for en-route orders and parcels
setInterval(() => {
  let changed = false;
  for (const order of store.orders) {
    if (order.status === 'en_route' && order.progressPct < 96) {
      order.progressPct = Math.min(96, order.progressPct + 4);
      order.updatedAt = nowIso();
      changed = true;
    }
  }
  for (const parcel of store.parcels) {
    if (parcel.status === 'en_route' && parcel.progressPct < 96) {
      parcel.progressPct = Math.min(96, parcel.progressPct + 4);
      parcel.updatedAt = nowIso();
      changed = true;
    }
  }
  if (changed) {
    persistAndBroadcast();
  }
}, 4000);

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/config', (_req, res) => {
    res.json({
      googleMapsApiKey:
        process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '',
    });
  });

  // SSE stream for real-time updates across Student & Cafe modes
  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    sseClients.add(res);
    res.write(`data: ${JSON.stringify({ type: 'state_update', state: store, notification: null })}\n\n`);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  app.get('/api/state', (_req, res) => {
    res.json(store);
  });

  // Claim a campus voucher
  app.post('/api/vouchers/:id/claim', (req, res) => {
    const voucher = store.vouchers.find((v) => v.id === req.params.id);
    if (!voucher) return res.status(404).json({ error: 'Voucher not found' });
    voucher.claimed = true;
    const notif = pushNotification(
      `Voucher Claimed · ${voucher.code}`,
      `${voucher.title} added to your Campus Bag vouchers.`,
      'wallet'
    );
    persistAndBroadcast(notif);
    res.json(voucher);
  });

  // Place new food order from User Mode
  app.post('/api/orders', (req, res) => {
    const body = req.body as Partial<FoodOrder>;
    const cafe = store.cafes.find((c) => c.id === body.cafeId);
    if (!cafe || !body.items || body.items.length === 0) {
      return res.status(400).json({ error: 'Invalid cafe or empty cart.' });
    }

    // Deduct stock
    for (const item of body.items) {
      const menu = store.menuItems.find((m) => m.id === item.menuItemId);
      if (menu) {
        menu.stock = Math.max(0, menu.stock - item.quantity);
        menu.soldToday += item.quantity;
        if (menu.stock === 0) menu.available = false;
      }
    }

    const subtotal = Number(
      body.items.reduce((acc, i) => acc + i.price * i.quantity, 0).toFixed(2)
    );
    const deliveryFee = body.fulfillment === 'student_courier' ? 2.75 : 0;
    const tip = body.fulfillment === 'student_courier' ? Number(body.tip || 0) : 0;

    let appliedVoucherCode: string | null = null;
    let discountAmount = 0;
    if (body.voucherCode) {
      const code = body.voucherCode.trim().toUpperCase();
      const voucher = store.vouchers.find((v) => v.code.toUpperCase() === code && !v.used);
      if (
        voucher &&
        subtotal >= voucher.minSpend &&
        (!voucher.cafeId || voucher.cafeId === cafe.id)
      ) {
        if (voucher.discountType === 'free_delivery') {
          discountAmount = deliveryFee;
        } else if (voucher.discountType === 'flat') {
          discountAmount = Math.min(subtotal, voucher.value);
        } else if (voucher.discountType === 'percent') {
          discountAmount = Number(((subtotal * voucher.value) / 100).toFixed(2));
        }
        appliedVoucherCode = voucher.code;
        voucher.claimed = true;
        voucher.used = true;
      }
    }

    const total = Number(Math.max(0, subtotal + deliveryFee + tip - discountAmount).toFixed(2));

    if (body.paymentMethod === 'Campus Wallet') {
      store.studentWalletBalance = Number(
        Math.max(0, store.studentWalletBalance - total).toFixed(2)
      );
    }

    cafe.pendingBalance = Number((cafe.pendingBalance + subtotal).toFixed(2));

    const newOrder: FoodOrder = {
      id: `QD-${Math.floor(8420 + Math.random() * 1500)}`,
      cafeId: cafe.id,
      cafeName: cafe.name,
      cafeNodeId: cafe.nodeId,
      customerName: body.customerName || 'Sufi',
      dropoffNodeId: body.dropoffNodeId || 'mahallah-zahrawi',
      dropoffLabel: body.dropoffLabel || 'Mahallah Zahrawi',
      fulfillment: body.fulfillment || 'student_courier',
      items: body.items,
      subtotal,
      deliveryFee,
      tip,
      total,
      paymentMethod: body.paymentMethod || 'Campus Wallet',
      status: 'new',
      courierId: null,
      courierName: null,
      courierRatingScore: null,
      progressPct: 0,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      notes: body.notes || '',
      voucherCode: appliedVoucherCode,
      discountAmount,
    };

    store.orders.unshift(newOrder);
    store.transactions.unshift({
      id: `TX-${Date.now().toString().slice(-4)}`,
      ownerType: 'cafe',
      cafeId: cafe.id,
      title: `Order #${newOrder.id} · ${newOrder.customerName}`,
      category: 'order_income',
      amount: subtotal,
      status: 'pending',
      timestamp: nowIso(),
    });
    store.transactions.unshift({
      id: `TX-S${Date.now().toString().slice(-4)}`,
      ownerType: 'student',
      title: `${cafe.name} · #${newOrder.id}`,
      category: 'payment',
      amount: -total,
      status: 'settled',
      timestamp: nowIso(),
    });

    const lastHour = store.hourlyTraffic[store.hourlyTraffic.length - 1];
    if (lastHour) {
      lastHour.orders += 1;
      lastHour.revenue = Number((lastHour.revenue + subtotal).toFixed(2));
    }

    const notif = pushNotification(
      `Order Placed · #${newOrder.id}`,
      `${cafe.name} received your RM ${total.toFixed(2)} order.`,
      'order'
    );
    persistAndBroadcast(notif);
    res.json(newOrder);
  });

  // Cafe updates order status (Accept / Reject / Ready / Handover / Deliver)
  app.patch('/api/orders/:id/status', (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const { status } = req.body as { status: OrderStatus };
    order.status = status;
    order.updatedAt = nowIso();

    const cafe = store.cafes.find((c) => c.id === order.cafeId);
    let notifTitle = `Order #${order.id} Updated`;
    let notifMsg = `Status changed to ${status.replace('_', ' ')}.`;

    if (status === 'preparing') {
      notifTitle = `${order.cafeName} Accepted #${order.id}`;
      notifMsg = 'Kitchen is preparing your order now.';
    } else if (status === 'ready') {
      notifTitle = `Ready for Pickup · #${order.id}`;
      notifMsg =
        order.fulfillment === 'student_courier'
          ? 'Posted to the Student Courier gig board for campus pickup.'
          : 'Your order is ready at the cafe counter.';
    } else if (status === 'en_route') {
      order.progressPct = Math.max(order.progressPct, 15);
      notifTitle = `Courier Departed · #${order.id}`;
      notifMsg = `${order.courierName || 'Student courier'} is heading to ${order.dropoffLabel}.`;
    } else if (status === 'delivered') {
      order.progressPct = 100;
      if (cafe) {
        cafe.pendingBalance = Number(Math.max(0, cafe.pendingBalance - order.subtotal).toFixed(2));
        cafe.walletBalance = Number((cafe.walletBalance + order.subtotal).toFixed(2));
      }
      const tx = store.transactions.find(
        (t) => t.ownerType === 'cafe' && t.title.includes(order.id)
      );
      if (tx) tx.status = 'settled';

      if (order.fulfillment === 'student_courier' && order.courierId) {
        const payout = Number((order.deliveryFee + order.tip).toFixed(2));
        store.courierProfile.walletBalance = Number(
          (store.courierProfile.walletBalance + payout).toFixed(2)
        );
        store.courierProfile.totalDeliveries += 1;
        store.studentWalletBalance = Number((store.studentWalletBalance + payout).toFixed(2));
        store.transactions.unshift({
          id: `TX-C${Date.now().toString().slice(-4)}`,
          ownerType: 'student',
          title: `Food Delivery Payout · #${order.id}`,
          category: 'courier_payout',
          amount: payout,
          status: 'settled',
          timestamp: nowIso(),
        });
      }
      notifTitle = `Delivered · #${order.id}`;
      notifMsg = `Order arrived at ${order.dropoffLabel}. Tap to rate your courier.`;
    } else if (status === 'rejected') {
      if (cafe) {
        cafe.pendingBalance = Number(Math.max(0, cafe.pendingBalance - order.subtotal).toFixed(2));
      }
      notifTitle = `Order Declined · #${order.id}`;
      notifMsg = `${order.cafeName} refunded RM ${order.total.toFixed(2)} to your wallet.`;
      store.studentWalletBalance = Number((store.studentWalletBalance + order.total).toFixed(2));
    }

    const notif = pushNotification(notifTitle, notifMsg, 'order');
    persistAndBroadcast(notif);
    res.json(order);
  });

  // Student courier claims a food delivery gig
  app.post('/api/orders/:id/claim', (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.courierId) return res.status(409).json({ error: 'Already claimed' });

    order.courierId = store.courierProfile.id;
    order.courierName = store.courierProfile.name;
    order.courierRatingScore = store.courierProfile.rating;
    if (order.status === 'ready') {
      order.status = 'en_route';
      order.progressPct = 18;
    }
    order.updatedAt = nowIso();

    const notif = pushNotification(
      `Courier Assigned · #${order.id}`,
      `${store.courierProfile.name} (${store.courierProfile.rating.toFixed(2)}★) claimed your delivery.`,
      'courier'
    );
    persistAndBroadcast(notif);
    res.json(order);
  });

  // Rate food courier
  app.post('/api/orders/:id/rate', (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const { stars, tags, comment } = req.body as {
      stars: number;
      tags: string[];
      comment: string;
    };
    order.rating = {
      stars,
      tags: tags || [],
      comment: comment || '',
      createdAt: nowIso(),
    };

    const total = store.courierProfile.totalDeliveries;
    const prev = store.courierProfile.rating;
    store.courierProfile.rating = Number(
      (((prev * Math.max(1, total - 1)) + stars) / Math.max(1, total)).toFixed(2)
    );
    store.courierProfile.recentReviews.unshift({
      id: `rev-${Date.now()}`,
      author: order.customerName,
      stars,
      comment: comment || 'Smooth campus handoff.',
      tags: tags || [],
      date: 'Just now',
    });

    const notif = pushNotification(
      'Courier Rating Recorded',
      `Rated ${stars}/5 stars for #${order.id}. Courier reputation updated.`,
      'courier'
    );
    persistAndBroadcast(notif);
    res.json(order);
  });

  // Request a new Parcel Hub pickup
  app.post('/api/parcels', (req, res) => {
    const body = req.body as Partial<ParcelJob>;
    const bounty = Number(body.bounty || 3.5);
    const parcel: ParcelJob = {
      id: `PRC-${Math.floor(9030 + Math.random() * 900)}`,
      trackingCode: body.trackingCode || `HUB-${Math.floor(100000 + Math.random() * 899999)}`,
      lockerBay: body.lockerBay || 'Hub Locker Bay B-12',
      carrier: body.carrier || 'Amazon Hub',
      size: body.size || 'Small Box',
      weightKg: Number(body.weightKg || 1.5),
      pickupNodeId: 'parcel-hub',
      dropoffNodeId: body.dropoffNodeId || 'mahallah-zahrawi',
      dropoffLabel: body.dropoffLabel || 'Mahallah Zahrawi',
      requesterName: body.requesterName || 'Sufi',
      bounty,
      safeVerified: true,
      status: 'pending_pickup',
      courierId: null,
      courierName: null,
      progressPct: 0,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };

    store.parcels.unshift(parcel);
    store.studentWalletBalance = Number(
      Math.max(0, store.studentWalletBalance - bounty).toFixed(2)
    );
    store.transactions.unshift({
      id: `TX-P${Date.now().toString().slice(-4)}`,
      ownerType: 'student',
      title: `Parcel Pickup Request · #${parcel.id}`,
      category: 'payment',
      amount: -bounty,
      status: 'settled',
      timestamp: nowIso(),
    });

    const notif = pushNotification(
      `Parcel Pickup Posted · #${parcel.id}`,
      `RM ${bounty.toFixed(2)} bounty open at Main Parcel Hub (${parcel.lockerBay}).`,
      'parcel'
    );
    persistAndBroadcast(notif);
    res.json(parcel);
  });

  // Claim a Parcel Hub pickup as a student courier
  app.post('/api/parcels/:id/claim', (req, res) => {
    const parcel = store.parcels.find((p) => p.id === req.params.id);
    if (!parcel) return res.status(404).json({ error: 'Parcel not found' });
    if (parcel.courierId) return res.status(409).json({ error: 'Parcel already claimed' });

    parcel.courierId = store.courierProfile.id;
    parcel.courierName = store.courierProfile.name;
    parcel.status = 'claimed';
    parcel.progressPct = 10;
    parcel.updatedAt = nowIso();

    const notif = pushNotification(
      `Parcel Claimed · #${parcel.id}`,
      `${store.courierProfile.name} is heading to ${parcel.lockerBay}.`,
      'parcel'
    );
    persistAndBroadcast(notif);
    res.json(parcel);
  });

  // Update Parcel status (collected_hub -> en_route -> delivered)
  app.patch('/api/parcels/:id/status', (req, res) => {
    const parcel = store.parcels.find((p) => p.id === req.params.id);
    if (!parcel) return res.status(404).json({ error: 'Parcel not found' });
    const { status } = req.body as { status: ParcelStatus };
    parcel.status = status;
    parcel.updatedAt = nowIso();

    if (status === 'collected_hub') parcel.progressPct = 28;
    if (status === 'en_route') parcel.progressPct = 52;
    if (status === 'delivered') {
      parcel.progressPct = 100;
      store.courierProfile.walletBalance = Number(
        (store.courierProfile.walletBalance + parcel.bounty).toFixed(2)
      );
      store.courierProfile.totalDeliveries += 1;
      store.studentWalletBalance = Number(
        (store.studentWalletBalance + parcel.bounty).toFixed(2)
      );
      store.transactions.unshift({
        id: `TX-PB${Date.now().toString().slice(-4)}`,
        ownerType: 'student',
        title: `Parcel Bounty Earned · #${parcel.id}`,
        category: 'parcel_bounty',
        amount: parcel.bounty,
        status: 'settled',
        timestamp: nowIso(),
      });
    }

    const notif = pushNotification(
      `Parcel #${parcel.id} · ${status.replace('_', ' ')}`,
      status === 'delivered'
        ? `Delivered to ${parcel.dropoffLabel}. Bounty RM ${parcel.bounty.toFixed(2)} credited.`
        : `Parcel ${parcel.trackingCode} status updated.`,
      'parcel'
    );
    persistAndBroadcast(notif);
    res.json(parcel);
  });

  // Rate parcel courier
  app.post('/api/parcels/:id/rate', (req, res) => {
    const parcel = store.parcels.find((p) => p.id === req.params.id);
    if (!parcel) return res.status(404).json({ error: 'Parcel not found' });
    const { stars, tags, comment } = req.body as {
      stars: number;
      tags: string[];
      comment: string;
    };
    parcel.rating = {
      stars,
      tags: tags || [],
      comment: comment || '',
      createdAt: nowIso(),
    };
    store.courierProfile.recentReviews.unshift({
      id: `rev-${Date.now()}`,
      author: parcel.requesterName,
      stars,
      comment: comment || 'Package delivered safely to dorm.',
      tags: tags || [],
      date: 'Just now',
    });
    const notif = pushNotification(
      'Parcel Courier Rated',
      `Rated ${stars}/5 stars for parcel #${parcel.id}.`,
      'courier'
    );
    persistAndBroadcast(notif);
    res.json(parcel);
  });

  // Cafe Menu & Inventory CRUD
  app.post('/api/menu', (req, res) => {
    const body = req.body as Partial<MenuItem>;
    const newItem: MenuItem = {
      id: `item-${Date.now().toString().slice(-5)}`,
      cafeId: body.cafeId || 'cafe-rbsb',
      name: body.name || 'Campus Special Dish',
      category: body.category || 'Nasi Goreng',
      price: Number(body.price || 7.0),
      description: body.description || 'Freshly prepared campus kitchen special.',
      prepMins: Number(body.prepMins || 10),
      stock: Number(body.stock ?? 20),
      available: body.available ?? true,
      calories: Number(body.calories || 540),
      imageKey: body.imageKey || 'ramen',
      soldToday: 0,
    };
    store.menuItems.unshift(newItem);
    const notif = pushNotification(
      'Menu Updated',
      `Added "${newItem.name}" (RM ${newItem.price.toFixed(2)}) to menu.`,
      'order'
    );
    persistAndBroadcast(notif);
    res.json(newItem);
  });

  app.patch('/api/menu/:id', (req, res) => {
    const item = store.menuItems.find((m) => m.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Menu item not found' });
    const patch = req.body as Partial<MenuItem>;
    if (typeof patch.stock === 'number') {
      item.stock = Math.max(0, patch.stock);
      item.available = item.stock > 0 && (patch.available ?? item.available);
    }
    if (typeof patch.available === 'boolean') item.available = patch.available;
    if (typeof patch.price === 'number') item.price = Math.max(0.5, Number(patch.price.toFixed(2)));
    if (typeof patch.name === 'string' && patch.name.trim()) item.name = patch.name.trim();
    if (typeof patch.description === 'string') item.description = patch.description;
    persistAndBroadcast();
    res.json(item);
  });

  // Cafe Wallet Payout / Withdrawal
  app.post('/api/cafes/:id/withdraw', (req, res) => {
    const cafe = store.cafes.find((c) => c.id === req.params.id);
    if (!cafe) return res.status(404).json({ error: 'Cafe not found' });
    const amount = Number(req.body.amount || 0);
    if (amount <= 0 || amount > cafe.walletBalance) {
      return res.status(400).json({ error: 'Invalid withdrawal amount' });
    }
    cafe.walletBalance = Number((cafe.walletBalance - amount).toFixed(2));
    const tx: WalletTransaction = {
      id: `TX-W${Date.now().toString().slice(-4)}`,
      ownerType: 'cafe',
      cafeId: cafe.id,
      title: `Instant Bank Payout · ${cafe.name}`,
      category: 'withdrawal',
      amount: -amount,
      status: 'settled',
      timestamp: nowIso(),
    };
    store.transactions.unshift(tx);
    const notif = pushNotification(
      'Wallet Payout Processed',
      `RM ${amount.toFixed(2)} transferred from ${cafe.name} wallet.`,
      'wallet'
    );
    persistAndBroadcast(notif);
    res.json({ cafe, transaction: tx });
  });

  // Top up student wallet
  app.post('/api/wallet/topup', (req, res) => {
    const amount = Math.min(200, Math.max(5, Number(req.body.amount || 25)));
    store.studentWalletBalance = Number((store.studentWalletBalance + amount).toFixed(2));
    store.transactions.unshift({
      id: `TX-T${Date.now().toString().slice(-4)}`,
      ownerType: 'student',
      title: 'Campus Card Top-Up',
      category: 'courier_payout',
      amount,
      status: 'settled',
      timestamp: nowIso(),
    });
    const notif = pushNotification(
      'Campus Wallet Topped Up',
      `Added RM ${amount.toFixed(2)} to your student wallet.`,
      'wallet'
    );
    persistAndBroadcast(notif);
    res.json({ balance: store.studentWalletBalance });
  });

  // Mark notifications read
  app.post('/api/notifications/read', (_req, res) => {
    for (const n of store.notifications) {
      n.read = true;
    }
    persistAndBroadcast();
    res.json({ ok: true });
  });

  // Reset demo data if requested
  app.post('/api/reset', (_req, res) => {
    store = createSeedState();
    persistAndBroadcast();
    res.json(store);
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`QuadDrop server running on http://0.0.0.0:${port}`);
  });
}

startServer();
