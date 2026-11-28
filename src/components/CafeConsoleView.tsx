import React, { useMemo, useState } from 'react';
import {
  Check,
  X,
  Plus,
  Minus,
  Wallet,
  TrendingUp,
  Download,
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Eye,
  Fingerprint,
  FileText,
} from 'lucide-react';
import { IMAGE_MAP } from '../lib/images';
import { t } from '../lib/i18n';
import type { DeviceAuthState } from '../lib/deviceAuth';
import {
  buildOrderInvoice,
  buildTransactionInvoice,
  buildWithdrawalInvoice,
  type InvoiceData,
} from '../lib/invoice';
import { InvoiceReceiptModal } from './InvoiceReceiptModal';
import type {
  Cafe,
  CafeTab,
  FoodOrder,
  HourlyTrafficPoint,
  ImageKey,
  Language,
  MenuItem,
  OrderStatus,
  WalletTransaction,
} from '../types';

interface CafeConsoleViewProps {
  lang: Language;
  activeTab: CafeTab;
  onSetTab: (tab: CafeTab) => void;
  cafes: Cafe[];
  menuItems: MenuItem[];
  orders: FoodOrder[];
  transactions: WalletTransaction[];
  hourlyTraffic: HourlyTrafficPoint[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onAddMenuItem: (item: Partial<MenuItem>) => Promise<void>;
  onPatchMenuItem: (id: string, patch: Partial<MenuItem>) => Promise<void>;
  onWithdrawCafeWallet: (cafeId: string, amount: number) => Promise<void>;
  onExportCsv: () => void;
  deviceAuth?: DeviceAuthState;
  onOpenDeviceAuth?: () => void;
  onVerifyDeviceAuth?: (actionLabel: string) => Promise<boolean>;
}

export const CafeConsoleView: React.FC<CafeConsoleViewProps> = ({
  lang,
  activeTab,
  cafes,
  menuItems,
  orders,
  transactions,
  hourlyTraffic,
  onUpdateOrderStatus,
  onAddMenuItem,
  onPatchMenuItem,
  onWithdrawCafeWallet,
  onExportCsv,
  deviceAuth,
  onOpenDeviceAuth,
  onVerifyDeviceAuth,
}) => {
  const [selectedCafeId, setSelectedCafeId] = useState<string>(cafes[0]?.id || 'cafe-rbsb');
  const [orderFilter, setOrderFilter] = useState<'new' | 'preparing' | 'ready' | 'delivered'>('new');
  const [inspectOrder, setInspectOrder] = useState<FoodOrder | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<MenuItem['category']>('Nasi Goreng');
  const [newPrice, setNewPrice] = useState('7.00');
  const [newStock, setNewStock] = useState('25');
  const [newDesc, setNewDesc] = useState('');
  const [newImage, setNewImage] = useState<ImageKey>('ramen');

  const [withdrawAmount, setWithdrawAmount] = useState('250');
  const [withdrawMsg, setWithdrawMsg] = useState<string | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);
  const [lastWithdrawalInvoice, setLastWithdrawalInvoice] = useState<InvoiceData | null>(null);

  const activeCafe = cafes.find((c) => c.id === selectedCafeId) || cafes[0];
  const cafeOrders = orders.filter((o) => o.cafeId === activeCafe?.id);
  const filteredOrders = cafeOrders.filter((o) => {
    if (orderFilter === 'ready') return o.status === 'ready' || o.status === 'en_route';
    return o.status === orderFilter;
  });
  const cafeMenu = menuItems.filter((m) => m.cafeId === activeCafe?.id);
  const cafeTransactions = transactions.filter(
    (tx) => tx.ownerType === 'cafe' && (!tx.cafeId || tx.cafeId === activeCafe?.id)
  );

  const analyticsStats = useMemo(() => {
    const grossSales = hourlyTraffic.reduce((s, p) => s + p.revenue, 0);
    const totalOrders = hourlyTraffic.reduce((s, p) => s + p.orders, 0);
    const avgTicket = totalOrders > 0 ? grossSales / totalOrders : 0;
    const peak = hourlyTraffic.reduce(
      (best, cur) => (cur.orders > best.orders ? cur : best),
      hourlyTraffic[0] || { hour: '12:00', orders: 0, revenue: 0 }
    );
    const topDishes = [...cafeMenu].sort((a, b) => b.soldToday - a.soldToday);
    return { grossSales, totalOrders, avgTicket, peak, topDishes };
  }, [hourlyTraffic, cafeMenu]);

