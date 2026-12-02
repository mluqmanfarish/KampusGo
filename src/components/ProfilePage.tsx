import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Check,
  Clock,
  Edit3,
  FileText,
  MapPin,
  Plus,
  QrCode,
  Settings,
  ShieldCheck,
  Star,
  Ticket,
  Wallet,
} from 'lucide-react';
import { CAMPUS_NODES } from '../data/campus';
import { t } from '../lib/i18n';
import {
  buildOrderInvoice,
  buildParcelInvoice,
  buildTransactionInvoice,
  type InvoiceData,
} from '../lib/invoice';
import { InvoiceReceiptModal } from './InvoiceReceiptModal';
import { KampusGoAppIcon } from './KampusGoBrand';
import { TransactionVerifier } from './TransactionVerifier';
import type { AppMode, Language, StoreState } from '../types';

interface ProfilePageProps {
  lang: Language;
  mode: AppMode;
  store: StoreState;
  unreadCount: number;
  onTopUpWallet: (amount: number) => Promise<void>;
  onOpenNotifications: () => void;
  onOpenSettings: () => void;
  onOpenVouchers?: () => void;
}

const PROFILE_PREFS_KEY = 'kampusgo_profile_prefs_v1';

interface LocalProfilePrefs {
  displayName: string;
  mahallahId: string;
}

