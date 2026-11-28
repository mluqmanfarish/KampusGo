import React, { useState } from 'react';
import {
  Star,
  Phone,
  MessageSquare,
  CheckCircle2,
  Package,
  UtensilsCrossed,
  Send,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { getCampusNode } from '../data/campus';
import { t } from '../lib/i18n';
import { buildOrderInvoice, buildParcelInvoice, type InvoiceData } from '../lib/invoice';
import { CampusMap } from './CampusMap';
import { InvoiceReceiptModal } from './InvoiceReceiptModal';
import type { FoodOrder, Language, ParcelJob } from '../types';

interface UserTrackViewProps {
  lang: Language;
  orders: FoodOrder[];
  parcels: ParcelJob[];
  onRateOrder: (
    orderId: string,
    payload: { stars: number; tags: string[]; comment: string }
  ) => Promise<void>;
  onRateParcel: (
    parcelId: string,
    payload: { stars: number; tags: string[]; comment: string }
  ) => Promise<void>;
}

const RATING_TAGS = ['On Time', 'Hot & Fresh', 'Careful Handling', 'Friendly', 'Clear Updates'];

export const UserTrackView: React.FC<UserTrackViewProps> = ({
  lang,
  orders,
  parcels,
  onRateOrder,
  onRateParcel,
}) => {
  const [selectedType, setSelectedType] = useState<'order' | 'parcel'>('order');
  const [selectedId, setSelectedId] = useState<string>(orders[0]?.id || '');
  const [stars, setStars] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['On Time']);
  const [comment, setComment] = useState<string>('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState<{ from: string; text: string; time: string }[]>([
    {
      from: 'Courier',
      text: 'Just left pickup point, walking past Darul Al-Hikmah now.',
      time: 'Just now',
    },
  ]);

  const activeOrder = orders.find((o) => o.id === selectedId) || orders[0] || null;
  const activeParcel = parcels.find((p) => p.id === selectedId) || parcels[0] || null;
  const currentItem = selectedType === 'order' ? activeOrder : activeParcel;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
    );
  };

  const handleRatingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentItem) return;
    setSubmittingRating(true);
    try {
      if (selectedType === 'order' && activeOrder) {
        await onRateOrder(activeOrder.id, { stars, tags: selectedTags, comment });
      } else if (selectedType === 'parcel' && activeParcel) {
        await onRateParcel(activeParcel.id, { stars, tags: selectedTags, comment });
      }
      setComment('');
    } finally {
      setSubmittingRating(false);
    }
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setChatLog((prev) => [
      ...prev,
      {
        from: 'You',
        text: chatInput.trim(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setChatInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-brand-ink dark:text-brand-glow">Location Tracking</p>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            {t(lang, 'liveTracking')}
          </h1>
        </div>

        <div className="inline-flex p-1 rounded-full bg-zinc-200/70 dark:bg-[#1C1C1E] border border-black/5 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              setSelectedType('order');
              if (orders[0]) setSelectedId(orders[0].id);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
              selectedType === 'order'
                ? 'bg-white dark:bg-[#3A3A3C] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>Food ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedType('parcel');
              if (parcels[0]) setSelectedId(parcels[0].id);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
              selectedType === 'parcel'
                ? 'bg-white dark:bg-[#3A3A3C] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Parcels ({parcels.length})</span>
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {/* 1. Apple Live Activity Tracking Card (Dual-theme Light/Dark) */}
        {selectedType === 'order' && activeOrder && (
          <div className="surface-card rounded-[26px] p-5 sm:p-6 space-y-5 sm:space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Booking ID</p>
                <h2 className="text-xl sm:text-2xl font-bold font-mono-tabular mt-0.5 text-zinc-900 dark:text-white">
                  #{activeOrder.id}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveInvoice(buildOrderInvoice(activeOrder))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-brand/12 text-brand-ink dark:text-brand-glow text-xs font-semibold hover:bg-brand/20 active:scale-95 transition-all"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Invoice</span>
                </button>
                <div className="text-right">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Status</p>
                  <p className="text-sm font-semibold text-brand-ink dark:text-brand-glow mt-0.5">
                    {t(lang, `status_${activeOrder.status}`)}
                  </p>
                </div>
              </div>
            </div>

            {/* Checkpoint Progress */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2 items-center">
              {(['new', 'preparing', 'ready', 'en_route', 'delivered'] as const).map(
                (step, idx) => {
                  const orderIdx = [
                    'new',
                    'preparing',
                    'ready',
                    'en_route',
                    'delivered',
                  ].indexOf(activeOrder.status);
                  const done = orderIdx >= idx;
                  return (
                    <div key={step} className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        <span
                          className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full shrink-0 ${
                            done ? 'bg-brand' : 'bg-zinc-300 dark:bg-white/15'
                          }`}
                        />
                        <div
                          className={`h-[2px] flex-1 border-b-2 border-dotted ${
                            done ? 'border-brand' : 'border-zinc-300 dark:border-white/15'
                          }`}
                        />
                      </div>
                      <p className="text-[10px] sm:text-[11px] text-zinc-500 dark:text-zinc-400 capitalize truncate">
                        {step.replace('_', ' ')}
                      </p>
                    </div>
                  );
                }
              )}
            </div>

            {/* Origin -> Destination Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-black/8 dark:border-white/10 text-xs">
              <div>
                <p className="text-zinc-500 dark:text-zinc-400">From</p>
                <p className="font-semibold mt-1 text-zinc-900 dark:text-white">{activeOrder.cafeName}</p>
              </div>
              <div>
                <p className="text-zinc-500 dark:text-zinc-400">To</p>
                <p className="font-semibold mt-1 text-zinc-900 dark:text-white">
                  {getCampusNode(activeOrder.dropoffNodeId).shortName}
                </p>
              </div>
              <div>
                <p className="text-zinc-500 dark:text-zinc-400">Student</p>
                <p className="font-semibold mt-1 text-zinc-900 dark:text-white">{activeOrder.customerName}</p>
              </div>
              <div>
                <p className="text-zinc-500 dark:text-zinc-400">Order Cost</p>
                <p className="font-semibold font-mono-tabular mt-1 text-zinc-900 dark:text-white">
                  RM {activeOrder.total.toFixed(2)}
                </p>
              </div>
            </div>

            {/* Courier Row with Circular Call & Chat Actions */}
            {activeOrder.courierName && (
              <div className="pt-4 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-brand/15 text-brand-ink dark:text-brand-glow flex items-center justify-center font-bold text-sm">
                    {activeOrder.courierName
                      .split(' ')
                      .map((s) => s[0])
                      .join('')}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-white">{activeOrder.courierName}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {activeOrder.courierRatingScore?.toFixed(2) || '4.92'} · Courier
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setChatOpen((v) => !v)}
                    aria-label="Call courier"
                    className="w-11 h-11 rounded-full bg-brand-solid text-white flex items-center justify-center hover:bg-brand-hover transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatOpen((v) => !v)}
                    aria-label="Message courier"
                    className="w-11 h-11 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center hover:opacity-90 transition-opacity"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {chatOpen && (
              <div className="rounded-2xl bg-zinc-100/80 dark:bg-black/35 border border-black/8 dark:border-white/10 p-4 space-y-3">
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {chatLog.map((m, i) => (
                    <div key={i} className="text-xs flex items-baseline justify-between gap-2 text-zinc-800 dark:text-zinc-200">
                      <span>
                        <strong className="text-brand-ink dark:text-brand-glow">{m.from}:</strong> {m.text}
                      </span>
                      <span className="text-[10px] text-zinc-500 shrink-0">{m.time}</span>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendChat} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Send dorm access note..."
                    className="flex-1 min-h-[40px] px-3.5 py-2 rounded-full bg-white dark:bg-[#2C2C2E] border border-black/8 dark:border-white/10 text-xs text-zinc-900 dark:text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-2 rounded-full bg-brand-solid text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-brand-hover"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send
                  </button>
                </form>
              </div>
            )}

            {activeOrder.status === 'delivered' && !activeOrder.rating && (
              <form
                onSubmit={handleRatingSubmit}
                className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">{t(lang, 'rateCourier')}</h3>
                  <span className="text-xs text-zinc-400">{activeOrder.courierName}</span>
                </div>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button key={s} type="button" onClick={() => setStars(s)} className="p-1">
                      <Star
                        className={`w-6 h-6 ${
                          s <= stars ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {RATING_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                          active ? 'bg-brand-solid text-white' : 'bg-white/10 text-zinc-300'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share feedback..."
                    className="flex-1 min-h-[44px] px-4 py-2 rounded-full bg-[#2C2C2E] text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={submittingRating}
                    className="min-h-[44px] px-5 py-2.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover whitespace-nowrap"
                  >
                    {t(lang, 'submitRating')}
                  </button>
                </div>
              </form>
            )}

            {activeOrder.rating && (
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/30 p-3.5 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  Rated {activeOrder.courierName} {activeOrder.rating.stars}/5 stars
                </span>
                <span className="text-zinc-400">{activeOrder.rating.tags.join(' · ')}</span>
              </div>
            )}
          </div>
        )}

        {selectedType === 'parcel' && activeParcel && (
          <div className="rounded-[24px] bg-white dark:bg-[#1C1C1E] border border-black/6 dark:border-white/10 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs text-emerald-500 font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Safe Sender Verified · {activeParcel.carrier}
                </p>
                <h2 className="text-xl font-bold font-mono-tabular mt-1">
                  Order #{activeParcel.trackingCode}
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {activeParcel.lockerBay} → {activeParcel.dropoffLabel}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveInvoice(buildParcelInvoice(activeParcel))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-brand/12 text-brand-ink dark:text-brand-glow text-xs font-semibold hover:bg-brand/20 active:scale-95 transition-all"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Invoice</span>
                </button>
                <div className="text-right">
                  <span className="text-xs text-zinc-500">Courier Bounty</span>
                  <p className="text-lg font-bold text-brand-ink dark:text-brand-glow font-mono-tabular">
                    RM {activeParcel.bounty.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-2 border-t border-black/8 dark:border-white/10">
              <h3 className="text-xs font-semibold text-zinc-500">Trip Info</h3>
              {[
                {
                  label: `Arrived at ${activeParcel.lockerBay}`,
                  place: 'Main Campus Parcel Hub',
                  active: true,
                },
                {
                  label: 'Collected by Student Courier',
                  place: activeParcel.courierName || 'Awaiting courier scan',
                  active:
                    activeParcel.status === 'collected_hub' ||
                    activeParcel.status === 'en_route' ||
                    activeParcel.status === 'delivered',
                },
                {
                  label: 'Delivered to Dormitory',
                  place: activeParcel.dropoffLabel,
                  active: activeParcel.status === 'delivered',
                },
              ].map((step, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="flex flex-col items-center mt-1">
                    <span
                      className={`w-3.5 h-3.5 rounded-full border-2 ${
                        step.active
                          ? 'border-brand bg-brand/20'
                          : 'border-zinc-400 dark:border-zinc-600'
                      }`}
                    />
                    {idx < 2 && <div className="w-0.5 h-6 bg-zinc-200 dark:bg-white/12 mt-1" />}
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{step.label}</p>
                    <p className="text-xs text-zinc-500">{step.place}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. Campus Map Second */}
        {selectedType === 'order' && activeOrder && (
          <CampusMap
            originNodeId={activeOrder.cafeNodeId}
            destinationNodeId={activeOrder.dropoffNodeId}
            progressPct={activeOrder.progressPct}
            isLiveMoving={activeOrder.status === 'en_route'}
            title={`Location Tracking · #${activeOrder.id}`}
            heightClass="h-[210px] sm:h-[320px]"
          />
        )}

        {selectedType === 'parcel' && activeParcel && (
          <CampusMap
            originNodeId={activeParcel.pickupNodeId}
            destinationNodeId={activeParcel.dropoffNodeId}
            progressPct={activeParcel.progressPct}
            isLiveMoving={activeParcel.status === 'en_route'}
            title={`Parcel Tracking · #${activeParcel.trackingCode}`}
            heightClass="h-[210px] sm:h-[320px]"
          />
        )}

        {/* 3. Unified Apple HIG Order / Parcel List */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            {selectedType === 'order' ? 'Order List' : 'Parcel List'}
          </h3>
          <div className="surface-card rounded-[22px] divide-y divide-black/6 dark:divide-white/8 overflow-hidden">
            {selectedType === 'order'
              ? orders.map((o) => {
                  const active = activeOrder?.id === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setSelectedId(o.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 ${
                        active
                          ? 'bg-brand/10'
                          : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate text-zinc-900 dark:text-white">
                          {o.cafeName}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                          #{o.id} · {o.dropoffLabel}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-mono-tabular font-bold text-zinc-900 dark:text-white">
                          RM {o.total.toFixed(2)}
                        </p>
                        <p className="text-[11px] text-brand-ink dark:text-brand-glow font-medium mt-0.5">
                          {t(lang, `status_${o.status}`)}
                        </p>
                      </div>
                    </button>
                  );
                })
              : parcels.map((p) => {
                  const active = activeParcel?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 ${
                        active
                          ? 'bg-brand/10'
                          : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate text-zinc-900 dark:text-white">
                          {p.carrier} · {p.lockerBay}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                          #{p.trackingCode} · {p.dropoffLabel}
                        </p>
                      </div>
                      <span className="text-[11px] text-sky-500 font-medium shrink-0">
                        {t(lang, `status_${p.status}`)}
                      </span>
                    </button>
                  );
                })}
          </div>
        </div>
      </div>

      <InvoiceReceiptModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
};
