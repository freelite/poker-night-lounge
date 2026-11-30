import { useId } from 'react';

export type ChipTone =
  | 'beige'
  | 'blue'
  | 'green'
  | 'black'
  | 'purple'
  | 'gold'
  | 'ruby'
  | 'platinum';

interface ToneSpec {
  face: string;
  light: string;
  body: string;
  deep: string;
  insert: string;
  text: string;
}

interface Denom {
  tone: ChipTone;
  value: number;
  label: string;
}

/** Casino denomination ladder: beige small chips up to platinum high rollers. */
export const DENOMS: readonly Denom[] = [
  { tone: 'beige', value: 5, label: '5' },
  { tone: 'blue', value: 10, label: '10' },
  { tone: 'green', value: 25, label: '25' },
  { tone: 'black', value: 100, label: '100' },
  { tone: 'purple', value: 500, label: '500' },
  { tone: 'gold', value: 1000, label: '1K' },
  { tone: 'ruby', value: 5000, label: '5K' },
  { tone: 'platinum', value: 25000, label: '25K' },
];

const TONES: Record<ChipTone, ToneSpec> = {
  beige: { face: '#c7b28c', light: '#f0e2c6', body: '#6c5837', deep: '#31250f', insert: '#e6d6b6', text: '#efe3c8' },
  blue: { face: '#2f6ec4', light: '#a5c8f4', body: '#153f77', deep: '#081f3d', insert: '#8fb8ec', text: '#f4f9ff' },
  green: { face: '#1f7a52', light: '#8fd9b4', body: '#0b4530', deep: '#04241a', insert: '#82cfa8', text: '#f0fff5' },
  black: { face: '#23262e', light: '#7b8391', body: '#0e1015', deep: '#04050a', insert: '#b9903f', text: '#f4cc74' },
  purple: { face: '#5b3287', light: '#b494d8', body: '#331a52', deep: '#170a29', insert: '#ae8ed4', text: '#f6ecff' },
  gold: { face: '#c8952f', light: '#f8e2a3', body: '#7a5410', deep: '#392704', insert: '#f3d98f', text: '#241703' },
  ruby: { face: '#a01f36', light: '#f0a0b0', body: '#5a0d1c', deep: '#29040b', insert: '#e79aa9', text: '#ffeef2' },
  platinum: { face: '#a9b4c0', light: '#f4f9ff', body: '#5b6672', deep: '#262d35', insert: '#e3edf7', text: '#1b2027' },
};

const VB_W = 56;
const CX = VB_W / 2;
const RX = 23.4;
const RY = 7.6;
const TH = 5.8;
const STEP = 6;
const TOP_PAD = 10;
const MAX_TABLE_CHIPS = 9;

function sidePath(cx: number, cy: number, rx: number, ry: number, th: number): string {
  return `M${cx - rx} ${cy} L${cx - rx} ${cy + th} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy + th} L${cx + rx} ${cy} Z`;
}

/** Vertical offset of the front edge of an ellipse at a horizontal offset. */
function frontEdge(dx: number, rx: number, ry: number): number {
  const ratio = Math.min(1, Math.abs(dx) / rx);
  return ry * Math.sqrt(Math.max(0, 1 - ratio * ratio));
}

/**
 * One overhead lamp above the felt: every stack throws a single soft shadow
 * that slides down and to the side. A tall stack stands further from the cloth,
 * so its shadow is longer, wider and fainter; a low stack barely marks it.
 */
function castShadow(chips: number): { dx: number; dy: number; spread: number; length: number } {
  const total = Math.max(1, chips);
  return {
    dx: 1.2 + total * 0.55,
    dy: 0.6 + total * 0.3,
    spread: 1 + total * 0.035,
    length: 1 + total * 0.07,
  };
}

/**
 * Build a stack for an amount the way a dealer would: small chips first, up to
 * 8–10 chips high; only above that height the stack is coloured up into black
 * (100), purple (500) and gold (1000+) chips.
 */
