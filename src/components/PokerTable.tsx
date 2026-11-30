import { useEffect, useMemo, useRef, useState } from 'react';
import type { FeltTheme, TableState } from '../types/poker';
import type { ActionInput } from '../engine/pokerEngine';
import { humanSeat } from '../engine/pokerEngine';
import { sound } from '../utils/sound';
import { currentHand } from '../utils/hand';
import { normalizeTable } from '../utils/tableGuard';
import { useGame } from '../store/gameStore';
import { TableTopBar } from './table/TableTopBar';
import { TableArena } from './table/TableArena';
import { TableBottom } from './table/TableBottom';
import { SettingsModal } from './table/SettingsModal';

export interface PokerTableProps {
  table: TableState;
  felt: FeltTheme;
  onAction: (input: ActionInput) => void;
  onLeave: () => void;
  onFeltChange: (felt: FeltTheme) => void;
}

export function PokerTable({
  table: rawTable,
  felt,
  onAction,
  onLeave,
}: PokerTableProps): JSX.Element {
  const { sitOut, observer, toggleSitOut, toggleObserver } = useGame();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const table = useMemo(() => normalizeTable(rawTable) ?? rawTable, [rawTable]);
  const human = humanSeat(table);

  const currentCategory = useMemo(
    () => (human ? currentHand(human.holeCards, table.community) : null),
    [human, table.community],
  );

  const isHumanTurn = Boolean(
    human &&
      table.activeSeatId === human.id &&
      table.status === 'playing' &&
      !observer &&
      !sitOut,
  );
  const [secondsLeft, setSecondsLeft] = useState(0);
  const tickedSecond = useRef(0);

  useEffect(() => {
    if (!isHumanTurn) {
      setSecondsLeft(0);
      tickedSecond.current = 0;
      return undefined;
    }
    const read = (): void => {
      const left = Math.ceil((table.turnDurationMs - (Date.now() - table.turnStartedAt)) / 1000);
      setSecondsLeft(left > 0 ? left : 0);
    };
    read();
    const timer = window.setInterval(read, 240);
    return () => window.clearInterval(timer);
  }, [isHumanTurn, table.turnStartedAt, table.turnDurationMs]);

  useEffect(() => {
    if (!isHumanTurn) return;
    if (secondsLeft <= 5 && secondsLeft > 0 && secondsLeft !== tickedSecond.current) {
      tickedSecond.current = secondsLeft;
      sound.tick();
    }
  }, [secondsLeft, isHumanTurn]);

  return (
    <section className={`tscreen ${observer ? 'is-observer' : ''}`}>
      <TableTopBar onOpenSettings={() => setSettingsOpen(true)} onLeave={onLeave} />

      <div className="tscreen__arena">
        <TableArena
          table={table}
          felt={felt}
          sitOut={sitOut}
          observer={observer}
          onSitBack={toggleObserver}
        />
      </div>

      <TableBottom
        table={table}
        sitOut={sitOut}
        observer={observer}
        currentCategory={currentCategory?.category ?? null}
        currentHand={currentCategory}
        holeCards={human?.holeCards ?? []}
        onAction={onAction}
        onToggleSitOut={toggleSitOut}
      />

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </section>
  );
}
