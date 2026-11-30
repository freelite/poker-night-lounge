import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { HandCategory, TableLogEntry, TableState } from '../../types/poker';
import { useGame } from '../../store/gameStore';
import { useI18n } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n/translations';
import { formatTime } from '../../utils/format';
import { Avatar } from '../Avatar';
import { ChatBubbleIcon, GlobeIcon, LayersIcon, SendIcon, UsersIcon } from '../icons/Icons';
import { leagueOfName } from '../../utils/league';
import { CombosPanel } from './CombosPanel';

export interface ChatDockProps {
  table: TableState;
  currentCategory: HandCategory | null;
  tab: MainTab;
}

export type MainTab = 'friends' | 'general' | 'table' | 'combos';

export interface ChatTabsProps {
  tab: MainTab;
  onTab: (tab: MainTab) => void;
}

/**
 * Stage 44: five equals in the top strip — «Друзья», both live channels and
 * «Комбинации» now stand on the same level right after «Отойти».
 */
export function ChatTabs({ tab, onTab }: ChatTabsProps): JSX.Element {
  const { t } = useI18n();
  const { friends } = useGame();

  return (
    <>
      <div className="tstrip__tabs" role="tablist" aria-label={t('chat.title')}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'friends'}
          className={`chatdock__tab ${tab === 'friends' ? 'is-active' : ''}`}
          onClick={() => onTab('friends')}
        >
          <UsersIcon className="chatdock__tab-icon" />
          {t('chat.friends')}
          <span className="chatdock__tab-count">
            {friends.filter((friend) => friend.online).length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'general'}
          className={`chatdock__tab ${tab === 'general' ? 'is-active' : ''}`}
          onClick={() => onTab('general')}
        >
          <ChatBubbleIcon className="chatdock__tab-icon" />
          {t('chat.general')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'table'}
          className={`chatdock__tab ${tab === 'table' ? 'is-active' : ''}`}
          onClick={() => onTab('table')}
        >
          <GlobeIcon className="chatdock__tab-icon" />
          {t('chat.table')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'combos'}
          className={`chatdock__tab ${tab === 'combos' ? 'is-active' : ''}`}
          onClick={() => onTab('combos')}
        >
          <LayersIcon className="chatdock__tab-icon" />
          {t('chat.combos')}
        </button>
      </div>
    </>
  );
}

interface FeedItem {
  id: string;
  author: string;
  avatarId: string;
  text: string;
  at: number;
  self: boolean;
  system: boolean;
}

/** Every player name inside a log line: bold, painted in the colour of their league. */
function logLine(text: string, names: readonly string[]): JSX.Element | string {
  const known = names.filter(Boolean).sort((a, b) => b.length - a.length);
  if (known.length === 0) return text;
  const parts: (JSX.Element | string)[] = [];
  let rest = text;
  let key = 0;
  while (rest.length > 0) {
    let hitAt = -1;
    let hitName = '';
    for (const name of known) {
      const at = rest.indexOf(name);
      if (at >= 0 && (hitAt < 0 || at < hitAt)) {
        hitAt = at;
        hitName = name;
      }
    }
    if (hitAt < 0) {
      parts.push(rest);
      break;
    }
    if (hitAt > 0) parts.push(rest.slice(0, hitAt));
    parts.push(
      <b key={`n-${key}`} className={`chat__name is-${leagueOfName(hitName)}`}>
        {hitName}
      </b>,
    );
    key += 1;
    rest = rest.slice(hitAt + hitName.length);
  }
  return <>{parts}</>;
}

