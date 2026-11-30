import { useId } from 'react';

interface AvatarDesign {
  bgFrom: string;
  bgTo: string;
  skin: string;
  hair: string;
  jacket: string;
  shirt: string;
  style: 'short' | 'bob' | 'bun' | 'long' | 'bald' | 'hat' | 'glasses' | 'shades';
  accent: string;
}

const DESIGNS: readonly AvatarDesign[] = [
  {
    bgFrom: '#1e3a8a',
    bgTo: '#0b1220',
    skin: '#e8b98f',
    hair: '#2b1d16',
    jacket: '#111827',
    shirt: '#f8fafc',
    style: 'short',
    accent: '#fbbf24',
  },
  {
    bgFrom: '#065f46',
    bgTo: '#07130f',
    skin: '#f0c9a4',
    hair: '#7c2d12',
    jacket: '#0f172a',
    shirt: '#d1fae5',
    style: 'bob',
    accent: '#34d399',
  },
  {
    bgFrom: '#4c1d95',
    bgTo: '#0b0a18',
    skin: '#d8a077',
    hair: '#1f2937',
    jacket: '#1f2937',
    shirt: '#e5e7eb',
    style: 'hat',
    accent: '#a78bfa',
  },
  {
    bgFrom: '#7f1d1d',
    bgTo: '#150708',
    skin: '#eab08a',
    hair: '#111827',
    jacket: '#0b0f19',
    shirt: '#fca5a5',
    style: 'shades',
    accent: '#fb7185',
  },
  {
    bgFrom: '#0c4a6e',
    bgTo: '#05101a',
    skin: '#e9c39c',
    hair: '#4b2e1e',
    jacket: '#1e293b',
    shirt: '#bae6fd',
    style: 'glasses',
    accent: '#38bdf8',
  },
  {
    bgFrom: '#831843',
    bgTo: '#130610',
    skin: '#f2c9a0',
    hair: '#3b2314',
    jacket: '#111827',
    shirt: '#fbcfe8',
    style: 'bun',
    accent: '#f472b6',
  },
  {
    bgFrom: '#334155',
    bgTo: '#0a0f18',
    skin: '#c98d63',
    hair: '#0f172a',
    jacket: '#0f172a',
    shirt: '#e2e8f0',
    style: 'bald',
    accent: '#94a3b8',
  },
  {
    bgFrom: '#312e81',
    bgTo: '#0a0a1a',
    skin: '#f3d0ae',
    hair: '#d4a24c',
    jacket: '#111827',
    shirt: '#ddd6fe',
    style: 'long',
    accent: '#c4b5fd',
  },
] as const;

export const AVATAR_IDS: readonly string[] = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'];

function designFor(id: string): AvatarDesign {
  const match = /([ab])(\d+)/.exec(id);
  const index = match ? Number(match[2]) - 1 : 0;
  return DESIGNS[((index % DESIGNS.length) + DESIGNS.length) % DESIGNS.length] as AvatarDesign;
}

function hairShape(design: AvatarDesign, uid: string): JSX.Element | null {
  switch (design.style) {
    case 'short':
      return (
        <path
          d="M31 42c0-12 8-20 19-20s19 8 19 20c-4-3-6-7-8-11-6 6-17 8-30 11z"
          fill={`url(#hair-${uid})`}
        />
      );
    case 'bob':
      return (
        <path
          d="M30 46c-1-14 8-24 20-24s21 10 20 24c0 8-2 14-4 18-1-8-1-15-3-20-5 4-16 6-25 2-3 5-4 12-4 18-2-5-4-11-4-18z"
          fill={`url(#hair-${uid})`}
        />
      );
    case 'bun':
      return (
        <>
          <circle cx="50" cy="20" r="7" fill={`url(#hair-${uid})`} />
          <path
            d="M31 44c-1-13 8-22 19-22s20 9 19 22c-4-4-7-8-9-12-5 4-14 6-22 4-3 3-5 6-7 8z"
            fill={`url(#hair-${uid})`}
          />
        </>
      );
    case 'long':
      return (
        <path
          d="M29 47c-2-15 8-26 21-26s22 11 21 26c0 12-3 22-5 28h-8c2-9 3-18 2-26-5 5-15 7-23 3-2 7-1 15 1 23h-8c-2-7-3-17-1-28z"
          fill={`url(#hair-${uid})`}
        />
      );
    case 'bald':
      return (
        <path
          d="M33 42c1-9 7-14 17-14 9 0 15 5 16 14-5-4-9-6-16-6s-12 2-17 6z"
          fill={`url(#hair-${uid})`}
          opacity="0.45"
        />
      );
    default:
      return (
        <path
          d="M31 42c0-11 8-19 19-19s19 8 19 19c-3-3-5-6-6-10-6 5-18 8-32 10z"
          fill={`url(#hair-${uid})`}
        />
      );
  }
}

