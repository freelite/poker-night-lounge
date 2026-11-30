import { useId } from 'react';

export interface ClubChairProps {
  className?: string;
}

/**
 * Deep-pile cognac leather lounge chair seen from above, facing the top of the
 * box (i.e. toward the poker table). Volume cushion, two padded armrests,
 * curved stitched back, warm gold piping along the silhouette.
 */
export function ClubChair({ className }: ClubChairProps): JSX.Element {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9]/g, '');

  return (
    <svg
      className={className}
      viewBox="0 0 220 152"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`shadow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.74" />
          <stop offset="58%" stopColor="#000000" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`shell-${uid}`} x1="0.12" y1="0" x2="0.88" y2="1">
          <stop offset="0%" stopColor="#96653f" />
          <stop offset="24%" stopColor="#66402a" />
          <stop offset="62%" stopColor="#402617" />
          <stop offset="100%" stopColor="#1e120b" />
        </linearGradient>
        <linearGradient id={`shellInner-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9a6539" />
          <stop offset="38%" stopColor="#613a23" />
          <stop offset="100%" stopColor="#28170e" />
        </linearGradient>
        <linearGradient id={`cushion-${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#86583a" />
          <stop offset="22%" stopColor="#62391f" />
          <stop offset="64%" stopColor="#3a2110" />
          <stop offset="100%" stopColor="#1c0f07" />
        </linearGradient>
        <radialGradient id={`cushionGlow-${uid}`} cx="50%" cy="28%" r="64%">
          <stop offset="0%" stopColor="#e3ae79" stopOpacity="0.32" />
          <stop offset="52%" stopColor="#a86d44" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`arm-${uid}`} x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#29170d" />
          <stop offset="30%" stopColor="#5f3823" />
          <stop offset="54%" stopColor="#8a5735" />
          <stop offset="100%" stopColor="#1a0e08" />
        </linearGradient>
        <linearGradient id={`lip-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b4835a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#3b2114" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id={`rim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f2cf98" stopOpacity="0.72" />
          <stop offset="48%" stopColor="#b8854e" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#f2cf98" stopOpacity="0.5" />
        </linearGradient>
      </defs>

      <ellipse cx="110" cy="110" rx="102" ry="37" fill={`url(#shadow-${uid})`} />

      {/* curved back shell */}
      <path
        d="M23 86c1 34 39 59 87 59s86-25 87-59c-13 20-48 32-87 32S36 106 23 86Z"
        fill={`url(#shell-${uid})`}
      />
      <path
        d="M33 90c4 26 38 44 77 44s73-18 77-44c-15 17-44 26-77 26s-62-9-77-26Z"
        fill={`url(#shellInner-${uid})`}
      />
      <path
        d="M30 101c7 23 38 40 80 40s73-17 80-40"
        fill="none"
        stroke="#ffd9ab"
        strokeOpacity="0.16"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M39 98c7 20 35 34 71 34s64-14 71-34"
        fill="none"
        stroke="#f4d5a8"
        strokeOpacity="0.3"
        strokeWidth="1.5"
        strokeDasharray="5 5"
        strokeLinecap="round"
      />
      <path
        d="M26 89c0 31 37 54 84 54s84-23 84-54"
        fill="none"
        stroke={`url(#rim-${uid})`}
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* padded armrests */}
      <path
        d="M30 48c-10 0-16 8-16 17v46c0 11 7 18 18 18h9c8 0 14-6 14-14V63c0-9-6-15-15-15H30Z"
        fill={`url(#arm-${uid})`}
      />
      <path
        d="M190 48c10 0 16 8 16 17v46c0 11-7 18-18 18h-9c-8 0-14-6-14-14V63c0-9 6-15 15-15h10Z"
        fill={`url(#arm-${uid})`}
      />
      <path
        d="M27 51c-6 2-9 8-9 15v45c0 8 5 14 13 14"
        fill="none"
        stroke="#ffe0b6"
        strokeOpacity="0.34"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M193 51c6 2 9 8 9 15v45c0 8-5 14-13 14"
        fill="none"
        stroke="#ffe0b6"
        strokeOpacity="0.34"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M31 58v63M189 58v63"
        stroke="#0c0603"
        strokeOpacity="0.42"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <path
        d="M20 52c4-2 8-3 12-3M200 52c-4-2-8-3-12-3"
        stroke="#f7d6ad"
        strokeOpacity="0.3"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* seat cushion */}
      <rect x="36" y="16" width="148" height="106" rx="35" fill={`url(#cushion-${uid})`} />
      <rect x="36" y="16" width="148" height="106" rx="35" fill={`url(#cushionGlow-${uid})`} />
      <rect
        x="43"
        y="23"
        width="134"
        height="92"
        rx="29"
        fill="none"
        stroke="#f6dcb4"
        strokeOpacity="0.24"
        strokeWidth="1.3"
        strokeDasharray="6 5"
      />
      <path
        d="M62 30c12 11 28 16 48 16s36-5 48-16"
        fill="none"
        stroke="#0b0603"
        strokeOpacity="0.4"
        strokeWidth="1.7"
      />
      <path
        d="M64 107c11-10 27-15 46-15s35 5 46 15"
        fill="none"
        stroke="#eec399"
        strokeOpacity="0.18"
        strokeWidth="1.7"
      />
      <path d="M92 27v84M128 27v84" stroke="#0b0603" strokeOpacity="0.3" strokeWidth="1.4" />
      <g fill="#170d07" opacity="0.55">
        <circle cx="92" cy="50" r="2.5" />
        <circle cx="128" cy="50" r="2.5" />
        <circle cx="92" cy="86" r="2.5" />
        <circle cx="128" cy="86" r="2.5" />
      </g>

      {/* front lip that slides under the table rail */}
      <path d="M51 16h118c9 0 16 7 16 15H35c0-8 7-15 16-15Z" fill={`url(#lip-${uid})`} />
      <path d="M44 21h132" stroke="#ffe6c4" strokeOpacity="0.24" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