export function ChatDock({ table, currentCategory, tab }: ChatDockProps): JSX.Element {
  const { chatGeneral, chatTable, friends, sendChat, inviteFriend, profile } = useGame();
  const { t } = useI18n();
  const [draft, setDraft] = useState('');
  const feedRef = useRef<HTMLDivElement | null>(null);

  const logText = (entry: TableLogEntry): string => {
    const params: Record<string, string | number> = { ...(entry.params ?? {}) };
    if (typeof params.hand === 'string') params.hand = t(params.hand as TranslationKey);
    return t(entry.textKey as TranslationKey, params);
  };

  const generalFeed = useMemo<FeedItem[]>(
    () =>
      chatGeneral.map((message) => ({
        id: message.id,
        author: message.author,
        avatarId: message.avatarId,
        text: message.text,
        at: message.at,
        self: message.self,
        system: false,
      })),
    [chatGeneral],
  );

  const tableFeed = useMemo<FeedItem[]>(() => {
    const messages: FeedItem[] = chatTable.map((message) => ({
      id: message.id,
      author: message.author,
      avatarId: message.avatarId,
      text: message.text,
      at: message.at,
      self: message.self,
      system: false,
    }));
    const logs: FeedItem[] = table.log.slice(-14).map((entry) => ({
      id: `log-${entry.id}`,
      author: '',
      avatarId: 'a2',
      text: logText(entry),
      at: entry.at,
      self: entry.seatId === 'human',
      system: true,
    }));
    return [...logs, ...messages].sort((a, b) => a.at - b.at);
  }, [chatTable, table.log, t]);

  const activeFeed = tab === 'general' ? generalFeed : tableFeed;
  const isChat = tab === 'general' || tab === 'table';
  const playerNames = useMemo(
    () => table.seats.map((seat) => seat.name).filter(Boolean),
    [table.seats],
  );
  const lastId = activeFeed.length > 0 ? activeFeed[activeFeed.length - 1]?.id ?? '' : '';

  /** The feed is nailed to the newest line: no drift upward, ever. */
  const pinToBottom = useCallback((smooth = false) => {
    const node = feedRef.current;
    if (!node) return;
    const top = node.scrollHeight - node.clientHeight;
    if (top <= 0) {
      node.scrollTop = 0;
      return;
    }
    if (smooth) node.scrollTo({ top, behavior: 'smooth' });
    else node.scrollTop = top;
  }, []);

  useLayoutEffect(() => {
    pinToBottom();
    const raf = window.requestAnimationFrame(() => pinToBottom());
    return () => window.cancelAnimationFrame(raf);
  }, [pinToBottom, tab, lastId, activeFeed.length]);

  useEffect(() => {
    const node = feedRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => pinToBottom());
    observer.observe(node);
    return () => observer.disconnect();
  }, [pinToBottom, tab]);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    sendChat(tab === 'general' ? 'general' : 'table', text);
    setDraft('');
  };

  return (
    <section className="chatdock">
      <div className="chatdock__body">
        {tab === 'friends' && (
          <div className="friends">
            <div className="friends__head">
              <span className="friends__title">{t('friends.title')}</span>
              <span className="friends__online">
                {friends.filter((friend) => friend.online).length} {t('friends.online')}
              </span>
            </div>
            <ul className="friends__list">
              {friends.map((friend) => (
                <li key={friend.id} className={`friend ${friend.online ? 'is-online' : ''}`}>
                  <span className="friend__avatar">
                    <Avatar id={friend.avatarId} className="friend__avatar-img" />
                    <span className={`friend__dot ${friend.online ? 'is-on' : ''}`} />
                  </span>
                  <span className="friend__body">
                    <span className="friend__name">{friend.name}</span>
                    <span className="friend__room">{t(friend.roomKey as TranslationKey)}</span>
                  </span>
                  <span className={`friend__status ${friend.online ? 'is-on' : ''}`}>
                    {friend.online ? t('friends.online') : t('friends.offline')}
                  </span>
                  <button
                    type="button"
                    className="friend__invite"
                    onClick={() => inviteFriend(friend.id)}
                  >
                    {t('friends.invite')}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {isChat && (
          <div className="chat">
            <div className="chat__feed" ref={feedRef}>
              {activeFeed.length === 0 && <p className="chat__empty">{t('chat.empty')}</p>}
              {activeFeed.map((item) => (
                <div
                  key={item.id}
                  className={`chat__msg ${item.self ? 'is-self' : ''} ${item.system ? 'is-system' : ''}`}
                >
                  <time className="chat__time" dateTime={new Date(item.at).toISOString()}>
                    {formatTime(item.at)}
                  </time>
                  {!item.system && <Avatar id={item.avatarId} className="chat__avatar" />}
                  <div className="chat__bubble">
                    {!item.system && (
                      <span className="chat__head">
                        <span
                          className={`chat__author ${
                            item.self ? `is-${profile.league}` : `is-${leagueOfName(item.author)}`
                          }`}
                        >
                          {item.self ? profile.nickname : item.author}
                        </span>
                      </span>
                    )}
                    <span className="chat__text">
                      {item.system ? logLine(item.text, playerNames) : item.text}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <form className="chat__form" onSubmit={submit}>
              <input
                className="chat__input"
                value={draft}
                maxLength={240}
                placeholder={t('chat.placeholder')}
                onChange={(event) => setDraft(event.target.value)}
                aria-label={t('chat.placeholder')}
              />
              <button type="submit" className="chat__send" aria-label={t('chat.send')}>
                <SendIcon className="chat__send-icon" />
                <span>{t('chat.send')}</span>
              </button>
            </form>
          </div>
        )}

        {tab === 'combos' && <CombosPanel current={currentCategory} />}
      </div>
    </section>
  );
}
