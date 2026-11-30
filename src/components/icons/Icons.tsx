import type { Suit } from '../../types/poker';

export interface IconProps {
  className?: string;
}

export function SuitIcon({ suit, className }: IconProps & { suit: Suit }): JSX.Element {
  if (suit === 'spades') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 2C9.2 5.9 4 8.8 4 12.4c0 2.5 2 4.4 4.4 4.4 1.1 0 2.1-.4 2.9-1.1-.3 2-1.3 3.7-2.8 4.8h7c-1.5-1.1-2.5-2.8-2.8-4.8.8.7 1.8 1.1 2.9 1.1 2.4 0 4.4-1.9 4.4-4.4C20 8.8 14.8 5.9 12 2z"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (suit === 'hearts') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 21s-8.5-5.3-8.5-11A4.9 4.9 0 0 1 12 6.2 4.9 4.9 0 0 1 20.5 10c0 5.7-8.5 11-8.5 11z"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (suit === 'diamonds') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M12 2.2 20.4 12 12 21.8 3.6 12z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="7.2" r="3.6" fill="currentColor" />
      <circle cx="6.6" cy="14" r="3.6" fill="currentColor" />
      <circle cx="17.4" cy="14" r="3.6" fill="currentColor" />
      <path d="M10.8 12h2.4l1.3 9h-5z" fill="currentColor" />
    </svg>
  );
}

export function ChipIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="currentColor" opacity="0.18" />
      <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2.2 2.2" />
      <circle cx="12" cy="12" r="2.1" fill="currentColor" />
    </svg>
  );
}

/**
 * The solid club chip under every stack figure: a raised rim, eight milled
 * notches, a polished inner ring and a recessed gold star in the middle.
 */
export function PokerChipIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10.1" fill="currentColor" opacity="0.16" />
      <circle cx="12" cy="12" r="10.1" fill="none" stroke="currentColor" strokeWidth="1.9" />
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeDasharray="1.15 3.2"
        strokeLinecap="butt"
        opacity="0.95"
      />
      <circle cx="12" cy="12" r="6.4" fill="none" stroke="currentColor" strokeWidth="1.05" opacity="0.85" />
      <circle cx="12" cy="12" r="4.6" fill="currentColor" opacity="0.14" />
      <path
        d="M12 7.3l1.32 2.94 3.18.28-2.41 2.11.71 3.12L12 14.07l-2.8 1.69.71-3.12-2.41-2.11 3.18-.28z"
        fill="currentColor"
      />
      <path d="M7.4 5.6a8.9 8.9 0 0 1 3.9-1.9" fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}


export function GoldIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.18" />
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 6.6 13 10l3.4.2-2.6 2.2.9 3.3-2.7-1.9-2.7 1.9.9-3.3L7.6 10.2 11 10z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CrownIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M3 8.2l4.4 3L12 4.5l4.6 6.7 4.4-3-1.7 10.1H4.7z"
        fill="currentColor"
      />
      <rect x="4.6" y="19" width="14.8" height="2" rx="1" fill="currentColor" opacity="0.8" />
    </svg>
  );
}

export function TrophyIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M7 3h10v3.2a5 5 0 0 1-4 4.9V14h2.6a1 1 0 0 1 0 2H13v3h3v2H8v-2h3v-3H8.4a1 1 0 0 1 0-2H11v-2.9a5 5 0 0 1-4-4.9z"
        fill="currentColor"
      />
      <path d="M7 5H4.5a1 1 0 0 0-1 1.1C3.8 8.6 5.2 10 7.2 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M17 5h2.5a1 1 0 0 1 1 1.1C20.2 8.6 18.8 10 16.8 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function SoundOnIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4 9.5h3l4-3.4v11.8l-4-3.4H4z" fill="currentColor" />
      <path d="M14.5 8.4a5 5 0 0 1 0 7.2M17.2 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function SoundOffIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4 9.5h3l4-3.4v11.8l-4-3.4H4z" fill="currentColor" />
      <path d="M15 9.5l5 5M20 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function GlobeIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.2 12h17.6M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ArrowLeftIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4.5 12.5 9.5 17.5 19.5 6.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SparkIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 2.5 13.9 9l6.6 1.9-6.6 1.9L12 19.5l-1.9-6.7L3.5 10.9 10.1 9z" fill="currentColor" />
    </svg>
  );
}

