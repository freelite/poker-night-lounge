import { DailyBonusModal } from './components/DailyBonusModal';
import { AmbientSuitBackdrop } from './components/AmbientSuitBackdrop';
import { ClubWallpaper } from './components/ClubWallpaper';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LobbyScreen } from './components/LobbyScreen';
import { PokerTable } from './components/PokerTable';
import { I18nProvider, useI18n } from './i18n/I18nProvider';
import { GameProvider, useGame } from './store/gameStore';

function Toast(): JSX.Element | null {
  const { toast } = useGame();
  const { t } = useI18n();
  if (!toast) return null;
  return (
    <div className="toast" key={toast.id} role="status">
      <span className="toast__dot" aria-hidden="true" />
      {t(toast.key, toast.params)}
    </div>
  );
}

function Shell(): JSX.Element {
  const { settings, screen, table, act, leaveTable, setFelt } = useGame();

  return (
    <I18nProvider language={settings.language}>
      <div className="app-shell" data-screen={screen}>
        <div className="app-backdrop" aria-hidden="true">
          <ClubWallpaper />
          <span className="app-backdrop__glow app-backdrop__glow--gold" />
          <span className="app-backdrop__glow app-backdrop__glow--neon" />
          <span className="app-backdrop__grid" />
        </div>

        {screen === 'lobby' && <Header />}

        <AmbientSuitBackdrop />

        <main className="app-main">
          <ErrorBoundary scope="screen" resetKey={`${screen}:${table?.handNumber ?? 0}`}>
            {screen === 'table' && table ? (
              <PokerTable
                table={table}
                felt={settings.felt}
                onAction={act}
                onLeave={leaveTable}
                onFeltChange={setFelt}
              />
            ) : (
              <LobbyScreen />
            )}
          </ErrorBoundary>
        </main>

        <DailyBonusModal />
        <Toast />
      </div>
    </I18nProvider>
  );
}

export default function App(): JSX.Element {
  return (
    <ErrorBoundary scope="app">
      <GameProvider>
        <Shell />
      </GameProvider>
    </ErrorBoundary>
  );
}

