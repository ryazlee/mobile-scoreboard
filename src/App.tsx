import { useEffect, useRef, useState } from 'react';
import MakerCredit from './MakerCredit';
import SettingsPanel from './SettingsPanel';
import { trackPageview } from './analytics';
import { genderForPoint } from './gender';
import { appendHistory, getInitialState, persistState } from './storage';
import type { AppState, Settings, Team } from './types';

const vibrate = () => navigator.vibrate?.(50);

const stopPropagation = (fn: () => void) => (e: React.SyntheticEvent) => {
  e.stopPropagation();
  fn();
};

const teamLabel = (team: Team) => (team === 'red' ? 'Team A' : 'Team B');

const GearGlyph = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="3.1" stroke="currentColor" strokeWidth="1.9" />
    <path
      d="M19.4 13a7.9 7.9 0 0 0 0-2l1.8-1.4-1.7-2.9-2.1.5a8 8 0 0 0-1.5-.9l-.4-2.2h-3.4l-.4 2.2c-.5.2-1 .5-1.5.9l-2.1-.5-1.7 2.9L5.8 11a7.9 7.9 0 0 0 0 2l-1.8 1.4 1.7 2.9 2.1-.5c.5.4 1 .7 1.5.9l.4 2.2h3.4l.4-2.2c.5-.2 1-.5 1.5-.9l2.1.5 1.7-2.9L19.4 13Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

const ScorePanel = ({
  color,
  score,
  onScore,
  onDecrement,
}: {
  color: string;
  score: number;
  onScore: () => void;
  onDecrement: () => void;
}) => {
  const [bumpKey, setBumpKey] = useState(0);
  const prevScore = useRef(score);

  useEffect(() => {
    if (prevScore.current !== score) {
      prevScore.current = score;
      setBumpKey((k) => k + 1);
    }
  }, [score]);

  return (
    <div className="score-panel" style={{ backgroundColor: color }} onClick={onScore}>
      <span key={bumpKey} className={`score-value${bumpKey > 0 ? ' is-bump' : ''}`}>
        {score}
      </span>
      <button
        type="button"
        className="score-minus"
        aria-label="Decrease score"
        onClick={stopPropagation(onDecrement)}
      >
        −
      </button>
    </div>
  );
};

