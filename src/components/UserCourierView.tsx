import React, { useState } from 'react';
import {
  Bike,
  Star,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { computeRouteDistanceMeters, findCampusPath, getCampusNode } from '../data/campus';
import { t } from '../lib/i18n';
import { CampusMap } from './CampusMap';
import type { CourierProfile, FoodOrder, Language, OrderStatus } from '../types';

interface UserCourierViewProps {
  lang: Language;
  orders: FoodOrder[];
  courierProfile: CourierProfile;
  onClaimOrder: (orderId: string) => Promise<void>;
  onAdvanceOrder: (orderId: string, status: OrderStatus) => Promise<void>;
}

export const UserCourierView: React.FC<UserCourierViewProps> = ({
  lang,
  orders,
  courierProfile,
  onClaimOrder,
  onAdvanceOrder,
}) => {
  const [selectedGigId, setSelectedGigId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const openGigs = orders.filter(
    (o) =>
      o.fulfillment === 'student_courier' &&
      !o.courierId &&
      (o.status === 'ready' || o.status === 'preparing' || o.status === 'new')
  );

  const myActiveGigs = orders.filter(
    (o) => o.courierId === courierProfile.id && o.status !== 'delivered' && o.status !== 'rejected'
  );

  const focusedGig =
    orders.find((o) => o.id === selectedGigId) || myActiveGigs[0] || openGigs[0] || null;

  const handleClaim = async (id: string) => {
    setBusyId(id);
    try {
      await onClaimOrder(id);
      setSelectedGigId(id);
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvance = async (id: string, status: OrderStatus) => {
    setBusyId(id);
    try {
      await onAdvanceOrder(id, status);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Apple HIG Courier Reputation Card */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 flex items-center gap-3.5">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-brand/15 text-brand-ink dark:text-brand-glow flex items-center justify-center font-semibold text-sm sm:text-base shrink-0">
            JV
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-semibold truncate">{courierProfile.name}</h1>
              <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Courier
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5 truncate">
              {courierProfile.major} · ID {courierProfile.studentId}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-black/6 dark:border-white/8">
          <div className="p-3.5 sm:p-4 border-b border-r sm:border-b-0 border-black/6 dark:border-white/8">
            <p className="text-[11px] sm:text-xs text-zinc-500">Reputation</p>
            <p className="text-base sm:text-lg font-semibold font-mono-tabular flex items-center gap-1 mt-0.5">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              {courierProfile.rating.toFixed(2)}
            </p>
          </div>
          <div className="p-3.5 sm:p-4 border-b sm:border-b-0 sm:border-r border-black/6 dark:border-white/8">
            <p className="text-[11px] sm:text-xs text-zinc-500">Drops</p>
            <p className="text-base sm:text-lg font-semibold font-mono-tabular mt-0.5">
              {courierProfile.totalDeliveries}
            </p>
          </div>
          <div className="p-3.5 sm:p-4 border-r border-black/6 dark:border-white/8">
            <p className="text-[11px] sm:text-xs text-zinc-500">On-Time</p>
            <p className="text-base sm:text-lg font-semibold text-emerald-500 font-mono-tabular mt-0.5">
              {courierProfile.onTimeRate.toFixed(1)}%
            </p>
          </div>
          <div className="p-3.5 sm:p-4">
            <p className="text-[11px] sm:text-xs text-zinc-500">Earnings</p>
            <p className="text-base sm:text-lg font-semibold text-brand-ink dark:text-brand-glow font-mono-tabular mt-0.5">
              RM {courierProfile.walletBalance.toFixed(2)}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {myActiveGigs.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-semibold">
                {t(lang, 'activeDelivery')} ({myActiveGigs.length})
              </h2>
              {myActiveGigs.map((order) => {
                const payout = order.deliveryFee + order.tip;
                const route = findCampusPath(order.cafeNodeId, order.dropoffNodeId);
                const dist = computeRouteDistanceMeters(route);
                return (
                  <div
                    key={order.id}
                    onClick={() => setSelectedGigId(order.id)}
                    className={`cursor-pointer rounded-2xl p-4 sm:p-5 transition-colors ${
                      focusedGig?.id === order.id
                        ? 'border border-brand bg-brand/8'
                        : 'surface-card'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-brand-ink dark:text-brand-glow font-medium inline-flex items-center gap-1.5">
                          <Bike className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-mono-tabular">#{order.id}</span>
                          <span>· {t(lang, `status_${order.status}`)}</span>
                        </p>
                        <h3 className="text-base font-semibold mt-1">
                          {order.cafeName} → {order.dropoffLabel}
                        </h3>
                        <p className="text-xs text-zinc-500 mt-1 font-mono-tabular">
                          {order.items.reduce((s, i) => s + i.quantity, 0)} items · {dist} m walk ·
                          For {order.customerName}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-lg font-semibold text-emerald-500 font-mono-tabular">
                          +RM {payout.toFixed(2)}
                        </span>
                        <span className="block text-[11px] text-zinc-500">
                          incl. RM {order.tip.toFixed(2)} tip
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-black/6 dark:border-white/8 flex flex-col sm:flex-row flex-wrap gap-2.5">
                      {order.status !== 'en_route' && (
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAdvance(order.id, 'en_route');
                          }}
                          className="w-full sm:w-auto min-h-11 px-4 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold justify-center inline-flex items-center"
                        >
                          Picked Up · Start Walk
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAdvance(order.id, 'delivered');
                        }}
                        className="w-full sm:w-auto min-h-11 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Complete Dorm Drop-Off</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">
                {t(lang, 'openFoodGigs')} ({openGigs.length})
              </h2>
              <span className="text-xs text-zinc-500">Earn between classes</span>
            </div>

            {openGigs.length === 0 ? (
              <div className="surface-card rounded-2xl p-8 text-center text-sm text-zinc-500">
                All student food orders are currently claimed.
              </div>
            ) : (
              openGigs.map((order) => {
                const payout = order.deliveryFee + order.tip;
                const route = findCampusPath(order.cafeNodeId, order.dropoffNodeId);
                const dist = computeRouteDistanceMeters(route);
                const dropNode = getCampusNode(order.dropoffNodeId);
                return (
                  <div
                    key={order.id}
                    onClick={() => setSelectedGigId(order.id)}
                    className={`cursor-pointer rounded-2xl p-4 sm:p-5 transition-colors ${
                      focusedGig?.id === order.id
                        ? 'border border-brand bg-brand/8'
                        : 'surface-card'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs text-zinc-500 font-mono-tabular">
                          #{order.id} · {t(lang, `status_${order.status}`)} · {dist} m
                        </p>
                        <h3 className="text-base font-semibold flex items-center gap-2 flex-wrap">
                          <span>{order.cafeName}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
                          <span>{dropNode.shortName}</span>
                        </h3>
                        <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-brand dark:text-brand-glow shrink-0" />
                          <span className="truncate">{order.dropoffLabel}</span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3.5 pt-3 sm:pt-0 border-t sm:border-t-0 border-black/5 dark:border-white/8 shrink-0">
                        <div className="sm:text-right">
                          <p className="text-lg font-semibold text-emerald-500 font-mono-tabular">
                            RM {payout.toFixed(2)}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            RM {order.deliveryFee.toFixed(2)} + RM {order.tip.toFixed(2)} tip
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClaim(order.id);
                          }}
                          className="min-h-11 px-4 py-2.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover whitespace-nowrap"
                        >
                          {t(lang, 'claimGig')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <CampusMap
            originNodeId={focusedGig?.cafeNodeId}
            destinationNodeId={focusedGig?.dropoffNodeId}
            progressPct={focusedGig?.progressPct || 0}
            isLiveMoving={focusedGig?.status === 'en_route'}
            title={
              focusedGig
                ? `Route #${focusedGig.id}: ${focusedGig.cafeName}`
                : 'Select a gig to preview route'
            }
            heightClass="h-[240px] sm:h-[300px]"
          />

          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Recent Student Reviews</h3>
              <span className="text-xs text-zinc-500 font-mono-tabular">
                {courierProfile.recentReviews.length} verified
              </span>
            </div>
            <div className="space-y-3 divide-y divide-black/5 dark:divide-white/8">
              {courierProfile.recentReviews.slice(0, 4).map((rev) => (
                <div key={rev.id} className="pt-3 first:pt-0">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{rev.author}</span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      {rev.stars}.0
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1 leading-relaxed">“{rev.comment}”</p>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    {rev.tags.join(' · ')} {rev.tags.length > 0 ? '·' : ''} {rev.date}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
