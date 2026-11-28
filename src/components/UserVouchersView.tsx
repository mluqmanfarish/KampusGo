import React, { useMemo, useState } from 'react';
import { Ticket, CheckCircle2, Check, ArrowRight, Search, X } from 'lucide-react';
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
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header & Promo Code Bar */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-brand-ink dark:text-brand-glow flex items-center gap-1.5">
            <Ticket className="w-3.5 h-3.5" />
            <span>CFS IIUM Gambang Deals</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white mt-0.5">
            {t(lang, 'vouchersTitle')}
          </h1>
        </div>

        <form onSubmit={handlePromoSubmit} className="flex gap-2 w-full lg:w-[420px]">
          <input
            type="text"
            value={promoCodeInput}
            onChange={(e) => setPromoCodeInput(e.target.value)}
            placeholder="Promo code (e.g. CFSFREE)"
            aria-label="Enter campus promo code"
            className="flex-1 min-h-11 px-4 py-2.5 rounded-full bg-white dark:bg-[#13181C] border border-black/8 dark:border-white/10 text-sm font-mono-tabular uppercase placeholder:normal-case text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-brand"
          />
          <button
            type="submit"
            className="min-h-11 px-5 py-2.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover transition-colors whitespace-nowrap shrink-0"
          >
            Redeem
          </button>
        </form>
      </section>

      {promoFeedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 ${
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

      {/* Compact 3-Column Summary Strip */}
      <section className="surface-card rounded-2xl grid grid-cols-3 divide-x divide-black/6 dark:divide-white/8 overflow-hidden">
        <div className="p-3.5 sm:p-5">
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">Available</p>
          <p className="text-lg sm:text-2xl font-semibold font-mono-tabular mt-0.5">{stats.availableCount}</p>
        </div>
        <div className="p-3.5 sm:p-5">
          <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">In Wallet</p>
          <p className="text-lg sm:text-2xl font-semibold text-brand-ink dark:text-brand-glow font-mono-tabular mt-0.5">
            {stats.walletCount}
          </p>
        </div>
        <div className="p-3.5 sm:p-5 flex items-center justify-between gap-1.5 min-w-0">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">Active</p>
            <p className="text-sm sm:text-xl font-semibold text-emerald-500 font-mono-tabular mt-1 truncate">
              {selectedVoucherCode || 'None'}
            </p>
          </div>
          {selectedVoucherCode && (
            <button
              type="button"
              onClick={() => onSelectVoucherCode(null)}
              aria-label="Clear active voucher"
              className="w-7 h-7 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 rounded-full bg-zinc-100 dark:bg-[#242428] text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center justify-center shrink-0"
            >
              <X className="w-3.5 h-3.5 sm:hidden" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </section>

      {/* Filter Toolbar: Status Segments, Cafe Scope & Search */}
      <section className="space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="inline-flex p-1 rounded-full bg-slate-200/75 dark:bg-[#11171B] border border-black/5 dark:border-white/10">
              {(
                [
                  { id: 'all', label: `All (${vouchers.length})` },
                  { id: 'available', label: `Available (${stats.availableCount})` },
                  { id: 'wallet', label: `Wallet (${stats.walletCount})` },
                  { id: 'used', label: `Used (${stats.usedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3.5 min-h-9 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-brand-solid text-white shadow-xs'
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
              placeholder="Search voucher code"
              aria-label="Search vouchers"
              className="w-full min-h-10 pl-10 pr-4 py-2 rounded-full bg-white dark:bg-[#13181C] border border-black/8 dark:border-white/10 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        {/* Cafe Scope Filter */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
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
                className={`min-h-10 px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                    : 'bg-white dark:bg-[#11171B] text-zinc-700 dark:text-zinc-300 border border-black/8 dark:border-white/10 hover:border-brand/40'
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
          <div className="surface-card rounded-2xl p-12 text-center space-y-2">
            <p className="text-sm text-zinc-500">No vouchers match the selected filters.</p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setCafeFilter('all');
                setSearchQuery('');
              }}
              className="text-xs font-semibold text-brand-ink dark:text-brand-glow hover:underline"
            >
              Reset voucher filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
            {filteredVouchers.map((voucher) => {
              const isSelected = selectedVoucherCode?.toUpperCase() === voucher.code.toUpperCase();
              const targetCafe = voucher.cafeId
                ? cafes.find((c) => c.id === voucher.cafeId)
                : null;

              return (
                <article
                  key={voucher.id}
                  className={`rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isSelected
                      ? 'border border-brand bg-brand/8'
                      : 'surface-card'
                  } ${voucher.used ? 'opacity-60' : ''}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono-tabular font-semibold text-brand-ink dark:text-brand-glow tracking-wide">
                          {voucher.code}
                        </p>
                        <p className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white mt-0.5 font-mono-tabular">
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
                      <div className="w-full min-h-11 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-zinc-500 text-xs font-semibold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Redeemed</span>
                      </div>
                    ) : !voucher.claimed ? (
                      <button
                        type="button"
                        disabled={claimingId === voucher.id}
                        onClick={() => handleClaim(voucher)}
                        className="w-full min-h-11 px-4 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-colors"
                      >
                        {claimingId === voucher.id ? 'Claiming' : t(lang, 'claimVoucher')}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectVoucherCode(isSelected ? null : voucher.code)}
                          className={`flex-1 min-h-11 px-4 py-2.5 rounded-full text-xs font-semibold active:scale-[0.98] transition-colors inline-flex items-center justify-center gap-1.5 ${
                            isSelected
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-zinc-100 dark:bg-[#2C2C2E] text-zinc-900 dark:text-white hover:bg-zinc-200 dark:hover:bg-white/15'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                          <span>{isSelected ? t(lang, 'appliedVoucher') : t(lang, 'applyVoucher')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onUseVoucherInOrder(voucher)}
                          className="min-h-11 px-4 py-2.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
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