const App = () => {
  const [state, setState] = useState<AppState>(getInitialState);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [landscape, setLandscape] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(orientation: landscape)').matches,
  );
  const tapTimeoutRef = useRef<number | null>(null);
  const tappedTeamRef = useRef<Team | null>(null);

  useEffect(() => {
    trackPageview();
  }, []);

  useEffect(() => {
    persistState(state);
  }, [state]);

  useEffect(() => {
    const mq = window.matchMedia('(orientation: landscape)');
    const onChange = () => setLandscape(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (tapTimeoutRef.current !== null) {
        window.clearTimeout(tapTimeoutRef.current);
      }
    };
  }, []);

  const mutate = (updater: (prev: AppState) => AppState) => {
    setState(updater);
  };

  const updateScore = (team: Team, delta: number) => {
    mutate((prev) => {
      const nextScore = Math.max(0, prev[team] + delta);
      if (nextScore === prev[team]) return prev;
      const action = delta > 0 ? 'score_up' : 'score_down';
      const detail = `${teamLabel(team)} ${prev[team]} → ${nextScore}`;
      return {
        ...prev,
        [team]: nextScore,
        history: appendHistory(prev.history, action, detail),
      };
    });
    vibrate();
  };

  const reset = () => {
    if (!confirm('Reset scores?')) return;
    mutate((prev) => ({
      ...prev,
      red: 0,
      blue: 0,
      history: appendHistory(prev.history, 'reset', `Was ${prev.red}–${prev.blue}`),
    }));
  };

  const swap = () => {
    mutate((prev) => ({
      ...prev,
      swapped: !prev.swapped,
      history: appendHistory(prev.history, 'swap', prev.swapped ? 'Restored sides' : 'Sides swapped'),
    }));
  };

  const handleScoreTap = (team: Team) => {
    if (tapTimeoutRef.current !== null) {
      window.clearTimeout(tapTimeoutRef.current);
      tapTimeoutRef.current = null;
      tappedTeamRef.current = null;
      swap();
      vibrate();
      return;
    }

    tappedTeamRef.current = team;
    tapTimeoutRef.current = window.setTimeout(() => {
      if (tappedTeamRef.current) {
        updateScore(tappedTeamRef.current, 1);
      }
      tapTimeoutRef.current = null;
      tappedTeamRef.current = null;
    }, 200);
  };

  const changeSettings = (next: Settings, detail?: string) => {
    mutate((prev) => {
      let history = prev.history;
      if (detail) {
        const last = history[0];
        const duplicate =
          last?.action === 'settings' && last.detail === detail && Date.now() - last.at < 2000;
        if (!duplicate) {
          history = appendHistory(history, 'settings', detail);
        }
      }
      return { ...prev, settings: next, history };
    });
  };

  const clearHistory = () => {
    mutate((prev) => ({
      ...prev,
      history: appendHistory([], 'clear_history', 'History cleared'),
    }));
  };

  const total = state.red + state.blue;
  const { settings } = state;
  const gender =
    settings.sport === 'ultimate' ? genderForPoint(settings.genderPattern, total) : null;
  const switchEvery = settings.switchEvery;
  const isSwitchPoint =
    settings.sport === 'volleyball' && switchEvery > 0 && total > 0 && total % switchEvery === 0;
  const pointsToSwitch =
    settings.sport === 'volleyball' && switchEvery > 0
      ? (switchEvery - (total % switchEvery)) % switchEvery || switchEvery
      : null;

  const boardClass = [
    'board relative flex h-dvh w-dvw overflow-hidden select-none touch-none',
    landscape ? 'is-landscape' : '',
    state.swapped ? 'is-swapped flex-col-reverse landscape:flex-row-reverse' : 'flex-col landscape:flex-row',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={boardClass}>
      <ScorePanel
        color={settings.redColor}
        score={state.red}
        onScore={() => handleScoreTap('red')}
        onDecrement={() => updateScore('red', -1)}
      />
      <ScorePanel
        color={settings.blueColor}
        score={state.blue}
        onScore={() => handleScoreTap('blue')}
        onDecrement={() => updateScore('blue', -1)}
      />

      <div className="board-seam" aria-hidden="true" />

      <div className="board-toolbar pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 pt-[max(0.85rem,env(safe-area-inset-top))] safe-area">
        <button
          type="button"
          className="settings-btn pointer-events-auto"
          aria-label="Open settings"
          onClick={stopPropagation(() => setSettingsOpen(true))}
        >
          <GearGlyph />
          <span className="settings-btn__label">Settings</span>
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="ghost-btn ghost-btn--chip pointer-events-auto"
            onClick={stopPropagation(swap)}
          >
            Swap
          </button>
          <button
            type="button"
            className="ghost-btn ghost-btn--chip pointer-events-auto"
            onClick={stopPropagation(reset)}
          >
            Reset
          </button>
        </div>
      </div>

      {gender && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
          <div className="sport-chip">
            <span className="sport-chip__label">Gender</span>
            <span className="sport-chip__value">{gender.label}</span>
            <span className="sport-chip__meta">{settings.genderPattern}</span>
          </div>
        </div>
      )}

      {settings.sport === 'volleyball' && switchEvery > 0 && (
        <div className="pointer-events-none absolute left-1/2 top-[max(4.5rem,calc(env(safe-area-inset-top)+3.5rem))] z-10 -translate-x-1/2 landscape:top-auto landscape:bottom-[max(5rem,calc(env(safe-area-inset-bottom)+4rem))]">
          <div className={`switch-hint${isSwitchPoint ? ' is-alert' : ''}`}>
            {isSwitchPoint ? 'Switch sides' : `Switch in ${pointsToSwitch}`}
          </div>
        </div>
      )}

      <MakerCredit />

      <SettingsPanel
        open={settingsOpen}
        settings={settings}
        history={state.history}
        onClose={() => setSettingsOpen(false)}
        onChangeSettings={changeSettings}
        onClearHistory={clearHistory}
      />
    </div>
  );
};

export default App;
