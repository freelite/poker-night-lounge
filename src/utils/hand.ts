import type { Card, HandCategory, HandResult } from '../types/poker';
import { evaluateHand } from '../engine/pokerEngine';

export const HAND_ORDER: readonly HandCategory[] = [
  'royal-flush',
  'straight-flush',
  'four-of-a-kind',
  'full-house',
  'flush',
  'straight',
  'three-of-a-kind',
  'two-pair',
  'pair',
  'high-card',
] as const;

export function evaluateCurrent(hole: Card[], community: Card[]): HandCategory | null {
  return currentHand(hole, community)?.category ?? null;
}

/** The real five-card hand the player holds right now (hole + board). */
export function currentHand(hole: Card[], community: Card[]): HandResult | null {
  if (hole.length < 2) return null;
  return evaluateHand([...hole, ...community]);
}

export function compareCategory(a: HandCategory | null, b: HandCategory): number {
  if (!a) return -1;
  if (a === b) return 0;
  const ai = HAND_ORDER.indexOf(a);
  const bi = HAND_ORDER.indexOf(b);
  if (ai < 0 || bi < 0) return 0;
  return ai < bi ? 1 : -1;
}
