import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import TestShortcuts from '../ui/TestShortcuts';
import { copy } from '../ui/copy.js';
import { t } from '../i18n.js';
import { useBonusProgress } from '../features/bonus/useBonusProgress';
import { journeyState } from '../features/bonus/journeyState';
import { journeyCopy } from '../ui/journeyCopy';
import OriginalStartPage from './OriginalStartPage';
import { Banner, labels, Locale, PlayArrow, Souvenir } from './H10';

export default function StartPage() {
  const location = useLocation();
  if (new URLSearchParams(location.search).get('home') === 'original') return <OriginalStartPage />;
  return <PlayerHome />;
}

function PlayerHome() {
  const navigate = useNavigate();
  const location = useLocation();
  const menu = useRef<HTMLDialogElement>(null);
  const { progress } = useBonusProgress();
  const { completed, current, complete } = journeyState(progress);
  // Warm the next route while the player reads the home screen.
  const nextId=current?.id;
  useEffect(() => {
    const timer=window.setTimeout(() => {
      void import('./JourneyPage').catch(()=>undefined);
      if (nextId) {
        void import('./LegacyLevelPage').catch(()=>undefined);
        void import('../legacy/bootLevel').then(m=>m.preloadLegacyLevel(nextId)).catch(()=>undefined);
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [nextId]);
  const words = journeyCopy();
  const ui = labels();
  const play = current ? (completed ? ui.resume : ui.play) : ui.again;
  return (
    <main className="start-page start-page--player h10 h10-home">
      <div className="h10-scene">
        <div className="h10-top">
          <button
            type="button"
            className="h10-round h10-glass"
            aria-label={ui.menu}
            aria-haspopup="dialog"
            onClick={() => menu.current?.showModal()}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M3 5H21M3 12H21M3 19H21" />
            </svg>
          </button>
          <Locale />
        </div>
        <h1 className="h10-logo">
          <span className="h10-sr">HIRUNDU · {words.brand}</span>
          <Banner title={words.brand} home />
        </h1>
        <div className="h10-dock">
          <div className="start-page__resume h10-resume">
            {current ? (
              <>
                {current.name}
                <span>
                  {current.id} / {progress.length}
                </span>
              </>
            ) : complete ? (
              copy.complete
            ) : (
              words.journeyLink
            )}
          </div>
          <button
            type="button"
            className="start-page__play h10-play"
            data-resume={Boolean(current && completed)}
            onClick={() => navigate(current ? `/level/${current.id}` : '/journey')}
          >
            {play}
            <PlayArrow />
          </button>
          <nav className="h10-links" aria-label={words.journeyLink}>
            <Link to="/journey" aria-label={words.journeyLink}>
              <span>
                <Souvenir kind="map" />
              </span>
              <b>{ui.map}</b>
            </Link>
            <Link to="/bonus" state={{ fromIntro: true }} aria-label={copy.bonus}>
              <span>
                <Souvenir kind="cards" />
              </span>
              <b>{ui.cards}</b>
            </Link>
            <Link to="/passport" aria-label={words.passport}>
              <span>
                <Souvenir kind="book" />
              </span>
              <b>{ui.book}</b>
            </Link>
          </nav>
        </div>
        <dialog className="h10-dialog" ref={menu} aria-label={ui.menu}>
          <form method="dialog">
            <strong>{ui.menu}</strong>
            <button className="h10-round h10-glass" aria-label={ui.close}>
              ×
            </button>
          </form>
          <Link to="/card-trade">{copy.cardTrade}</Link>
          <Link to="/settings">{t('settings', 'Réglages')}</Link>
          <Link to="/guide">{ui.guide}</Link>
          {new URLSearchParams(location.search).has('debug') && <TestShortcuts />}
        </dialog>
      </div>
    </main>
  );
}
