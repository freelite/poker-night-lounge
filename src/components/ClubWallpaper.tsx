import { ClubShapes, DIAMOND_PATH, HEART_PATH, SPADE_PATH } from './suitGlyphs';

export function ClubWallpaper(): JSX.Element {
  return (
    <svg className="app-backdrop__wallpaper" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="pnl-club-wallpaper" width="168" height="168" patternUnits="userSpaceOnUse">
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeOpacity="0.5"
          >
            <g transform="translate(11 11) scale(0.54)">
              <path d={SPADE_PATH} />
            </g>
            <g transform="translate(95 11) scale(0.54)">
              <path d={HEART_PATH} />
            </g>
            <g transform="translate(11 95) scale(0.54)">
              <path d={DIAMOND_PATH} />
            </g>
            <g transform="translate(95 95) scale(0.54)">
              <ClubShapes />
            </g>
            <circle cx="84" cy="84" r="21" />
            <circle cx="84" cy="84" r="14.5" strokeDasharray="4.5 3.6" />
            <circle cx="84" cy="84" r="4.6" fill="currentColor" fillOpacity="0.3" />
            <circle cx="84" cy="84" r="1.6" fill="currentColor" fillOpacity="0.42" stroke="none" />
            <path d="M84 61.5v-6M84 106.5v6M61.5 84h-6M106.5 84h6" strokeOpacity="0.5" />
          </g>
          <g
            transform="translate(42 42) scale(0.42)"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeOpacity="0.26"
          >
            <circle cx="60" cy="60" r="26" strokeDasharray="6 5" />
            <circle cx="60" cy="60" r="14" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#pnl-club-wallpaper)" />
    </svg>
  );
}
