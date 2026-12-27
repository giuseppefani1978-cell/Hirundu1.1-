import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBonusProgress } from '../features/bonus/useBonusProgress';
import { journeyState, stageFamily, stageState } from '../features/bonus/journeyState';
import { journeyCopy } from '../ui/journeyCopy';
import ReplayGoal from '../features/bonus/ReplayGoal';
import { copy } from '../ui/copy.js';
import { Banner, labels, Locale, PlayArrow } from './H10';
import './JourneyPage.css';

// Percentage positions within the map. The trail and the buttons share the same anchors.
// A position never determines whether a level is available.
const stops = [
  [22, 90],
  [43, 80],
  [58, 68],
  [76, 54],
  [47, 44],
  [68, 33],
  [36, 24],
  [52, 12],
  [80, 7],
];
const bends = [
  '23 82 32 80',
  '65 80 68 75',
  '76 65 80 60',
  '70 49 53 50',
  '40 38 61 39',
  '65 27 44 31',
  '28 17 42 17',
  '68 7 72 13',
];
const trail = stops.map(([x, y], i) => (i ? `C${bends[i - 1]} ${x} ${y}` : `M${x} ${y}`)).join(' ');

export default function JourneyPage() {
  const { progress, unlockedKeys } = useBonusProgress();
  const { completed, current, complete } = journeyState(progress);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = progress.find((entry) => entry.id === selectedId) ?? current ?? progress[0];
  const navigate = useNavigate();
  const details = useRef<HTMLDialogElement>(null);
  const words = journeyCopy();
  const ui = labels();
  if (!selected) return null;
  const selectedState = stageState(selected, current?.id);
  const rewardUnlocked = unlockedKeys.includes(selected.key);
  const canPlay = selected.done || selected.unlocked;
  const place = selectedState === 'future' ? words.secret : selected.name;
  const description =
    selectedState === 'future'
      ? words.locked
      : rewardUnlocked
        ? words.reward
        : selected.done
          ? words.pendingReward
          : words.mission;
  return (
    <main id="hirundu-parcours" className="journey-page h10 h10-map">
      <div className="h10-scene hp-phone">
        <nav className="h10-top" aria-label={copy.home}>
          <Link className="h10-round h10-glass" to="/" aria-label={copy.home}>
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M11 4L3 12L11 20M4 12H21" />
            </svg>
          </Link>
          <Locale />
        </nav>
        <header className="hp-header">
          <h1>
            <span className="h10-sr">{words.journeyLink}</span>
            <Banner title={words.journeyLink} />
          </h1>
          <div className="hp-summary">
            <span
              role="progressbar"
              aria-valuenow={completed}
              aria-valuemax={progress.length}
              aria-valuemin={0}
              aria-label={words.completed}
            >
              <span aria-hidden="true">★</span> {completed} / {progress.length}
            </span>
            <Link to="/bonus" state={{ fromIntro: true }}>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinejoin="round"
              >
                <path d="M2 5L9 7L15 4L22 6V20L15 18L9 21L2 19ZM9 7V21M15 4V18" />
              </svg>
              {unlockedKeys.length} <span className="h10-sr">{words.cards}</span>
            </Link>
          </div>
        </header>
        <div className="hp-world">
          <svg className="hp-trail" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d={trail} stroke="#8b460c" strokeOpacity=".65" strokeWidth="2.55" />
            <path d={trail} stroke="#ffdc72" strokeWidth="2.1" />
            <path d={trail} stroke="#fff9db" strokeWidth="1.48" />
          </svg>
          <ol className="hp-journey" aria-label={words.journey}>
            {progress.map((entry) => {
              const state = stageState(entry, current?.id),
                family = stageFamily(entry.id);
              const [x, y] = stops[entry.id - 1];
              return (
                <li key={entry.id} className={`hp-step hp-${state}`} style={{ left: x + '%', top: y + '%' }}>
                  <button
                    type="button"
                    aria-pressed={selected.id === entry.id}
                    aria-current={state === 'current' ? 'step' : undefined}
                    aria-label={`${copy.level} ${entry.id}, ${words[state]}, ${state === 'future' ? words.secret : entry.name}, ${words.modes[family]}`}
                    onClick={() => setSelectedId(entry.id)}
                  >
                    <span className="hp-medallion" aria-hidden="true">
                      {entry.id}
                      {state === 'done' && <span className="hp-state-mark">✓</span>}
                      {state === 'future' && (
                        <svg className="hp-state-mark" viewBox="0 0 20 20" fill="currentColor">
                          <rect x="4" y="9" width="12" height="9" rx="2" />
                          <path
                            d="M6 10V7a4 4 0 0 1 8 0v3"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                          />
                        </svg>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <section className="hp-detail" aria-live="polite" aria-atomic="true">
          <button
            type="button"
            className="hp-info"
            aria-haspopup="dialog"
            aria-label={ui.info}
            onClick={() => details.current?.showModal()}
          >
            i
          </button>
          <p className="hp-mode">
            {copy.level} {selected.id} · {words.modes[stageFamily(selected.id)]}
          </p>
          <h2>{place}</h2>
          <button
            id="hp-play"
            className="h10-play"
            type="button"
            disabled={!canPlay}
            aria-label={!canPlay ? words.unavailable + '. ' + description : undefined}
            onClick={() => {
              if (canPlay) navigate(`/level/${selected.id}`);
            }}
          >
            {!canPlay ? (
              <span className="hp-hint">{description}</span>
            ) : selected.done ? (
              words.replay
            ) : completed === 0 ? (
              words.start
            ) : (
              words.play
            )}
            {canPlay && <PlayArrow />}
          </button>
          {rewardUnlocked && selectedState !== 'future' && (
            <Link className="hp-card-link" to={`/poi/${selected.key}/realmap`}>
              {words.viewMap} →
            </Link>
          )}
        </section>
        <dialog className="h10-dialog" ref={details} aria-labelledby="hp-name">
          <form method="dialog">
            <strong>
              {copy.level} {selected.id}
            </strong>
            <button className="h10-round h10-glass" aria-label={ui.close}>
              ×
            </button>
          </form>
          <h2 id="hp-name">{place}</h2>
          <p>
            {words[selectedState]} · {words.modes[stageFamily(selected.id)]}
          </p>
          <p id="hp-description">{description}</p>
          {complete && <p>{words.all}</p>}
          {selected.done && <ReplayGoal key={selected.id} level={selected.id} />}
        </dialog>
      </div>
    </main>
  );
}