export function CardBackIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="2.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 6.4 16 12l-4 5.6L8 12z" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

export function MusicOnIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M9 18.2V6.4l9-2.1v11.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="6.6" cy="18.4" r="2.6" fill="currentColor" />
      <circle cx="15.6" cy="15.9" r="2.6" fill="currentColor" />
      <path d="M18.6 5.6l2.4 2.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}

export function MusicOffIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M9 18.2V6.4l9-2.1v11.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.55"
      />
      <circle cx="6.6" cy="18.4" r="2.6" fill="currentColor" opacity="0.55" />
      <circle cx="15.6" cy="15.9" r="2.6" fill="currentColor" opacity="0.55" />
      <path d="M15 4l6 6M21 4l-6 6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function GearIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M19.4 14.2a7.9 7.9 0 0 0 0-4.4l1.7-1.3-1.9-3.2-2 .8a7.7 7.7 0 0 0-3.8-2.2L13 1.9h-2l-.4 2a7.7 7.7 0 0 0-3.8 2.2l-2-.8L2.9 8.5l1.7 1.3a7.9 7.9 0 0 0 0 4.4l-1.7 1.3 1.9 3.2 2-.8a7.7 7.7 0 0 0 3.8 2.2l.4 2h2l.4-2a7.7 7.7 0 0 0 3.8-2.2l2 .8 1.9-3.2z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ExpandIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M9 4H4v5M15 4h5v5M15 20h5v-5M9 20H4v-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CollapseIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M4 9h5V4M20 9h-5V4M20 15h-5v5M4 15h5v5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ExitIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M14 4h5v16h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 12h10M10.5 7.8 14.7 12l-4.2 4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChairIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M7 4.5h10a2.5 2.5 0 0 1 2.5 2.5v5.5H4.5V7A2.5 2.5 0 0 1 7 4.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M4 12.5h16M7 15v5M17 15v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function UsersIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="9" cy="8.4" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M2.8 19.4c0-3.4 2.8-5.5 6.2-5.5s6.2 2.1 6.2 5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M16.2 5.6a3.3 3.3 0 0 1 0 6.2M17.6 14.4c2.2.5 3.6 2.4 3.6 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChatBubbleIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M3.4 6.6A2.6 2.6 0 0 1 6 4h12a2.6 2.6 0 0 1 2.6 2.6v8A2.6 2.6 0 0 1 18 17.2h-7.4L5.2 21v-3.8A2.6 2.6 0 0 1 3.4 14.6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M8 8.6h8M8 12.2h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

export function LayersIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 3.2 21 8l-9 4.8L3 8z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="m3 12.6 9 4.8 9-4.8M3 16.8l9 4.8 9-4.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />
    </svg>
  );
}

export function SendIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M4 12 20 4l-6 16-3.4-6.6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="m10.6 13.4 3.6-3.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ShieldIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.6 20 6v6.4c0 4.6-3.3 7.9-8 9.2-4.7-1.3-8-4.6-8-9.2V6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="m8.4 11.9 2.6 2.6 4.6-4.9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ClockIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 7v5.4l3.6 2.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function RebuyIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M20.2 12a8.2 8.2 0 1 1-2.6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M20.4 3.4v5.2h-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function HandshakeIcon({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="m2.8 10.6 3.4-3.2 4 2.2 3.4-2.2 4 2.2 3.6 3.2-2.8 2.8-2.2-1.2-2.6 2.6a2 2 0 0 1-2.8 0l-.6-.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="m8.4 15.8 2.6 2.4M6.6 13.8l2.4 2.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function ClubMark({ className }: IconProps): JSX.Element {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.45" />
      <path
        d="M24 7c-4.6 6-13 9.7-13 17a7.6 7.6 0 0 0 12.3 6.2c-.5 3.4-2 5.9-4.4 7.7h10.2c-2.4-1.8-3.9-4.3-4.4-7.7A7.6 7.6 0 0 0 37 24c0-7.3-8.4-11-13-17z"
        fill="currentColor"
      />
    </svg>
  );
}