function loadLocalProfilePrefs(fallbackName: string): LocalProfilePrefs {
  if (typeof window === 'undefined') {
    return { displayName: fallbackName, mahallahId: 'mahallah-zahrawi' };
  }
  try {
    const raw = window.localStorage.getItem(PROFILE_PREFS_KEY);
    if (!raw) return { displayName: fallbackName, mahallahId: 'mahallah-zahrawi' };
    const parsed = JSON.parse(raw) as Partial<LocalProfilePrefs>;
    return {
      displayName: parsed.displayName?.trim() || fallbackName,
      mahallahId: parsed.mahallahId || 'mahallah-zahrawi',
    };
  } catch {
    return { displayName: fallbackName, mahallahId: 'mahallah-zahrawi' };
  }
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  lang,
  mode,
  store,
  unreadCount,
  onTopUpWallet,
  onOpenNotifications,
  onOpenSettings,
  onOpenVouchers,
}) => {
  const [prefs, setPrefs] = useState<LocalProfilePrefs>(() =>
    loadLocalProfilePrefs(store.courierProfile.name)
  );
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(prefs.displayName);
  const [draftMahallah, setDraftMahallah] = useState(prefs.mahallahId);
  const [toppingUp, setToppingUp] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);
  const [showVerifier, setShowVerifier] = useState(false);

  const dormNodes = useMemo(
    () => CAMPUS_NODES.filter((n) => n.type === 'dorm'),
    []
  );
  const currentDorm =
    dormNodes.find((n) => n.id === prefs.mahallahId) || dormNodes[0];

  const recentReceiptEntries = useMemo(() => {
    const entries: {
      id: string;
      title: string;
      subtitle: string;
      amountLabel: string;
      positive?: boolean;
      invoice: InvoiceData;
      sortTime: number;
    }[] = [];

    for (const order of store.orders.slice(0, 6)) {
      const cafe = store.cafes.find((c) => c.id === order.cafeId);
      entries.push({
        id: `ord-${order.id}`,
        title: `${order.cafeName} · ${order.items.length} item${
          order.items.length === 1 ? '' : 's'
        }`,
        subtitle: `Order ${order.id} · ${order.customerName}`,
        amountLabel: `RM ${order.total.toFixed(2)}`,
        invoice: buildOrderInvoice(order, cafe),
        sortTime: new Date(order.createdAt).getTime() || 0,
      });
    }

    for (const tx of store.transactions.slice(0, 6)) {
      const cafe = store.cafes.find((c) => c.id === tx.cafeId);
      entries.push({
        id: `tx-${tx.id}`,
        title: tx.title,
        subtitle: `TX ${tx.id} · ${tx.status}`,
        amountLabel: `${tx.amount >= 0 ? '+' : '-'}RM ${Math.abs(tx.amount).toFixed(2)}`,
        positive: tx.amount >= 0,
        invoice: buildTransactionInvoice(tx, cafe),
        sortTime: new Date(tx.timestamp).getTime() || 0,
      });
    }

    for (const parcel of store.parcels.slice(0, 4)) {
      entries.push({
        id: `prc-${parcel.id}`,
        title: `${parcel.carrier} · ${parcel.lockerBay}`,
        subtitle: `Parcel ${parcel.trackingCode} · ${parcel.dropoffLabel}`,
        amountLabel: `RM ${parcel.bounty.toFixed(2)}`,
        invoice: buildParcelInvoice(parcel),
        sortTime: new Date(parcel.createdAt).getTime() || 0,
      });
    }

    return entries.sort((a, b) => b.sortTime - a.sortTime).slice(0, 8);
  }, [store.cafes, store.orders, store.parcels, store.transactions]);

  const handleSavePrefs = (e: React.FormEvent) => {
    e.preventDefault();
    const next: LocalProfilePrefs = {
      displayName: draftName.trim() || store.courierProfile.name,
      mahallahId: draftMahallah,
    };
    setPrefs(next);
    try {
      window.localStorage.setItem(PROFILE_PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
    setEditing(false);
  };

  const handleTopUp = async () => {
    setToppingUp(true);
    try {
      await onTopUpWallet(25);
    } finally {
      setToppingUp(false);
    }
  };

  const initials = prefs.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <KampusGoAppIcon className="w-10 h-10 rounded-xl shadow-xs shrink-0" />
          <div>
            <p className="text-xs font-medium text-brand-ink dark:text-brand-glow">
              CFS IIUM Gambang
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
              {t(lang, 'profileTitle')}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full surface-card text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:border-brand/40 transition-colors"
          >
            <Bell className="w-4 h-4 text-brand dark:text-brand-glow" />
            <span>{t(lang, 'notifications')}</span>
            {unreadCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-brand-solid text-white text-[10px] font-semibold font-mono-tabular flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full surface-card text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:border-brand/40 transition-colors"
          >
            <Settings className="w-4 h-4" />
            <span>{t(lang, 'navSettings')}</span>
          </button>
        </div>
      </div>

      {/* Identity & Wallet Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <section className="md:col-span-7 surface-card rounded-[24px] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-brand-solid text-white font-semibold text-lg flex items-center justify-center shrink-0">
                {initials || 'KG'}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-zinc-900 dark:text-white truncate">
                    {prefs.displayName}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Verified Campus ID</span>
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular mt-0.5">
                  {store.courierProfile.studentId} · {store.courierProfile.major}
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-brand dark:text-brand-glow shrink-0" />
                  <span>{currentDorm?.name || 'Mahallah Zahrawi'}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setDraftName(prefs.displayName);
                setDraftMahallah(prefs.mahallahId);
                setEditing((v) => !v);
              }}
              aria-label="Edit campus profile"
              className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-white/[0.07] flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/15 shrink-0"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          </div>

          {editing && (
            <form
              onSubmit={handleSavePrefs}
              className="pt-3 border-t border-black/6 dark:border-white/8 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-white/[0.06] text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                    Default Drop-off Mahallah
                  </label>
                  <select
                    value={draftMahallah}
                    onChange={(e) => setDraftMahallah(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-white/[0.06] text-sm focus:outline-none"
                  >
                    {dormNodes.map((dorm) => (
                      <option key={dorm.id} value={dorm.id} className="bg-white dark:bg-[#1C1C1E]">
                        {dorm.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </form>
          )}

          {/* Single Stat Strip */}
          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-black/6 dark:border-white/8">
            <div>
              <p className="text-[11px] text-zinc-500">Courier Rating</p>
              <p className="text-base font-semibold font-mono-tabular flex items-center gap-1 mt-0.5">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                {store.courierProfile.rating.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Deliveries</p>
              <p className="text-base font-semibold font-mono-tabular flex items-center gap-1 mt-0.5">
                <Award className="w-3.5 h-3.5 text-brand dark:text-brand-glow" />
                {store.courierProfile.totalDeliveries}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">On-Time Rate</p>
              <p className="text-base font-semibold font-mono-tabular flex items-center gap-1 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-emerald-500" />
                {store.courierProfile.onTimeRate}%
              </p>
            </div>
          </div>
        </section>

        {/* Campus Wallet Card */}
        <section className="md:col-span-5 surface-card rounded-[24px] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Wallet className="w-4 h-4 text-brand dark:text-brand-glow" />
              <span>Campus Wallet</span>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-brand/12 text-brand-ink dark:text-brand-glow">
              {mode === 'user' ? t(lang, 'userMode') : t(lang, 'cafeMode')}
            </span>
          </div>

          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Available Student Balance</p>
            <p className="text-3xl font-semibold font-mono-tabular text-zinc-900 dark:text-white mt-1">
              RM {store.studentWalletBalance.toFixed(2)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-mono-tabular">
              Courier earnings: RM {store.courierProfile.walletBalance.toFixed(2)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={toppingUp}
              onClick={() => void handleTopUp()}
              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{toppingUp ? 'Adding RM 25' : 'Top Up RM 25'}</span>
            </button>

            {mode === 'user' && onOpenVouchers && (
              <button
                type="button"
                onClick={onOpenVouchers}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-zinc-100 dark:bg-white/[0.08] text-zinc-800 dark:text-zinc-100 text-xs font-semibold hover:bg-zinc-200 dark:hover:bg-white/15"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>Vouchers</span>
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Quick Inline QR Verifier Toggle */}
      <section className="surface-card rounded-[24px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-4.5 h-4.5 text-brand dark:text-brand-glow" />
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
                Receipt &amp; Invoice Verification
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Verify downloaded PNG invoices or scan another student&apos;s KampusGo QR
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowVerifier((v) => !v)}
            className="px-4 py-2 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90"
          >
            {showVerifier ? 'Hide Verifier' : 'Verify QR / TX'}
          </button>
        </div>

        {showVerifier && (
          <div className="pt-3 border-t border-black/6 dark:border-white/8">
            <TransactionVerifier store={store} />
          </div>
        )}
      </section>

      {/* Recent Transactions & Official Receipts */}
      <section className="surface-card rounded-[24px] overflow-hidden">
        <div className="px-5 py-4 border-b border-black/6 dark:border-white/8 flex items-center justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
              Recent Receipts &amp; Ledger
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Open multi-page PDF or PNG invoices for any order, parcel, or wallet transfer
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-zinc-500">
            {recentReceiptEntries.length} items
          </span>
        </div>

        <div className="divide-y divide-black/5 dark:divide-white/6">
          {recentReceiptEntries.map((entry) => (
            <div
              key={entry.id}
              className="px-5 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                  {entry.title}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular truncate">
                  {entry.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`text-sm font-semibold font-mono-tabular ${
                    entry.positive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-zinc-800 dark:text-zinc-100'
                  }`}
                >
                  {entry.amountLabel}
                </span>

                <button
                  type="button"
                  onClick={() => setActiveInvoice(entry.invoice)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-brand/12 text-brand-ink dark:text-brand-glow text-xs font-semibold hover:bg-brand/20 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Invoice</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <InvoiceReceiptModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
};
