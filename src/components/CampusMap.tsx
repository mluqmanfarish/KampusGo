import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Navigation, MapPin, Package, Coffee, Home, GraduationCap } from 'lucide-react';
import {
  CAMPUS_NODES,
  computeRouteDistanceMeters,
  findCampusPath,
  getEdgeList,
  interpolatePointOnPath,
} from '../data/campus';
import { useGoogleMapsAvailable } from '../lib/mapsContext';
import type { CampusNode } from '../types';

const GoogleMapsHost = lazy(() =>
  import('./RealCampusGoogleMap').then((m) => ({ default: m.GoogleMapsHost }))
);

interface CampusMapProps {
  originNodeId?: string;
  destinationNodeId?: string;
  progressPct?: number;
  isLiveMoving?: boolean;
  selectedNodeId?: string;
  onSelectNode?: (node: CampusNode) => void;
  heightClass?: string;
  title?: string;
  defaultViewMode?: 'diagram' | 'google';
}

export const CampusMap: React.FC<CampusMapProps> = React.memo(({
  originNodeId,
  destinationNodeId,
  progressPct = 0,
  isLiveMoving = false,
  selectedNodeId,
  onSelectNode,
  heightClass = 'h-[320px] md:h-[380px]',
  title,
  defaultViewMode = 'diagram',
}) => {
  const googleMapsAvailable = useGoogleMapsAvailable();
  const [viewMode, setViewMode] = useState<'diagram' | 'google'>(defaultViewMode);
  const edges = useMemo(() => getEdgeList(), []);
  const routeNodes = useMemo(
    () =>
      originNodeId && destinationNodeId
        ? findCampusPath(originNodeId, destinationNodeId)
        : [],
    [originNodeId, destinationNodeId]
  );
  const routePoints = routeNodes.map((n) => `${n.x},${n.y}`).join(' ');
  const distanceMeters = routeNodes.length > 1 ? computeRouteDistanceMeters(routeNodes) : 0;
  const walkMins = Math.max(2, Math.round(distanceMeters / 85));
  const courierPos =
    routeNodes.length > 1 ? interpolatePointOnPath(routeNodes, progressPct) : null;

  const getNodeColor = (node: CampusNode) => {
    if (node.id === originNodeId) return '#F97316';
    if (node.id === destinationNodeId) return '#10B981';
    if (node.id === selectedNodeId) return '#F97316';
    if (node.type === 'parcel_hub') return '#38BDF8';
    if (node.type === 'cafe') return '#F59E0B';
    return '#94A3B8';
  };

  const renderNodeIcon = (node: CampusNode) => {
    switch (node.type) {
      case 'cafe':
        return <Coffee className="w-3.5 h-3.5" />;
      case 'parcel_hub':
        return <Package className="w-3.5 h-3.5" />;
      case 'academic':
        return <GraduationCap className="w-3.5 h-3.5" />;
      default:
        return <Home className="w-3.5 h-3.5" />;
    }
  };

  const activeMode = googleMapsAvailable ? viewMode : 'diagram';

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-[#111318] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-zinc-200 dark:border-white/10 bg-white/80 dark:bg-[#14161B]">
        <div className="flex items-center gap-2 min-w-0">
          <Navigation className="w-4 h-4 text-orange-500 shrink-0" />
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {title || 'CFS IIUM Gambang Campus Map'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {routeNodes.length > 1 ? (
            <div className="flex items-center gap-3 text-xs text-zinc-600 dark:text-zinc-400 font-mono-tabular">
              <span>{distanceMeters} m</span>
              <span aria-hidden="true">·</span>
              <span>~{walkMins} min walk</span>
              {isLiveMoving && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-orange-500 font-medium">
                    {Math.round(progressPct)}% route
                  </span>
                </>
              )}
            </div>
          ) : (
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Tap any Mahallah or hub pin
            </span>
          )}

          {googleMapsAvailable && (
            <div className="inline-flex p-0.5 rounded-full bg-zinc-200/80 dark:bg-[#2C2C2E] border border-black/5 dark:border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('diagram')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                  activeMode === 'diagram'
                    ? 'bg-white dark:bg-[#3A3A3C] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                Campus Map
              </button>
              <button
                type="button"
                onClick={() => setViewMode('google')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                  activeMode === 'google'
                    ? 'bg-white dark:bg-[#3A3A3C] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                Google Maps
              </button>
            </div>
          )}
        </div>
      </div>

      {activeMode === 'google' ? (
        <div className="p-3 bg-white dark:bg-[#111318]">
          <Suspense
            fallback={
              <div className={`${heightClass} flex items-center justify-center rounded-2xl bg-zinc-100 dark:bg-[#0F1116] text-xs text-zinc-500`}>
                Loading Google Maps...
              </div>
            }
          >
            <GoogleMapsHost heightClass={heightClass} />
          </Suspense>
        </div>
      ) : (
      <div className={`relative w-full ${heightClass} select-none`}>
        <svg
          viewBox="0 0 1000 580"
          className="w-full h-full object-cover"
          role="img"
          aria-label="CFS IIUM Gambang Campus Interactive Map"
        >
          <defs>
            <pattern id="campus-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.05"
                strokeWidth="1"
              />
            </pattern>
            <radialGradient id="quad-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Base cartographic layer */}
          <rect width="1000" height="580" className="fill-zinc-100 dark:fill-[#0F1116]" />
          <rect
            width="1000"
            height="580"
            fill="url(#campus-grid)"
            className="text-zinc-900 dark:text-zinc-100"
          />

          {/* CFS IIUM Gambang Outer Campus Road Loop */}
          <path
            d="M 55 390 Q 120 270 280 230 Q 430 195 495 100 Q 615 55 715 110 L 845 145 Q 945 270 845 480 Q 590 520 270 505 Q 110 490 55 390 Z"
            fill="none"
            className="stroke-zinc-300/90 dark:stroke-white/10"
            strokeWidth="12"
            strokeLinejoin="round"
          />

          {/* Central Campus Spine (Student Centre / Darul Al-Hikmah Walk) */}
          <path
            d="M 270 335 Q 430 305 565 345 Q 675 305 825 275"
            fill="none"
            className="stroke-zinc-300/70 dark:stroke-white/8"
            strokeWidth="7"
            strokeLinecap="round"
          />

          {/* Masjid CFS (West Landmark) */}
          <g transform="translate(88, 370)">
            <rect
              x="-34"
              y="-34"
              width="68"
              height="68"
              rx="14"
              className="fill-emerald-500/12 stroke-emerald-500/35"
              strokeWidth="1.5"
            />
            <text
              textAnchor="middle"
              y="4"
              className="fill-emerald-700 dark:fill-emerald-300 text-[10px] font-semibold"
            >
              Masjid CFS
            </text>
          </g>

          {/* Academic & Campus Facility Building Footprints (matching CFS IIUM Gambang Map) */}
          <g className="text-[9.5px] font-medium">
            {/* Abu Bakar As-Siddiq */}
            <rect
              x="165"
              y="290"
              width="78"
              height="38"
              rx="8"
              className="fill-sky-500/12 stroke-sky-500/30"
              strokeWidth="1"
            />
            <text x="204" y="313" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300">
              Abu Bakar
            </text>

            {/* Al-Jurjani */}
            <rect
              x="275"
              y="290"
              width="74"
              height="38"
              rx="8"
              className="fill-sky-500/12 stroke-sky-500/30"
              strokeWidth="1"
            />
            <text x="312" y="313" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300">
              Al-Jurjani
            </text>

            {/* Al-Khawarizmi */}
            <rect
              x="235"
              y="408"
              width="80"
              height="48"
              rx="9"
              className="fill-sky-500/12 stroke-sky-500/30"
              strokeWidth="1"
            />
            <text x="275" y="436" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300">
              Al-Khawarizmi
            </text>

            {/* Al-Ghazali & Al-Shafie */}
            <rect
              x="368"
              y="322"
              width="54"
              height="34"
              rx="7"
              className="fill-sky-500/12 stroke-sky-500/30"
              strokeWidth="1"
            />
            <text x="395" y="343" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300">
              Al-Ghazali
            </text>

            <rect
              x="430"
              y="322"
              width="54"
              height="34"
              rx="7"
              className="fill-sky-500/12 stroke-sky-500/30"
              strokeWidth="1"
            />
            <text x="457" y="343" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300">
              Al-Shafie
            </text>

            {/* Ibn Al-Hitham & Mimar Sinan */}
            <rect
              x="396"
              y="256"
              width="66"
              height="34"
              rx="7"
              className="fill-sky-500/12 stroke-sky-500/30"
              strokeWidth="1"
            />
            <text x="429" y="276" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300">
              Ibn Al-Hitham
            </text>

            <rect
              x="470"
              y="262"
              width="62"
              height="34"
              rx="7"
              className="fill-sky-500/12 stroke-sky-500/30"
              strokeWidth="1"
            />
            <text x="501" y="282" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300">
              Mimar Sinan
            </text>

            {/* Al-Khalil */}
            <rect
              x="335"
              y="392"
              width="64"
              height="42"
              rx="8"
              className="fill-sky-500/12 stroke-sky-500/30"
              strokeWidth="1"
            />
            <text x="367" y="417" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300">
              Al-Khalil
            </text>

            {/* Darul Al-Hikmah / Student Centre */}
            <ellipse cx="555" cy="350" rx="95" ry="60" fill="url(#quad-glow)" />
            <rect
              x="512"
              y="325"
              width="92"
              height="48"
              rx="10"
              className="fill-sky-500/15 stroke-sky-400/40"
              strokeWidth="1.2"
            />
            <text x="558" y="346" textAnchor="middle" className="fill-zinc-700 dark:fill-zinc-200 font-semibold">
              Darul Al-Hikmah
            </text>
            <text x="558" y="359" textAnchor="middle" className="fill-zinc-500 dark:fill-zinc-400 text-[8.5px]">
              Student Centre
            </text>

            {/* Laboratory & Sejahtera Clinic */}
            <rect
              x="505"
              y="428"
              width="72"
              height="40"
              rx="8"
              className="fill-sky-500/12 stroke-sky-500/30"
              strokeWidth="1"
            />
            <text x="541" y="452" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300">
              Laboratory
            </text>

            <rect
              x="588"
              y="428"
              width="78"
              height="40"
              rx="8"
              className="fill-sky-500/12 stroke-sky-500/30"
              strokeWidth="1"
            />
            <text x="627" y="452" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300">
              Sejahtera Clinic
            </text>

            {/* Sister's Mahallah Architectural Footprints (Pink tint per CFS IIUM Map) */}
            <rect
              x="488"
              y="104"
              width="74"
              height="54"
              rx="12"
              className="fill-pink-500/16 stroke-pink-500/40"
              strokeWidth="1.2"
            />
            <rect
              x="592"
              y="88"
              width="86"
              height="56"
              rx="12"
              className="fill-pink-500/16 stroke-pink-500/40"
              strokeWidth="1.2"
            />
            <rect
              x="556"
              y="198"
              width="86"
              height="56"
              rx="12"
              className="fill-pink-500/16 stroke-pink-500/40"
              strokeWidth="1.2"
            />

            {/* Brother's / East Mahallah Architectural Footprints (Blue tint per CFS IIUM Map) */}
            <rect
              x="656"
              y="174"
              width="76"
              height="54"
              rx="12"
              className="fill-blue-500/16 stroke-blue-500/40"
              strokeWidth="1.2"
            />
            <rect
              x="746"
              y="162"
              width="78"
              height="58"
              rx="12"
              className="fill-blue-500/16 stroke-blue-500/40"
              strokeWidth="1.2"
            />
            <rect
              x="746"
              y="392"
              width="78"
              height="58"
              rx="12"
              className="fill-blue-500/16 stroke-blue-500/40"
              strokeWidth="1.2"
            />

            {/* Sports Courts (NE) & Stadium CFS (East) */}
            <rect
              x="740"
              y="38"
              width="95"
              height="58"
              rx="10"
              transform="rotate(24 785 65)"
              className="fill-emerald-500/12 stroke-emerald-500/30"
              strokeWidth="1.2"
            />
            <g transform="translate(886, 392) rotate(18)">
              <rect
                x="-30"
                y="-52"
                width="60"
                height="104"
                rx="30"
                className="fill-emerald-500/14 stroke-emerald-500/35"
                strokeWidth="1.5"
              />
              <text
                textAnchor="middle"
                y="4"
                className="fill-emerald-700 dark:fill-emerald-300 text-[10px] font-semibold"
              >
                Stadium CFS
              </text>
            </g>
          </g>

          {/* Pedestrian walkways */}
          {edges.map(({ from, to }, idx) => (
            <line
              key={idx}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              className="stroke-zinc-400/60 dark:stroke-white/14"
              strokeWidth="3.5"
              strokeDasharray="6 6"
            />
          ))}

          {/* Active Route Highlight */}
          {routeNodes.length > 1 && (
            <>
              <polyline
                points={routePoints}
                fill="none"
                stroke="#F97316"
                strokeOpacity="0.25"
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={routePoints}
                fill="none"
                stroke="#F97316"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Building Markers */}
          {CAMPUS_NODES.map((node) => {
            const isOrigin = node.id === originNodeId;
            const isDest = node.id === destinationNodeId;
            const isSelected = node.id === selectedNodeId;
            const accent = getNodeColor(node);
            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => onSelectNode?.(node)}
                className={onSelectNode ? 'cursor-pointer' : ''}
              >
                {(isOrigin || isDest || isSelected) && (
                  <circle r="22" fill={accent} fillOpacity="0.18" />
                )}
                <circle
                  r="12"
                  fill={isOrigin || isDest || isSelected ? accent : '#1E222B'}
                  stroke={accent}
                  strokeWidth="2.5"
                />
                <circle r="3.5" fill="#FFFFFF" />
                <g transform="translate(0, 26)">
                  <rect
                    x="-54"
                    y="-11"
                    width="108"
                    height="20"
                    rx="6"
                    className="fill-white/95 dark:fill-[#171A21]/95 stroke-zinc-200 dark:stroke-white/12"
                    strokeWidth="1"
                  />
                  <text
                    textAnchor="middle"
                    y="2.5"
                    className="fill-zinc-900 dark:fill-zinc-100 text-[10.5px] font-semibold"
                  >
                    {node.shortName}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Moving Student Courier Marker */}
          {courierPos && isLiveMoving && (
            <g transform={`translate(${courierPos.x}, ${courierPos.y})`}>
              <circle r="18" fill="#F97316" fillOpacity="0.25" />
              <circle r="10" fill="#F97316" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle r="3.5" fill="#FFFFFF" />
            </g>
          )}
        </svg>
      </div>
      )}

      {/* Legend & Route Strip */}
      <div className="px-4 py-2.5 border-t border-zinc-200 dark:border-white/10 bg-white/90 dark:bg-[#161920] flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-300">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5">
            <Coffee className="w-3.5 h-3.5 text-amber-500" />
            Cafes
          </span>
          <span className="flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-sky-400" />
            Parcel Hub
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-blue-500" />
            Brother’s Mahallah
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-pink-500" />
            Sister’s Mahallah
          </span>
        </div>

        {routeNodes.length > 1 && (
          <div className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-full">
            Route: {routeNodes.map((n) => n.shortName).join(' → ')}
          </div>
        )}
      </div>

      {/* Clickable Quick Mahallah Chips below map when selectable */}
      {onSelectNode && (
        <div className="px-4 py-3 border-t border-zinc-200 dark:border-white/10 bg-white dark:bg-[#14161B] flex flex-wrap gap-2">
          {CAMPUS_NODES.filter((n) => n.type === 'dorm').map((node) => {
            const active = node.id === selectedNodeId;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => onSelectNode(node)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  active
                    ? 'bg-orange-500 text-white'
                    : 'bg-zinc-100 dark:bg-white/5 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/10'
                }`}
              >
                {renderNodeIcon(node)}
                <span>{node.shortName}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});
