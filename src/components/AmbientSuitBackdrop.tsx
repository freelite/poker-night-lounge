import type { CSSProperties } from 'react';
import { ClubShapes, DIAMOND_PATH, HEART_PATH, SPADE_PATH } from './suitGlyphs';

interface SuitDef {
  key: string;
  path: string | null;
}

const SUITS: readonly SuitDef[] = [
  { key: 'spades', path: SPADE_PATH },
  { key: 'hearts', path: HEART_PATH },
  { key: 'diamonds', path: DIAMOND_PATH },
  { key: 'clubs', path: null },
];

const LANES = 13;

function SuitGlyph({ suit, index }: { suit: SuitDef; index: number }): JSX.Element {
  return (
    <span
      className="ambient-suits__lane"
      style={{ '--i': index, '--index': index } as CSSProperties}
    >
      <svg viewBox="0 0 100 100" className="ambient-suits__glyph" aria-hidden="true">
        {suit.path ? <path d={suit.path} /> : <ClubShapes />}
      </svg>
    </span>
  );
}

export function AmbientSuitBackdrop(): JSX.Element {
  return (
    <div className="ambient-suits" aria-hidden="true">
      {(['left', 'right'] as const).map((side, column) => (
        <div key={side} className={`ambient-suits__col ambient-suits__col--${side}`}>
          {Array.from({ length: LANES }, (_, lane) => (
            <SuitGlyph
              key={`${side}-${lane}`}
              suit={SUITS[(lane + column * 2) % SUITS.length] ?? SUITS[0]}
              index={lane}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
