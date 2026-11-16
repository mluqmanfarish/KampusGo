import React, { useMemo, useState } from 'react';
import { Ticket, CheckCircle2, ArrowRight, Search, X } from 'lucide-react';
import { t } from '../lib/i18n';
import type { Cafe, Language, Voucher } from '../types';

interface UserVouchersViewProps {
  lang: Language;
  vouchers: Voucher[];
  cafes: Cafe[];
  selectedVoucherCode: string | null;
  onSelectVoucherCode: (code: string | null) => void;
  onClaimVoucher: (voucherId: string) => Promise<void>;
  onUseVoucherInOrder: (voucher: Voucher) => void;
}

type VoucherStatusFilter = 'all' | 'available' | 'wallet' | 'used';

function formatDiscountHeadline(voucher: Voucher): string {
  if (voucher.discountType === 'free_delivery') return 'FREE DELIVERY';
  if (voucher.discountType === 'percent') return `${voucher.value}% OFF`;
  return `RM ${voucher.value.toFixed(2)} OFF`;
}

export const UserVouchersView: React.FC<UserVouchersViewProps> = ({
  lang,
  vouchers,
  cafes,
  selectedVoucherCode,
  onSelectVoucherCode,
  onClaimVoucher,
  onUseVoucherInOrder,
}) => {
  const [statusFilter, setStatusFilter] = useState<VoucherStatusFilter>('all');
  const [cafeFilter, setCafeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const availableCount = vouchers.filter((v) => !v.claimed && !v.used).length;
    const walletCount = vouchers.filter((v) => v.claimed && !v.used).length;
    const usedCount = vouchers.filter((v) => v.used).length;
    return { availableCount, walletCount, usedCount };
  }, [vouchers]);

  const filteredVouchers = useMemo(() => {
    return vouchers.filter((v) => {
      if (statusFilter === 'available' && (v.claimed || v.used)) return false;
      if (statusFilter === 'wallet' && (!v.claimed || v.used)) return false;
      if (statusFilter === 'used' && !v.used) return false;

      if (cafeFilter === 'campus' && v.cafeId) return false;
      if (cafeFilter !== 'all' && cafeFilter !== 'campus' && v.cafeId !== cafeFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          v.code.toLowerCase().includes(q) ||
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [vouchers, statusFilter, cafeFilter, searchQuery]);

  const handleClaim = async (voucher: Voucher) => {
    setClaimingId(voucher.id);
    try {
      await onClaimVoucher(voucher.id);
      onSelectVoucherCode(voucher.code);
      setPromoFeedback({
        type: 'success',
        text: `${voucher.code} claimed and selected for your next checkout.`,
      });
    } finally {
      setClaimingId(null);
    }
  };

  const handlePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoCodeInput.trim().toUpperCase();
    if (!code) return;

    const match = vouchers.find((v) => v.code.toUpperCase() === code);
    if (!match) {
      setPromoFeedback({
        type: 'error',
        text: `Promo code "${code}" is invalid or expired.`,
      });
      return;
    }
    if (match.used) {
      setPromoFeedback({
        type: 'error',
        text: `Promo code "${code}" has already been redeemed.`,
      });
      return;
    }
    if (!match.claimed) {
      setClaimingId(match.id);
      try {
        await onClaimVoucher(match.id);
      } finally {
        setClaimingId(null);
      }
    }
    onSelectVoucherCode(match.code);
    setPromoCodeInput('');
    setPromoFeedback({
      type: 'success',
      text: `${match.code} (${formatDiscountHeadline(match)}) is now active in your bag.`,
    });
  };

  return (
    <div className="space-y-7">
      {/* Page Header & Promo Code Bar */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-orange-500 flex items-center gap-1.5">
            <Ticket className="w-3.5 h-3.5" />
            <span>CFS IIUM Gambang Student Deals</span>
          </p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-900 dark:text-white mt-1">
            {t(lang, 'vouchersTitle')}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Claim campus promos, enter promo codes, and apply discounts directly at checkout.
          </p>
        </div>

        <form onSubmit={handlePromoSubmit} className="flex gap-2 w-full lg:w-[420px]">
          <input
            type="text"
            value={promoCodeInput}
            onChange={(e) => setPromoCodeInput(e.target.value)}
            placeholder="Enter promo code (e.g. CFSFREE, RBSBPANAS)"
            aria-label="Enter campus promo code"
            className="flex-1 min-h-[46px] px-4 py-2.5 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/8 dark:border-white/10 text-sm font-mono-tabular uppercase placeholder:normal-case text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-orange-500"
          />
          <button
            type="submit"
            className="min-h-[46px] px-5 py-2.5 rounded-full bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            Redeem
          </button>
        </form>
      </section>

      {promoFeedback && (
        <div
          className={`rounded-[20px] border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 ${
            promoFeedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
          }`}
        >
          <span>{promoFeedback.text}</span>
          <button
            type="button"
            onClick={() => setPromoFeedback(null)}
            aria-label="Dismiss promo feedback"
            className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 3-Card Summary Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[22px] border border-black/6 dark:border-white/10 bg-white dark:bg-[#1C1C1E] p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Available to Claim</p>
          <p className="text-2xl font-bold font-mono-tabular mt-1">{stats.availableCount}</p>
        </div>
        <div className="rounded-[22px] border border-black/6 dark:border-white/10 bg-white dark:bg-[#1C1C1E] p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Ready in Wallet</p>
          <p className="text-2xl font-bold text-orange-500 font-mono-tabular mt-1">
            {stats.walletCount}
          </p>
        </div>
        <div className="rounded-[22px] border border-black/6 dark:border-white/10 bg-white dark:bg-[#1C1C1E] p-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Active in Bag</p>
            <p className="text-2xl font-bold text-emerald-500 font-mono-tabular mt-1 truncate">
              {selectedVoucherCode || 'None'}
            </p>
          </div>
          {selectedVoucherCode && (
            <button
              type="button"
              onClick={() => onSelectVoucherCode(null)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/15 shrink-0"
            >
              Clear
            </button>
          )}
        </div>
      </section>

      {/* Filter Toolbar: Status Segments, Cafe Scope & Search */}
      <section className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="overflow-x-auto pb-1 md:pb-0">
            <div className="inline-flex p-1 rounded-full bg-zinc-200/75 dark:bg-[#1C1C1E] border border-black/5 dark:border-white/10">
              {(
                [
                  { id: 'all', label: `All (${vouchers.length})` },
                  { id: 'available', label: `Available (${stats.availableCount})` },
                  { id: 'wallet', label: `My Wallet (${stats.walletCount})` },
                  { id: 'used', label: `Redeemed (${stats.usedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3.5 min-h-[38px] rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                    statusFilter === tab.id
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search voucher code or cafe..."
              aria-label="Search vouchers"
              className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/8 dark:border-white/10 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        {/* Cafe Scope Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Scopes' },
            { id: 'campus', label: 'All-Campus' },
            ...cafes.map((c) => ({ id: c.id, label: c.name })),
          ].map((scope) => {
            const active = cafeFilter === scope.id;
            return (
              <button
                key={scope.id}
                type="button"
                onClick={() => setCafeFilter(scope.id)}
                className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-[#F5E6C8] text-zinc-900 shadow-xs'
                    : 'bg-white dark:bg-[#1C1C1E] text-zinc-700 dark:text-zinc-300 border border-black/8 dark:border-white/10 hover:border-orange-500/40'
                }`}
              >
                {scope.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Voucher Tickets Grid */}
      <section>
        {filteredVouchers.length === 0 ? (
          <div className="rounded-[24px] border border-black/6 dark:border-white/10 bg-white dark:bg-[#1C1C1E] p-12 text-center space-y-2">
            <p className="text-sm text-zinc-500">No vouchers match the selected filters.</p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setCafeFilter('all');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-orange-500 hover:underline"
            >
              Reset voucher filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {filteredVouchers.map((voucher) => {
              const isSelected = selectedVoucherCode?.toUpperCase() === voucher.code.toUpperCase();
              const targetCafe = voucher.cafeId
                ? cafes.find((c) => c.id === voucher.cafeId)
                : null;

              return (
                <article
                  key={voucher.id}
                  className={`rounded-[24px] border p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isSelected
                      ? 'border-orange-500 bg-orange-500/8'
                      : 'border-black/6 dark:border-white/10 bg-white dark:bg-[#1C1C1E]'
                  } ${voucher.used ? 'opacity-60' : ''}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono-tabular font-semibold text-orange-500 tracking-wide">
                          {voucher.code}
                        </p>
                        <p className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white mt-0.5 font-mono-tabular">
                          {formatDiscountHeadline(voucher)}
                        </p>
                      </div>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400 text-right">
                        {targetCafe ? targetCafe.name : 'All Cafes'}
                      </span>
                    </div>

                    <div className="pt-3 border-t border-dashed border-black/10 dark:border-white/12 space-y-1">
                      <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                        {voucher.title}
                      </h2>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {voucher.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular">
                      <span>Min spend RM {voucher.minSpend.toFixed(2)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate font-sans">{voucher.expiresLabel}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-2">
                    {voucher.used ? (
                      <div className="w-full min-h-[44px] rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-zinc-500 text-xs font-semibold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Redeemed</span>
                      </div>
                    ) : !voucher.claimed ? (
                      <button
                        type="button"
                        disabled={claimingId === voucher.id}
                        onClick={() => handleClaim(voucher)}
                        className="w-full min-h-[44px] px-4 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 active:scale-95 transition-all"
                      >
                        {claimingId === voucher.id ? 'Claiming...' : t(lang, 'claimVoucher')}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectVoucherCode(isSelected ? null : voucher.code)}
                          className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-full text-xs font-semibold active:scale-95 transition-all ${
                            isSelected
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-zinc-100 dark:bg-[#2C2C2E] text-zinc-900 dark:text-white hover:bg-zinc-200 dark:hover:bg-white/15'
                          }`}
                        >
                          {isSelected ? `${t(lang, 'appliedVoucher')} ✓` : t(lang, 'applyVoucher')}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUseVoucherInOrder(voucher)}
                          className="min-h-[44px] px-4 py-2.5 rounded-full bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <span>Order Now</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
