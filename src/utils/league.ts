import type { LeagueTier } from '../types/poker';

export const LEAGUE_TIERS: readonly LeagueTier[] = [
  'bronze',
  'silver',
  'gold',
  'platinum',
  'diamond',
] as const;

/** Стабильный цвет лиги для любого ника: одинаковый при каждом рендере и сессии. */
export function leagueOfName(name: string): LeagueTier {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  }
  return LEAGUE_TIERS[hash % LEAGUE_TIERS.length] ?? 'bronze';
}