export function chipsForAmount(amount: number, maxChips = MAX_TABLE_CHIPS): Denom[] {
  const total = Math.max(0, Math.round(amount));
  if (total <= 0) return [];
  for (let start = 0; start < DENOMS.length; start += 1) {
    let rest = total;
    let count = 0;
    const pick: Denom[] = [];
    for (let index = start; index < DENOMS.length; index += 1) {
      const denom = DENOMS[index];
      const chips = Math.floor(rest / denom.value);
      if (chips > 0) {
        for (let extra = 0; extra < chips; extra += 1) pick.push(denom);
        count += chips;
        rest -= chips * denom.value;
      }
    }
    if (count > 0 && count <= maxChips) return pick;
  }
  return [DENOMS[DENOMS.length - 1]];
}

export interface ChipStackProps {
  amount?: number;
  count?: number;
  colors?: readonly ChipTone[];
  maxChips?: number;
  /** Pad the stack up to this many chips so every pot has one height. */
  minChips?: number;
  className?: string;
}

function stackTones({ amount, count, colors, maxChips, minChips }: ChipStackProps): ChipTone[] {
  if (amount !== undefined && amount > 0) {
    const built = chipsForAmount(amount, maxChips ?? MAX_TABLE_CHIPS).map((denom) => denom.tone);
    if (built.length > 0) {
      const floor = Math.max(0, minChips ?? 0);
      if (built.length < floor) {
        const last = built[built.length - 1];
        while (built.length < floor) built.push(last);
      }
      return built;
    }
  }
  const total = Math.max(1, Math.min(12, Math.max(count ?? 4, minChips ?? 0)));
  const palette: readonly ChipTone[] = colors && colors.length > 0 ? colors : ['beige', 'blue', 'green'];
  return Array.from({ length: total }, (_, index) => palette[index % palette.length]);
}

/** One smooth 3D disc: cylinder side with inlaid edge spots, glossy top cap. */
function Chip({
  index,
  cy,
  tone,
  uid,
}: {
  index: number;
  cy: number;
  tone: ChipTone;
  uid: string;
}): JSX.Element {
  const spec = TONES[tone];

  return (
    <g>
      <ellipse cx={CX} cy={cy + TH} rx={RX} ry={RY} fill={spec.deep} />
      <path d={sidePath(CX, cy, RX, RY, TH)} fill={`url(#ca-${uid}-${tone})`} />
      {[-3, -2, -1, 1, 2, 3].map((slot) => {
        const dx = slot * 6.5;
        const top = cy + frontEdge(dx, RX, RY) + 0.45;
        return (
          <rect
            key={`spot-${index}-${slot}`}
            x={CX + dx - 1.4}
            y={top + 0.85}
            width={2.3}
            height={Math.max(1.8, TH - 2.1)}
            rx={1.15}
            fill={spec.insert}
            opacity={0.46}
          />
        );
      })}
      <ellipse cx={CX} cy={cy} rx={RX} ry={RY} fill={`url(#ct-${uid}-${tone})`} />
      <ellipse
        cx={CX}
        cy={cy}
        rx={RX - 0.55}
        ry={RY - 0.45}
        fill="none"
        stroke={spec.deep}
        strokeOpacity={0.5}
        strokeWidth={0.9}
      />
      <ellipse
        cx={CX}
        cy={cy}
        rx={RX * 0.72}
        ry={RY * 0.72}
        fill="none"
        stroke={spec.insert}
        strokeOpacity={0.32}
        strokeWidth={0.9}
      />
      <ellipse cx={CX} cy={cy} rx={RX * 0.46} ry={RY * 0.52} fill={spec.deep} fillOpacity={0.34} />
      <ellipse
        cx={CX}
        cy={cy}
        rx={RX * 0.46}
        ry={RY * 0.52}
        fill="none"
        stroke={spec.light}
        strokeOpacity={0.16}
        strokeWidth={0.7}
      />
      <path
        d={`M${CX - RX * 0.95} ${cy - 0.3} A ${RX} ${RY} 0 0 1 ${CX - RX * 0.12} ${cy - RY * 0.95}`}
        fill="none"
        stroke="#fff"
        strokeOpacity={0.3}
        strokeWidth={1.05}
        strokeLinecap="round"
      />
      <ellipse cx={CX - 5} cy={cy - 2.3} rx={10.5} ry={2.4} fill="#fff" opacity={0.07} />
    </g>
  );
}