function accessory(design: AvatarDesign): JSX.Element | null {
  switch (design.style) {
    case 'hat':
      return (
        <g>
          <path d="M26 31h48l-5-14a4 4 0 0 0-4-3H35a4 4 0 0 0-3.9 3z" fill="#0b1120" />
          <rect x="20" y="29" width="60" height="5" rx="2.5" fill="#111827" />
          <rect x="29" y="24" width="42" height="3" fill={design.accent} opacity="0.8" />
        </g>
      );
    case 'glasses':
      return (
        <g fill="none" stroke="#0f172a" strokeWidth="1.8">
          <rect x="36" y="43" width="11" height="8" rx="2.6" />
          <rect x="53" y="43" width="11" height="8" rx="2.6" />
          <path d="M47 46.5h6M36 45l-6-1M64 45l6-1" strokeLinecap="round" />
        </g>
      );
    case 'shades':
      return (
        <g>
          <rect x="34.5" y="42.5" width="13" height="8" rx="3" fill="#070b12" />
          <rect x="52.5" y="42.5" width="13" height="8" rx="3" fill="#070b12" />
          <path d="M47.5 45.5h5" stroke="#070b12" strokeWidth="2" />
          <path d="M36 43.5h8" stroke={design.accent} strokeWidth="1" opacity="0.7" />
        </g>
      );
    case 'bun':
      return (
        <g>
          <circle cx="27.5" cy="53" r="2.4" fill={design.accent} />
          <circle cx="72.5" cy="53" r="2.4" fill={design.accent} />
        </g>
      );
    default:
      return null;
  }
}

function faceExtras(design: AvatarDesign): JSX.Element {
  const glasses = design.style === 'glasses' || design.style === 'shades';
  return (
    <g>
      <path d="M42.5 37.5c1.8-1.3 3.9-1.3 5.6 0" fill="none" stroke="#3f2a1d" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M52 37.5c1.8-1.3 3.9-1.3 5.6 0" fill="none" stroke="#3f2a1d" strokeWidth="1.4" strokeLinecap="round" />
      {!glasses && (
        <>
          <circle cx="45.4" cy="42.4" r="1.7" fill="#1f2937" />
          <circle cx="54.8" cy="42.4" r="1.7" fill="#1f2937" />
          <circle cx="45.9" cy="41.9" r="0.5" fill="#ffffff" opacity="0.8" />
          <circle cx="55.3" cy="41.9" r="0.5" fill="#ffffff" opacity="0.8" />
        </>
      )}
      <path d="M50.2 43.2c-.2 3-.4 5 .6 5.8" fill="none" stroke="#b07a55" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
      <path d="M45.6 53.4c2.9 2.2 6.2 2.2 9 0" fill="none" stroke="#8a4b3a" strokeWidth="1.8" strokeLinecap="round" />
      {(design.style === 'short' || design.style === 'bald' || design.style === 'glasses') && (
        <path
          d="M37 51c1 8 6 12 13 12s12-4 13-12c-2 6-6 9-13 9s-11-3-13-9z"
          fill={design.hair}
          opacity="0.7"
        />
      )}
    </g>
  );
}

export function Avatar({
  id,
  className,
  shape = 'circle',
}: {
  id: string;
  className?: string;
  shape?: 'circle' | 'square';
}): JSX.Element {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const design = designFor(id);
  const clip = `clip-${uid}`;

  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`bg-${uid}`} cx="35%" cy="22%" r="90%">
          <stop offset="0%" stopColor={design.bgFrom} />
          <stop offset="100%" stopColor={design.bgTo} />
        </radialGradient>
        <linearGradient id={`hair-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={design.hair} />
          <stop offset="100%" stopColor="#0b0f18" />
        </linearGradient>
        <linearGradient id={`jacket-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={design.jacket} />
          <stop offset="100%" stopColor="#05080f" />
        </linearGradient>
        <clipPath id={clip}>
          {shape === 'square' ? (
            <rect x="0" y="0" width="100" height="100" rx="0" />
          ) : (
            <circle cx="50" cy="50" r="49" />
          )}
        </clipPath>
      </defs>

      <g clipPath={`url(#${clip})`}>
        <rect width="100" height="100" fill={`url(#bg-${uid})`} />
        <circle cx="24" cy="20" r="30" fill="#ffffff" opacity="0.05" />
        <circle cx="80" cy="78" r="34" fill="#000000" opacity="0.18" />

        <path
          d="M8 101c3-19 19-27 42-27s39 8 42 27z"
          fill={`url(#jacket-${uid})`}
        />
        <path d="M42 65h16l6 13-14 12-14-12z" fill={design.shirt} opacity="0.92" />
        <path d="M50 90l-4-25 4-4 4 4z" fill={design.accent} opacity="0.85" />
        <path d="M36 76c4 6 9 9 14 9s10-3 14-9" fill="none" stroke="#000" strokeWidth="1" opacity="0.15" />

        <rect x="44" y="57" width="12" height="12" rx="4" fill={design.skin} />
        <path d="M44 60h12v5H44z" fill="#000" opacity="0.12" />
        <ellipse cx="50" cy="44" rx="17.5" ry="20" fill={design.skin} />
        <ellipse cx="50" cy="44" rx="17.5" ry="20" fill="#000" opacity="0.04" />
        <ellipse cx="32.5" cy="46" rx="3" ry="4.2" fill={design.skin} />
        <ellipse cx="67.5" cy="46" rx="3" ry="4.2" fill={design.skin} />

        {hairShape(design, uid)}
        {faceExtras(design)}
        {accessory(design)}
      </g>

      {shape === 'circle' ? (
        <>
          <circle cx="50" cy="50" r="48.4" fill="none" stroke="#fbbf24" strokeOpacity="0.55" strokeWidth="1.6" />
          <circle cx="50" cy="50" r="49" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="1" />
        </>
      ) : (
        <rect x="0.6" y="0.6" width="98.8" height="98.8" fill="none" stroke="#fbbf24" strokeOpacity="0.4" strokeWidth="1.2" />
      )}
    </svg>
  );
}
