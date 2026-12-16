import { useEffect, useRef, useState } from 'react';
import MakerCredit from './MakerCredit';
import SettingsPanel from './SettingsPanel';
import { trackPageview } from './analytics';
import { appendHistory, getInitialState, persistState } from './storage';
import type { AppState, Settings, Team } from './types';

const vibrate = () => navigator.vibrate?.(50);

const stopPropagation = (fn: () => void) => (e: React.SyntheticEvent) => {
  e.stopPropagation();
  fn();
};

const teamLabel = (team: Team) => (team === 'red' ? 'Team A' : 'Team B');

const currentGender = (pattern: string, totalPoints: number): string | null => {
  const cleaned = pattern.toUpperCase().replace(/[^FM]/g, '');
  if (!cleaned) return null;
  return cleaned[totalPoints % cleaned.length] ?? null;
};

const ScorePanel = ({
  color,
  score,
  onClick,
}: {
  color: string;
  score: number;
  onClick: () => void;
}) => (
  <div
    className="flex-1 flex items-center justify-center transition-[filter] duration-200 cursor-pointer select-none active:brightness-90"
    style={{ backgroundColor: color }}
    onClick={onClick}
  >
    <span className="text-[35vw] landscape:text-[20vw] font-black text-white tabular-nums drop-shadow-2xl">
      {score}
    </span>
  </div>
);

const ControlButton = ({
  children,
  onClick,
  className = '',
  'aria-label': ariaLabel,
}: {
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
  'aria-label'?: string;
}) => (
  <button
    type="button"
    aria-label={ariaLabel}
    className={`inline-flex min-h-10 min-w-10 items-center justify-center px-3 py-2 text-white/90 font-semibold text-xs tracking-[0.16em] transition-opacity duration-150 hover:opacity-100 active:opacity-60 ${className}`}
    onClick={stopPropagation(onClick)}
  >
    {children}
  </button>
);

const MinusGlyph = () => <span aria-hidden="true" className="block h-0.5 w-5 rounded-full bg-white/90" />;

const GearGlyph = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
    <path
      d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <path
      d="M19.4 13.5a7.8 7.8 0 0 0 .05-1.5l1.7-1.3-1.6-2.8-2 .5a7.6 7.6 0 0 0-1.3-.8l-.4-2.1h-3.2l-.4 2.1c-.45.2-.88.47-1.28.78l-2-.5-1.6 2.8 1.7 1.3c-.03.5-.03 1 0 1.5l-1.7 1.3 1.6 2.8 2-.5c.4.31.83.58 1.28.78l.4 2.1h3.2l.4-2.1c.45-.2.88-.47 1.28-.78l2 .5 1.6-2.8-1.7-1.3Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

const App = () => {
  const [state, setState] = useState<AppState>(getInitialState);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const tapTimeoutRef = useRef<number | null>(null);
  const tappedTeamRef = useRef<Team | null>(null);

  useEffect(() => {
    trackPageview();
  }, []);

  useEffect(() => {
    persistState(state);
  }, [state]);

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
  const gender = settings.sport === 'ultimate' ? currentGender(settings.genderPattern, total) : null;
  const switchEvery = settings.switchEvery;
  const isSwitchPoint =
    settings.sport === 'volleyball' && switchEvery > 0 && total > 0 && total % switchEvery === 0;
  const pointsToSwitch =
    settings.sport === 'volleyball' && switchEvery > 0
      ? (switchEvery - (total % switchEvery)) % switchEvery || switchEvery
      : null;

  const containerClass = `relative flex h-dvh w-dvw overflow-hidden select-none touch-none ${
    state.swapped ? 'flex-col-reverse landscape:flex-row-reverse' : 'flex-col landscape:flex-row'
  }`;

  return (
    <div className={containerClass}>
      <ScorePanel
        color={settings.redColor}
        score={state.red}
        onClick={() => handleScoreTap('red')}
      />
      <ScorePanel
        color={settings.blueColor}
        score={state.blue}
        onClick={() => handleScoreTap('blue')}
      />

      {/* Top controls */}
      <div className="absolute top-6 inset-x-0 px-4 z-10 flex items-start justify-between pointer-events-none">
        <ControlButton
          onClick={() => setSettingsOpen(true)}
          className="pointer-events-auto rounded-full bg-black/25 backdrop-blur-sm"
          aria-label="Open settings"
        >
          <GearGlyph />
        </ControlButton>

        <ControlButton onClick={reset} className="pointer-events-auto text-[11px] rounded-full bg-black/25 backdrop-blur-sm">
          RESET
        </ControlButton>
      </div>

      {/* Sport overlays */}
      {gender && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
          <div className="flex min-w-[5.5rem] flex-col items-center gap-0.5 rounded-2xl bg-black/40 px-5 py-3 shadow-lg backdrop-blur-md">
            <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/65">
              Gender
            </span>
            <span className="text-4xl font-black leading-none tracking-wide text-white">{gender}</span>
            <span className="font-mono text-[10px] tracking-[0.24em] text-white/50">
              {settings.genderPattern}
            </span>
          </div>
        </div>
      )}

      {settings.sport === 'volleyball' && switchEvery > 0 && (
        <div className="pointer-events-none absolute left-1/2 top-20 z-10 -translate-x-1/2 landscape:top-auto landscape:bottom-24">
          <div
            className={`rounded-full px-4 py-2 text-center backdrop-blur-md transition ${
              isSwitchPoint
                ? 'bg-amber-400/95 text-zinc-950 shadow-lg shadow-amber-500/30'
                : 'bg-black/30 text-white/80'
            }`}
          >
            {isSwitchPoint ? (
              <span className="text-xs font-black uppercase tracking-[0.2em]">Switch sides</span>
            ) : (
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                Switch in {pointsToSwitch} pt{pointsToSwitch === 1 ? '' : 's'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Bottom Floating Control Dock */}
      <div className="absolute inset-x-0 bottom-6 px-4 z-10 flex justify-center safe-area">
        <div className="flex items-center gap-7 rounded-full bg-black/25 px-2 py-1 backdrop-blur-sm">
          <ControlButton
            onClick={() => updateScore(state.swapped ? 'blue' : 'red', -1)}
            className="px-4 py-3"
            aria-label="Decrease left score"
          >
            <MinusGlyph />
          </ControlButton>

          <ControlButton onClick={swap} className="text-[11px]">
            SWAP
          </ControlButton>

          <ControlButton
            onClick={() => updateScore(state.swapped ? 'red' : 'blue', -1)}
            className="px-4 py-3"
            aria-label="Decrease right score"
          >
            <MinusGlyph />
          </ControlButton>
        </div>
      </div>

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
