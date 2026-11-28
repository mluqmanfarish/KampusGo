import React from 'react';

interface KampusGoAppIconProps {
  className?: string;
}

export const KampusGoAppIcon: React.FC<KampusGoAppIconProps> = ({
  className = 'w-8 h-8',
}) => (
  <svg
    viewBox="0 0 128 128"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="kg-app-bg" x1="16" y1="8" x2="112" y2="120" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1AC2DC" />
        <stop offset="52%" stopColor="#12A5BC" />
        <stop offset="100%" stopColor="#0B7B8E" />
      </linearGradient>
      <linearGradient id="kg-app-sheen" x1="64" y1="0" x2="64" y2="68" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>

    <rect x="4" y="4" width="120" height="120" rx="28" fill="url(#kg-app-bg)" />
    <rect
      x="5.5"
      y="5.5"
      width="117"
      height="117"
      rx="26.5"
      stroke="#FFFFFF"
      strokeOpacity="0.28"
      strokeWidth="2"
    />
    <path
      d="M8 32C8 18.7452 18.7452 8 32 8H96C109.255 8 120 18.7452 120 32V48C94 58 34 58 8 48V32Z"
      fill="url(#kg-app-sheen)"
    />

    {/* Signature Tilted Graduation Cap */}
    <g transform="translate(66, 20) rotate(-14)">
      <polygon points="20,0 40,9 20,18 0,9" fill="#FFFFFF" />
      <path d="M9,14.5 L20,19.5 L31,14.5 L31,22 C26,25 14,25 9,22 Z" fill="#FFFFFF" fillOpacity="0.92" />
      <path d="M35,11.5 L35,23.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="35" cy="25" r="2.2" fill="#FFFFFF" />
    </g>

    {/* Bold KampusGo Stylized K */}
    <path d="M32 38 H47 V98 H32 Z" fill="#FFFFFF" />
    <path d="M52 38 H74 L52 67 Z" fill="#FFFFFF" />
    <path
      d="M50 67 C63 59 77 62 84 74 C89 82 91 90 92 98 H67 C67 86 62 78 50 75 Z"
      fill="#FFFFFF"
    />
  </svg>
);

interface KampusGoWordmarkProps {
  className?: string;
}

/**
 * Renders the user-provided KampusGo wordmarks with light/dark polarity matching:
 * - Light mode: teal KampusGo wordmark
 * - Dark mode: crisp white KampusGo wordmark
 */
export const KampusGoWordmark: React.FC<KampusGoWordmarkProps> = ({
  className = 'h-7 w-auto',
}) => (
  <span className="inline-flex items-center shrink-0">
    <img
      src="/assets/aistudio/output-smallpngtools__1__073ff4b4.png"
      alt="KampusGo"
      width={1063}
      height={431}
      decoding="async"
      className={`${className} object-contain dark:hidden`}
    />
    <img
      src="/assets/aistudio/output-smallpngtools__2__4e0f727f.png"
      alt="KampusGo"
      width={356}
      height={97}
      decoding="async"
      className={`${className} object-contain hidden dark:block`}
    />
  </span>
);