function ChipDefs({ tones, uid }: { tones: readonly ChipTone[]; uid: string }): JSX.Element {
  return (
    <defs>
      {tones.map((tone) => {
        const spec = TONES[tone];
        return (
          <g key={`def-${tone}`}>
            <linearGradient id={`ct-${uid}-${tone}`} x1="0.24" y1="0" x2="0.62" y2="1">
              <stop offset="0%" stopColor={spec.light} />
              <stop offset="46%" stopColor={spec.face} />
              <stop offset="100%" stopColor={spec.body} />
            </linearGradient>
            <linearGradient id={`ca-${uid}-${tone}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={spec.face} />
              <stop offset="58%" stopColor={spec.body} />
              <stop offset="100%" stopColor={spec.deep} />
            </linearGradient>
          </g>
        );
      })}
      <radialGradient id={`csh-${uid}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#000" stopOpacity="0.56" />
        <stop offset="46%" stopColor="#000" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#000" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

export function ChipStack(props: ChipStackProps): JSX.Element {
  const { className } = props;
  const rawId = useId();
  const uid = `s${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const tones = stackTones(props);
  const total = tones.length;
  const height = TOP_PAD + TH + RY * 2 + (total - 1) * STEP;
  const baseY = height - 2 - RY - TH;
  const used = Array.from(new Set(tones));
  const shadow = castShadow(total);
  /** Bare cloth sits at the bottom of the box: height - 2 is the contact line. */
  const floor = height - 2;

  return (
    <svg
      viewBox={`0 0 ${VB_W} ${height.toFixed(2)}`}
      className={className}
      aria-hidden="true"
      preserveAspectRatio="xMidYMax meet"
    >
      <ChipDefs tones={used} uid={uid} />
      {/* one long, faint penumbra leading away from the lamp */}
      <ellipse
        cx={CX + shadow.dx * 1.5}
        cy={floor + shadow.dy * 1.75}
        rx={(RX + 4) * shadow.spread}
        ry={4.1 * shadow.length}
        fill={`url(#csh-${uid})`}
        opacity={0.4}
      />
      {/* the core of the cast shadow, tucked right under the bottom chip */}
      <ellipse
        cx={CX + shadow.dx}
        cy={floor + shadow.dy}
        rx={(RX + 1.6) * shadow.spread}
        ry={3.5 * shadow.length}
        fill={`url(#csh-${uid})`}
        opacity={0.72}
      />
      {/* a tight contact line where chip meets velvet */}
      <ellipse cx={CX} cy={floor + 0.5} rx={RX * 0.95} ry={2.2} fill={`url(#csh-${uid})`} opacity={0.62} />
      {tones.map((tone, index) => (
        <Chip
          key={`chip-${index}`}
          index={index}
          cy={baseY - index * STEP}
          tone={tone}
          uid={uid}
        />
      ))}
    </svg>
  );
}

export interface ChipTowerProps {
  count?: number;
  tones?: readonly ChipTone[];
  className?: string;
}

const TOWER_W = 34;
const TOWER_CX = TOWER_W / 2;
const TOWER_RX = 14.2;
const TOWER_RY = 4.9;
const TOWER_TH = 4.4;
const TOWER_STEP = 4.5;
const TOWER_PAD = 3;

/** Slim, tall rail stack for the dealer: 10–12 expensive chips. */
export function ChipTower({ count = 10, tones = ['black', 'purple', 'gold'], className }: ChipTowerProps): JSX.Element {
  const rawId = useId();
  const uid = `t${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const total = Math.max(1, Math.min(12, count));
  const palette: readonly ChipTone[] = tones.length > 0 ? tones : ['gold'];
  const stack: ChipTone[] = Array.from({ length: total }, (_, index) => {
    const group = Math.min(palette.length - 1, Math.floor((index * palette.length) / total));
    return palette[group];
  });
  const height = TOWER_PAD + TOWER_TH + TOWER_RY * 2 + (total - 1) * TOWER_STEP;
  const baseY = height - 2 - TOWER_RY - TOWER_TH;
  const used = Array.from(new Set(stack));

  return (
    <svg
      viewBox={`0 0 ${TOWER_W} ${height.toFixed(2)}`}
      className={className}
      aria-hidden="true"
      preserveAspectRatio="xMidYMax meet"
    >
      <defs>
        {used.map((tone) => {
          const spec = TONES[tone];
          return (
            <g key={`tdef-${tone}`}>
              <linearGradient id={`tt-${uid}-${tone}`} x1="0.24" y1="0" x2="0.62" y2="1">
                <stop offset="0%" stopColor={spec.light} />
                <stop offset="46%" stopColor={spec.face} />
                <stop offset="100%" stopColor={spec.body} />
              </linearGradient>
              <linearGradient id={`ta-${uid}-${tone}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={spec.face} />
                <stop offset="58%" stopColor={spec.body} />
                <stop offset="100%" stopColor={spec.deep} />
              </linearGradient>
            </g>
          );
        })}
      </defs>

      {stack.map((tone, index) => {
        const spec = TONES[tone];
        const cy = baseY - index * TOWER_STEP;
        return (
          <g key={`tower-${index}`}>
            <ellipse cx={TOWER_CX} cy={cy + TOWER_TH} rx={TOWER_RX} ry={TOWER_RY} fill={spec.deep} />
            <path d={sidePath(TOWER_CX, cy, TOWER_RX, TOWER_RY, TOWER_TH)} fill={`url(#ta-${uid}-${tone})`} />
            {[-2, -1, 1, 2].map((slot) => {
              const dx = slot * 4.6;
              return (
                <rect
                  key={`tspot-${index}-${slot}`}
                  x={TOWER_CX + dx - 0.95}
                  y={cy + frontEdge(dx, TOWER_RX, TOWER_RY) + 0.95}
                  width={1.6}
                  height={Math.max(1.5, TOWER_TH - 1.9)}
                  rx={0.8}
                  fill={spec.insert}
                  opacity={0.46}
                />
              );
            })}
            <ellipse cx={TOWER_CX} cy={cy} rx={TOWER_RX} ry={TOWER_RY} fill={`url(#tt-${uid}-${tone})`} />
            <ellipse
              cx={TOWER_CX}
              cy={cy}
              rx={TOWER_RX - 0.45}
              ry={TOWER_RY - 0.35}
              fill="none"
              stroke={spec.deep}
              strokeOpacity={0.5}
              strokeWidth={0.75}
            />
            <ellipse
              cx={TOWER_CX}
              cy={cy}
              rx={TOWER_RX * 0.7}
              ry={TOWER_RY * 0.7}
              fill="none"
              stroke={spec.insert}
              strokeOpacity={0.3}
              strokeWidth={0.75}
            />
            <ellipse cx={TOWER_CX} cy={cy} rx={TOWER_RX * 0.46} ry={TOWER_RY * 0.5} fill={spec.deep} fillOpacity={0.4} />
            <path
              d={`M${TOWER_CX - TOWER_RX * 0.94} ${cy - 0.1} A ${TOWER_RX} ${TOWER_RY} 0 0 1 ${TOWER_CX - TOWER_RX * 0.1} ${cy - TOWER_RY * 0.94}`}
              fill="none"
              stroke="#fff"
              strokeOpacity={0.28}
              strokeWidth={0.85}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
