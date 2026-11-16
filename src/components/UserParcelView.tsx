import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  PlusCircle,
  Truck,
  ArrowRight,
  Package,
} from 'lucide-react';
import { CAMPUS_NODES, computeRouteDistanceMeters, findCampusPath, getCampusNode } from '../data/campus';
import { IMAGE_MAP } from '../lib/images';
import { t } from '../lib/i18n';
import { CampusMap } from './CampusMap';
import type { Language, ParcelJob, ParcelStatus } from '../types';

interface UserParcelViewProps {
  lang: Language;
  parcels: ParcelJob[];
  courierId: string;
  onRequestParcel: (payload: Partial<ParcelJob>) => Promise<void>;
  onClaimParcel: (parcelId: string) => Promise<void>;
  onUpdateParcelStatus: (parcelId: string, status: ParcelStatus) => Promise<void>;
}

export const UserParcelView: React.FC<UserParcelViewProps> = ({
  lang,
  parcels,
  courierId,
  onRequestParcel,
  onClaimParcel,
  onUpdateParcelStatus,
}) => {
  const [subMode, setSubMode] = useState<'courier' | 'request'>('courier');
  const [focusedParcelId, setFocusedParcelId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [trackingCode, setTrackingCode] = useState('AMZ-99412Q');
  const [lockerBay, setLockerBay] = useState('Hub Locker Bay A-18');
  const [carrier, setCarrier] = useState<ParcelJob['carrier']>('Amazon Hub');
  const [size, setSize] = useState<ParcelJob['size']>('Medium Crate');
  const [weightKg, setWeightKg] = useState(2.0);
  const [dropoffNodeId, setDropoffNodeId] = useState('mahallah-zahrawi');
  const [roomLabel, setRoomLabel] = useState('Lobby Desk');
  const [bounty, setBounty] = useState(4.0);
  const [submitting, setSubmitting] = useState(false);

  const openParcels = parcels.filter((p) => p.status === 'pending_pickup' && !p.courierId);
  const myParcels = parcels.filter(
    (p) => p.courierId === courierId && p.status !== 'delivered'
  );
  const focusedParcel =
    parcels.find((p) => p.id === focusedParcelId) || myParcels[0] || openParcels[0] || parcels[0];

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const node = getCampusNode(dropoffNodeId);
      await onRequestParcel({
        trackingCode,
        lockerBay,
        carrier,
        size,
        weightKg,
        dropoffNodeId,
        dropoffLabel: `${node.name}${roomLabel ? ` · ${roomLabel}` : ''}`,
        bounty,
        requesterName: 'Sufi',
      });
      setSubMode('courier');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-7">
      <div>
        <p className="text-xs font-medium text-sky-400">CFS IIUM Gambang Campus Logistics</p>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight mt-0.5">
          {t(lang, 'parcelHubTitle')}
        </h1>
      </div>

      {/* Two Quick-Action Cards (inspired by image_de95f859 left screen) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setSubMode('courier')}
          className={`rounded-[22px] p-5 border text-left flex items-center justify-between gap-4 transition-all active:scale-[0.98] ${
            subMode === 'courier'
              ? 'border-orange-500 bg-orange-500/10'
              : 'border-black/6 dark:border-white/10 bg-white dark:bg-[#1C1C1E]'
          }`}
        >
          <div>
            <p className="text-base font-bold">Be a Parcel Pickup</p>
            <p className="text-xs text-zinc-500 mt-1">
              {openParcels.length} packages waiting at Parcel Hub
            </p>
          </div>
          <img
            src={IMAGE_MAP.parcel}
            alt="Be a Parcel Pickup"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-2xl object-cover shrink-0"
          />
        </button>

        <button
          type="button"
          onClick={() => setSubMode('request')}
          className={`rounded-[22px] p-5 border text-left flex items-center justify-between gap-4 transition-all active:scale-[0.98] ${
            subMode === 'request'
              ? 'border-orange-500 bg-orange-500/10'
              : 'border-black/6 dark:border-white/10 bg-white dark:bg-[#1C1C1E]'
          }`}
        >
          <div>
            <p className="text-base font-bold">{t(lang, 'requestParcel')}</p>
            <p className="text-xs text-zinc-500 mt-1">
              Send a student courier to fetch your locker parcel
            </p>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center shrink-0">
            <Package className="w-7 h-7" />
          </div>
        </button>
      </div>

      {subMode === 'request' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateRequest}
            className="lg:col-span-6 rounded-[24px] border border-black/6 dark:border-white/10 bg-white dark:bg-[#1C1C1E] p-4 sm:p-6 space-y-4"
          >
            <h2 className="text-base font-bold">Post Parcel Hub Pickup Request</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="Tracking Code"
                className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm font-mono-tabular"
              />
              <input
                type="text"
                required
                value={lockerBay}
                onChange={(e) => setLockerBay(e.target.value)}
                placeholder="Locker Bay"
                className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={carrier}
                onChange={(e) => setCarrier(e.target.value as ParcelJob['carrier'])}
                className="min-h-[44px] px-3 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-xs"
              >
                <option>Amazon Hub</option>
                <option>DHL Express</option>
                <option>FedEx Campus</option>
                <option>University Post</option>
              </select>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value as ParcelJob['size'])}
                className="min-h-[44px] px-3 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-xs"
              >
                <option>Small Box</option>
                <option>Medium Crate</option>
                <option>Textbook Bundle</option>
              </select>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="min-h-[44px] px-3 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-xs font-mono-tabular"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                aria-label="CFS IIUM Mahallah Accommodation"
                value={dropoffNodeId}
                onChange={(e) => setDropoffNodeId(e.target.value)}
                className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm font-medium"
              >
                {CAMPUS_NODES.filter((n) => n.type === 'dorm').map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name} ({n.zone})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={roomLabel}
                onChange={(e) => setRoomLabel(e.target.value)}
                placeholder="Block / Room / Lobby"
                className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E] text-sm"
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[3.0, 4.0, 5.0, 6.5].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBounty(b)}
                  className={`min-h-[44px] py-2.5 rounded-full text-xs font-mono-tabular font-semibold ${
                    bounty === b
                      ? 'bg-orange-500 text-white'
                      : 'bg-zinc-100 dark:bg-[#2C2C2E] text-zinc-500'
                  }`}
                >
                  RM {b.toFixed(2)}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Post Parcel Pickup · RM {bounty.toFixed(2)}</span>
            </button>
          </form>

          <div className="lg:col-span-6">
            <CampusMap
              originNodeId="parcel-hub"
              destinationNodeId={dropoffNodeId}
              selectedNodeId={dropoffNodeId}
              onSelectNode={(n) => setDropoffNodeId(n.id)}
              title="Tap a Mahallah Pin on CFS IIUM Map"
              heightClass="h-[240px] sm:h-[390px]"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            {myParcels.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-base font-bold">
                  Active Claimed Pickups ({myParcels.length})
                </h2>
                {myParcels.map((parcel) => (
                  <div
                    key={parcel.id}
                    onClick={() => setFocusedParcelId(parcel.id)}
                    className="cursor-pointer rounded-[22px] border border-orange-500/60 bg-orange-500/10 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3 sm:gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <img
                          src={IMAGE_MAP.parcel}
                          alt={parcel.trackingCode}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-2xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs text-sky-400 font-mono-tabular">
                            #{parcel.trackingCode} · {t(lang, `status_${parcel.status}`)}
                          </p>
                          <h3 className="text-base font-semibold mt-0.5">
                            {parcel.lockerBay} → {parcel.dropoffLabel}
                          </h3>
                        </div>
                      </div>
                      <span className="text-lg font-bold text-emerald-500 font-mono-tabular shrink-0">
                        +RM {parcel.bounty.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row flex-wrap gap-2">
                      {parcel.status === 'claimed' && (
                        <button
                          type="button"
                          disabled={busyId === parcel.id}
                          onClick={async (e) => {
                            e.stopPropagation();
                            setBusyId(parcel.id);
                            await onUpdateParcelStatus(parcel.id, 'collected_hub');
                            setBusyId(null);
                          }}
                          className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold"
                        >
                          Confirm Locker Scan
                        </button>
                      )}
                      {(parcel.status === 'claimed' || parcel.status === 'collected_hub') && (
                        <button
                          type="button"
                          disabled={busyId === parcel.id}
                          onClick={async (e) => {
                            e.stopPropagation();
                            setBusyId(parcel.id);
                            await onUpdateParcelStatus(parcel.id, 'en_route');
                            setBusyId(null);
                          }}
                          className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-full bg-orange-500 text-white text-xs font-semibold"
                        >
                          Depart Hub for Dorm
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === parcel.id}
                        onClick={async (e) => {
                          e.stopPropagation();
                          setBusyId(parcel.id);
                          await onUpdateParcelStatus(parcel.id, 'delivered');
                          setBusyId(null);
                        }}
                        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-600 text-white text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Deliver &amp; Collect RM {parcel.bounty.toFixed(2)}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3">
              <h2 className="text-base font-bold">
                Current Parcel Hub Shipments ({openParcels.length})
              </h2>
              {openParcels.map((parcel) => {
                const route = findCampusPath(parcel.pickupNodeId, parcel.dropoffNodeId);
                const dist = computeRouteDistanceMeters(route);
                const dest = getCampusNode(parcel.dropoffNodeId);
                return (
                  <div
                    key={parcel.id}
                    onClick={() => setFocusedParcelId(parcel.id)}
                    className={`cursor-pointer rounded-[22px] border p-4 sm:p-5 space-y-3 transition-colors ${
                      focusedParcel?.id === parcel.id
                        ? 'border-orange-500 bg-orange-500/8'
                        : 'border-black/6 dark:border-white/10 bg-white dark:bg-[#1C1C1E]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                      <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
                        <img
                          src={IMAGE_MAP.parcel}
                          alt={parcel.trackingCode}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs text-zinc-500 font-mono-tabular flex flex-wrap items-center gap-x-1.5">
                            <span>ID: {parcel.trackingCode}</span>
                            <span>· {parcel.carrier} ·</span>
                            <span className="text-emerald-500 inline-flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3" /> Safe Verified
                            </span>
                          </p>
                          <h3 className="text-base font-semibold mt-0.5 flex items-center gap-2 flex-wrap">
                            <span>{parcel.lockerBay}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
                            <span>{dest.shortName}</span>
                          </h3>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {parcel.size} · {parcel.weightKg} kg · {dist} m walk
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-black/5 dark:border-white/8 shrink-0">
                        <span className="text-lg font-bold text-emerald-500 font-mono-tabular">
                          RM {parcel.bounty.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          disabled={busyId === parcel.id}
                          onClick={async (e) => {
                            e.stopPropagation();
                            setBusyId(parcel.id);
                            await onClaimParcel(parcel.id);
                            setFocusedParcelId(parcel.id);
                            setBusyId(null);
                          }}
                          className="min-h-[44px] px-4 py-2.5 rounded-full bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 whitespace-nowrap"
                        >
                          {t(lang, 'claimParcel')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <CampusMap
              originNodeId={focusedParcel?.pickupNodeId || 'parcel-hub'}
              destinationNodeId={focusedParcel?.dropoffNodeId || 'mahallah-zahrawi'}
              progressPct={focusedParcel?.progressPct || 0}
              isLiveMoving={focusedParcel?.status === 'en_route'}
              title={
                focusedParcel
                  ? `Parcel Route #${focusedParcel.trackingCode}`
                  : 'CFS IIUM Parcel Hub Routes'
              }
              heightClass="h-[240px] sm:h-[340px]"
            />

            <div className="rounded-[22px] border border-black/6 dark:border-white/10 bg-white dark:bg-[#1C1C1E] p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Truck className="w-4 h-4 text-sky-400" />
                <span>Darul Al-Hikmah Parcel Hub Protocol</span>
              </div>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Claim a parcel · Verify student courier QR at Darul Al-Hikmah Student Centre · Drop
                off at the Mahallah lobby for instant bounty settlement.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