  const maxTrafficOrders = Math.max(1, ...hourlyTraffic.map((h) => h.orders));

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !activeCafe) return;
    await onAddMenuItem({
      cafeId: activeCafe.id,
      name: newName.trim(),
      category: newCategory,
      price: Number(newPrice) || 10,
      stock: Number(newStock) || 15,
      description: newDesc.trim() || 'Prepared fresh to order in our campus kitchen.',
      imageKey: newImage,
      available: true,
    });
    setNewName('');
    setNewDesc('');
    setShowAddModal(false);
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCafe) return;
    const amt = Number(withdrawAmount);
    if (!amt || amt <= 0 || amt > activeCafe.walletBalance) {
      setWithdrawMsg('Enter an amount within your settled wallet balance.');
      return;
    }
    if (deviceAuth?.enabled && deviceAuth.requireOnWalletPayout && onVerifyDeviceAuth) {
      const approved = await onVerifyDeviceAuth(
        `Authorize RM ${amt.toFixed(2)} bank payout · ${activeCafe.name}`
      );
      if (!approved) {
        setWithdrawMsg('Payout cancelled — device verification required.');
        return;
      }
    }
    await onWithdrawCafeWallet(activeCafe.id, amt);
    const now = new Date();
    const mmddyy = `${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}${String(now.getFullYear()).slice(-2)}`;
    const inv = buildWithdrawalInvoice(
      `WDH${mmddyy}-${Date.now().toString().slice(-3)}`,
      amt,
      activeCafe,
      now.toISOString()
    );
    setLastWithdrawalInvoice(inv);
    setActiveInvoice(inv);
    setWithdrawMsg(`Transferred RM ${amt.toFixed(2)} to linked campus merchant account.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-brand-ink dark:text-brand-glow">Campus Merchant Console</p>
          <select
            value={selectedCafeId}
            onChange={(e) => setSelectedCafeId(e.target.value)}
            aria-label="Select campus cafe"
            className="text-2xl md:text-3xl font-bold bg-transparent focus:outline-none cursor-pointer mt-0.5"
          >
            {cafes.map((c) => (
              <option key={c.id} value={c.id} className="bg-[#1C1C1E] text-white text-sm">
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* TAB 1: MY ORDERS (inspired by image_2ef81053) */}
      {activeTab === 'orders' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold">{t(lang, 'cafeOrdersTitle')}</h2>

            <div className="w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              <div className="inline-flex p-1 rounded-full bg-zinc-200/70 dark:bg-[#1C1C1E] border border-black/5 dark:border-white/10">
                {(
                  [
                    { id: 'new', label: `New (${cafeOrders.filter((o) => o.status === 'new').length})` },
                    {
                      id: 'preparing',
                      label: `Processing (${cafeOrders.filter((o) => o.status === 'preparing').length})`,
                    },
                    {
                      id: 'ready',
                      label: `Ready (${
                        cafeOrders.filter((o) => o.status === 'ready' || o.status === 'en_route')
                          .length
                      })`,
                    },
                    {
                      id: 'delivered',
                      label: `Delivered (${cafeOrders.filter((o) => o.status === 'delivered').length})`,
                    },
                  ] as const
                ).map((seg) => (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => setOrderFilter(seg.id)}
                    className={`px-3.5 sm:px-4 min-h-[38px] rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                      orderFilter === seg.id
                        ? 'bg-brand-solid text-white shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {seg.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="surface-card rounded-[22px] p-12 text-center text-sm text-zinc-500">
              No orders in the {orderFilter} queue for {activeCafe?.name}.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredOrders.map((order) => (
                <article
                  key={order.id}
                  className="surface-card rounded-[22px] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular font-bold text-sm">
                        Order # {order.id}
                      </span>
                      <span className="text-zinc-500 font-mono-tabular">
                        {new Date(order.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="text-xs text-zinc-500 space-y-1">
                      <p>
                        Payment Type:{' '}
                        <span className="text-zinc-900 dark:text-zinc-100 font-medium">
                          {order.paymentMethod}
                        </span>
                      </p>
                      <p>
                        Total Amount:{' '}
                        <span className="text-zinc-900 dark:text-zinc-100 font-bold font-mono-tabular">
                          RM {order.subtotal.toFixed(2)}
                        </span>
                      </p>
                      <p className="text-zinc-800 dark:text-zinc-200 font-medium pt-1">
                        Products: {order.items.map((i) => `${i.name} x${i.quantity}`).join(', ')}
                      </p>
                    </div>
                  </div>

                  {/* Accept (Green) / Reject (Red) / Details (Outline) rounded-full buttons */}
                  <div className="grid grid-cols-3 gap-2 pt-2">
                    {order.status === 'new' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(order.id, 'preparing')}
                          className="min-h-[44px] py-2 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center justify-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(order.id, 'rejected')}
                          className="min-h-[44px] py-2 rounded-full bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 inline-flex items-center justify-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    ) : order.status === 'preparing' ? (
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(order.id, 'ready')}
                        className="col-span-2 min-h-[44px] py-2 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover"
                      >
                        {t(lang, 'markReady')}
                      </button>
                    ) : order.status === 'ready' ? (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateOrderStatus(
                            order.id,
                            order.fulfillment === 'student_courier' ? 'en_route' : 'delivered'
                          )
                        }
                        className="col-span-2 min-h-[44px] py-2 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        {order.fulfillment === 'student_courier'
                          ? t(lang, 'handoverCourier')
                          : 'Mark Picked Up'}
                      </button>
                    ) : (
                      <div className="col-span-2 min-h-[44px] py-2 text-xs text-emerald-500 font-semibold flex items-center">
                        Completed
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setInspectOrder(order)}
                      className="min-h-[44px] py-2 rounded-full border border-black/15 dark:border-white/20 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-white/5 inline-flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {inspectOrder && (
            <div
              className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs"
              onClick={() => setInspectOrder(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] liquid-glass-sheet p-5 sm:p-6 pb-safe space-y-4 max-h-[85vh] overflow-y-auto"
              >
                <div className="w-10 h-1 rounded-full bg-zinc-400/50 dark:bg-white/25 mx-auto sm:hidden" />
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold font-mono-tabular">
                    Order #{inspectOrder.id}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setInspectOrder(null)}
                    className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-xs text-zinc-500 space-y-1">
                  <p>Student: {inspectOrder.customerName}</p>
                  <p>Destination: {inspectOrder.dropoffLabel}</p>
                  <p>Payment: {inspectOrder.paymentMethod}</p>
                </div>
                <div className="divide-y divide-black/6 dark:divide-white/8 text-xs">
                  {inspectOrder.items.map((item) => (
                    <div key={item.menuItemId} className="py-2.5 flex justify-between">
                      <span>
                        {item.name} × {item.quantity}
                      </span>
                      <span className="font-mono-tabular font-semibold">
                        RM {(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const orderCafe = cafes.find((c) => c.id === inspectOrder.cafeId) || activeCafe;
                    setActiveInvoice(buildOrderInvoice(inspectOrder, orderCafe));
                    setInspectOrder(null);
                  }}
                  className="w-full min-h-[44px] py-2.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover inline-flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Generate Invoice Receipt</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: MENU & STOCK INVENTORY */}
      {activeTab === 'menu' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold">{t(lang, 'menuInventoryTitle')}</h2>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover"
            >
              <Plus className="w-4 h-4" />
              <span>{t(lang, 'addNewItem')}</span>
            </button>
          </div>

          {/* Mobile Native Inventory Cards */}
          <div className="md:hidden space-y-3">
            {cafeMenu.map((item) => {
              const lowStock = item.stock <= 10;
              return (
                <article
                  key={item.id}
                  className="surface-card rounded-[22px] p-4 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={IMAGE_MAP[item.imageKey]}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm truncate">{item.name}</p>
                        <span className="font-mono-tabular font-bold text-sm shrink-0">
                          RM {item.price.toFixed(2)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {item.category} · {item.soldToday} sold today
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/5 dark:border-white/8">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease stock for ${item.name}`}
                        onClick={() => onPatchMenuItem(item.id, { stock: Math.max(0, item.stock - 1) })}
                        className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] flex items-center justify-center"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span
                        className={`min-w-[36px] text-center font-mono-tabular font-semibold text-xs ${
                          lowStock ? 'text-amber-500' : ''
                        }`}
                      >
                        {item.stock}
                      </span>
                      <button
                        type="button"
                        aria-label={`Add 5 stock for ${item.name}`}
                        onClick={() => onPatchMenuItem(item.id, { stock: item.stock + 5 })}
                        className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] flex items-center justify-center text-xs font-semibold"
                      >
                        +5
                      </button>
                      {lowStock && <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onPatchMenuItem(item.id, { available: !item.available })
                      }
                      className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold ${
                        item.available
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-zinc-200 dark:bg-white/10 text-zinc-500'
                      }`}
                    >
                      {item.available ? 'In Stock' : 'Paused'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Inventory Table */}
          <div className="hidden md:block surface-card rounded-[22px] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-black/8 dark:border-white/10 text-xs text-zinc-500">
                  <th className="py-3.5 px-5 font-medium">Menu Item</th>
                  <th className="py-3.5 px-4 font-medium">Category</th>
                  <th className="py-3.5 px-4 font-medium text-right">Price</th>
                  <th className="py-3.5 px-4 font-medium text-right">Sold Today</th>
                  <th className="py-3.5 px-4 font-medium text-center">Stock Level</th>
                  <th className="py-3.5 px-5 font-medium text-right">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/6 text-sm">
                {cafeMenu.map((item) => {
                  const lowStock = item.stock <= 10;
                  return (
                    <tr key={item.id}>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <img
                            src={IMAGE_MAP[item.imageKey]}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-xl object-cover shrink-0"
                          />
                          <div>
                            <p className="font-semibold">{item.name}</p>
                            <p className="text-xs text-zinc-500 truncate max-w-xs">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-zinc-500">{item.category}</td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold">
                        RM {item.price.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-zinc-500">
                        {item.soldToday}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => onPatchMenuItem(item.id, { stock: Math.max(0, item.stock - 1) })}
                            className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] flex items-center justify-center"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span
                            className={`w-9 text-center font-mono-tabular font-semibold text-xs ${
                              lowStock ? 'text-amber-500' : ''
                            }`}
                          >
                            {item.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => onPatchMenuItem(item.id, { stock: item.stock + 5 })}
                            className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] flex items-center justify-center text-xs font-semibold"
                          >
                            +5
                          </button>
                          {lowStock && (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onPatchMenuItem(item.id, { available: !item.available })
                          }
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                            item.available
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-zinc-200 dark:bg-white/10 text-zinc-500'
                          }`}
                        >
                          {item.available ? 'In Stock' : 'Paused'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {showAddModal && (
            <div
              className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs"
              onClick={() => setShowAddModal(false)}
            >
              <form
                onSubmit={handleCreateItem}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] liquid-glass-sheet p-5 sm:p-6 pb-safe space-y-4 max-h-[90vh] overflow-y-auto"
              >
                <div className="w-10 h-1 rounded-full bg-zinc-400/50 dark:bg-white/25 mx-auto sm:hidden" />
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold">{t(lang, 'addNewItem')}</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Dish name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm"
                />
                <div className="grid grid-cols-3 gap-3">
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as MenuItem['category'])}
                    className="px-3 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-xs"
                  >
                    <option>Nasi Goreng</option>
                    <option>Nasi &amp; Lauk</option>
                    <option>Mee &amp; Noodles</option>
                    <option>Chicken &amp; Snacks</option>
                    <option>Western &amp; Grill</option>
                    <option>Burgers</option>
                    <option>Sayur &amp; Telur</option>
                    <option>Bowls</option>
                    <option>Coffee &amp; Tea</option>
                    <option>Pasta</option>
                    <option>Bakery</option>
                  </select>
                  <input
                    type="number"
                    step="0.1"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="px-3 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm font-mono-tabular"
                  />
                  <input
                    type="number"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="px-3 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm font-mono-tabular"
                  />
                </div>
                <select
                  value={newImage}
                  onChange={(e) => setNewImage(e.target.value as ImageKey)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-xs"
                >
                  <option value="ramen">Ramen Photography</option>
                  <option value="burger">Burger &amp; Fries Photography</option>
                  <option value="matcha">Matcha &amp; Croissant Photography</option>
                  <option value="pasta">Truffle Pasta Photography</option>
                  <option value="poke">Salmon Poke Bowl Photography</option>
                </select>
                <textarea
                  rows={2}
                  placeholder="Short description..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-brand-solid text-white text-sm font-semibold hover:bg-brand-hover"
                >
                  Save to Cafe Menu
                </button>
              </form>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: DIGITAL WALLET */}
      {activeTab === 'wallet' && activeCafe && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <div className="surface-card rounded-[24px] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Wallet className="w-4 h-4 text-brand dark:text-brand-glow" />
                  <span>{t(lang, 'digitalWalletTitle')}</span>
                </div>
                <span className="text-xs text-emerald-500 font-medium">Instant Settlement</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-zinc-500">Available Balance</p>
                  <p className="text-2xl font-bold font-mono-tabular mt-1">
                    RM {activeCafe.walletBalance.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">In Escrow</p>
                  <p className="text-2xl font-bold text-amber-500 font-mono-tabular mt-1">
                    RM {activeCafe.pendingBalance.toFixed(2)}
                  </p>
                </div>
              </div>

              <form onSubmit={handleWithdraw} className="space-y-3 pt-3 border-t border-black/8 dark:border-white/10">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="number"
                    min="10"
                    step="1"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-sm font-mono-tabular"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover whitespace-nowrap shrink-0"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>{t(lang, 'withdrawFunds')}</span>
                  </button>
                </div>
                {onOpenDeviceAuth && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                      <Fingerprint
                        className={`w-3.5 h-3.5 ${
                          deviceAuth?.enabled && deviceAuth.requireOnWalletPayout
                            ? 'text-emerald-500'
                            : 'text-zinc-400'
                        }`}
                      />
                      <span>
                        {deviceAuth?.enabled && deviceAuth.requireOnWalletPayout
                          ? `Protected by ${
                              deviceAuth.biometricEnrolled ? deviceAuth.deviceLabel : 'Device PIN'
                            }`
                          : 'Biometric payout guard off'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={onOpenDeviceAuth}
                      className="font-semibold text-brand-ink dark:text-brand-glow hover:underline shrink-0"
                    >
                      {deviceAuth?.enabled ? 'Settings' : 'Enable Face ID / PIN'}
                    </button>
                  </div>
                )}
                {withdrawMsg && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-emerald-500 font-medium">{withdrawMsg}</p>
                    {lastWithdrawalInvoice && (
                      <button
                        type="button"
                        onClick={() => setActiveInvoice(lastWithdrawalInvoice)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink dark:text-brand-glow hover:underline"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Invoice</span>
                      </button>
                    )}
                  </div>
                )}
              </form>
            </div>
          </div>

          <div className="lg:col-span-7 surface-card rounded-[24px] overflow-hidden">
            <div className="px-5 py-4 border-b border-black/8 dark:border-white/10 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Digital Wallet Ledger</h3>
              <span className="text-xs text-zinc-500 font-mono-tabular">
                {cafeTransactions.length} entries
              </span>
            </div>
            <div className="divide-y divide-black/5 dark:divide-white/6">
              {cafeTransactions.map((tx) => (
                <div key={tx.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{tx.title}</p>
                    <p className="text-xs text-zinc-500 font-mono-tabular">
                      {tx.id} · {tx.status === 'settled' ? 'Settled' : 'Pending'} ·{' '}
                      {new Date(tx.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-sm font-bold font-mono-tabular ${
                        tx.amount >= 0 ? 'text-emerald-500' : 'text-zinc-500 dark:text-zinc-300'
                      }`}
                    >
                      {tx.amount >= 0 ? '+' : '-'}RM {Math.abs(tx.amount).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveInvoice(buildTransactionInvoice(tx, activeCafe))}
                      aria-label={`View invoice for ${tx.id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-brand/12 text-brand-ink dark:text-brand-glow text-[11px] font-semibold hover:bg-brand/20 transition-colors"
                    >
                      <FileText className="w-3 h-3" />
                      <span>Invoice</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: ANALYTICS & DAILY SALES REPORTS */}
      {activeTab === 'analytics' && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold">{t(lang, 'analyticsTitle')}</h2>
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90"
            >
              <Download className="w-4 h-4" />
              <span>{t(lang, 'exportReport')}</span>
            </button>
          </div>

          <div className="surface-card rounded-[22px] grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-r lg:border-b-0 border-black/6 dark:border-white/8">
              <p className="text-xs text-zinc-500">Daily Gross Sales</p>
              <p className="text-xl sm:text-2xl font-bold font-mono-tabular mt-1">
                RM {analyticsStats.grossSales.toFixed(2)}
              </p>
            </div>
            <div className="p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-black/6 dark:border-white/8">
              <p className="text-xs text-zinc-500">Orders Processed</p>
              <p className="text-xl sm:text-2xl font-bold font-mono-tabular mt-1">
                {analyticsStats.totalOrders}
              </p>
            </div>
            <div className="p-4 sm:p-5 border-r border-black/6 dark:border-white/8">
              <p className="text-xs text-zinc-500">Avg. Order Value</p>
              <p className="text-xl sm:text-2xl font-bold font-mono-tabular mt-1">
                RM {analyticsStats.avgTicket.toFixed(2)}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs text-zinc-500">Peak Rush Hour</p>
              <p className="text-xl sm:text-2xl font-bold text-brand-ink dark:text-brand-glow font-mono-tabular mt-1 flex items-center gap-1.5">
                <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                {analyticsStats.peak.hour}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 surface-card rounded-[24px] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <TrendingUp className="w-4 h-4 text-brand dark:text-brand-glow" />
                  <span>{t(lang, 'peakHours')}</span>
                </div>
                <span className="text-xs text-zinc-500">Orders per 2h window</span>
              </div>

              <div className="h-52 sm:h-56 flex items-end justify-between gap-1.5 sm:gap-2 pt-4">
                {hourlyTraffic.map((point) => {
                  const pct = Math.round((point.orders / maxTrafficOrders) * 100);
                  const isPeak = point.hour === analyticsStats.peak.hour;
                  return (
                    <div
                      key={point.hour}
                      className="flex-1 min-w-0 flex flex-col items-center justify-end h-full gap-1.5 sm:gap-2 group"
                    >
                      <span className="text-[10px] sm:text-[11px] font-mono-tabular text-zinc-500">
                        {point.orders}
                      </span>
                      <div className="w-full max-w-[42px] h-36 sm:h-40 flex items-end bg-zinc-100 dark:bg-[#242428] rounded-lg sm:rounded-xl overflow-hidden">
                        <div
                          style={{ height: `${Math.max(8, pct)}%` }}
                          className={`w-full rounded-t-lg sm:rounded-t-xl transition-all duration-300 ${
                            isPeak ? 'bg-brand' : 'bg-slate-500 dark:bg-slate-600'
                          }`}
                        />
                      </div>
                      <span className="text-[10px] sm:text-[11px] font-mono-tabular text-zinc-500">
                        <span className="sm:hidden">{point.hour.slice(0, 2)}h</span>
                        <span className="hidden sm:inline">{point.hour}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 surface-card rounded-[24px] p-6 space-y-4">
              <h3 className="text-sm font-semibold">{t(lang, 'popularItems')}</h3>
              <div className="space-y-4">
                {analyticsStats.topDishes.map((dish) => {
                  const maxSold = Math.max(1, analyticsStats.topDishes[0]?.soldToday || 1);
                  const barPct = Math.round((dish.soldToday / maxSold) * 100);
                  return (
                    <div key={dish.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium truncate pr-3">{dish.name}</span>
                        <span className="font-mono-tabular text-zinc-500 shrink-0">
                          {dish.soldToday} sold · RM {(dish.soldToday * dish.price).toFixed(0)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] overflow-hidden">
                        <div
                          style={{ width: `${barPct}%` }}
                          className="h-full rounded-full bg-brand"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      <InvoiceReceiptModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
};
