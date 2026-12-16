import { useState } from 'react';
import { genderSequencePreview } from './gender';
import type { HistoryEntry, Settings, Sport } from './types';
import { normalizeGenderPattern } from './storage';

type Tab = 'general' | 'sport' | 'history';

const ACTION_LABELS: Record<HistoryEntry['action'], string> = {
  score_up: 'Point +',
  score_down: 'Point −',
  reset: 'Reset',
  swap: 'Swap',
  settings: 'Settings',
  clear_history: 'History cleared',
};

const formatTime = (at: number): string => {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(at));
  } catch {
    return new Date(at).toLocaleString();
  }
};

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

const SettingsPanel = ({
  open,
  settings,
  history,
  onClose,
  onChangeSettings,
  onClearHistory,
}: {
  open: boolean;
  settings: Settings;
  history: HistoryEntry[];
  onClose: () => void;
  onChangeSettings: (next: Settings, detail?: string) => void;
  onClearHistory: () => void;
}) => {
  const [tab, setTab] = useState<Tab>('general');

  if (!open) return null;

  const setSport = (sport: Sport) => {
    if (sport === settings.sport) return;
    onChangeSettings({ ...settings, sport }, `Sport → ${sport === 'ultimate' ? 'Ultimate' : 'Volleyball'}`);
  };

  const setColor = (team: 'redColor' | 'blueColor', value: string, log: boolean) => {
    const label = team === 'redColor' ? 'Team A color' : 'Team B color';
    onChangeSettings({ ...settings, [team]: value }, log ? `${label} → ${value}` : undefined);
  };

  const setSwitchEvery = (value: number, log: boolean) => {
    const switchEvery = Number.isFinite(value) ? Math.max(0, Math.min(99, Math.round(value))) : 0;
    onChangeSettings(
      { ...settings, switchEvery },
      log ? (switchEvery === 0 ? 'Switch points off' : `Switch every ${switchEvery} pts`) : undefined,
    );
  };

  const setPatternDraft = (raw: string) => {
    onChangeSettings({ ...settings, genderPattern: raw.toUpperCase().replace(/[^FM]/g, '') });
  };

  const commitPattern = () => {
    const genderPattern = normalizeGenderPattern(settings.genderPattern);
    if (genderPattern === settings.genderPattern) return;
    onChangeSettings({ ...settings, genderPattern }, `Gender pattern → ${genderPattern}`);
  };

  const handleClose = () => {
    commitPattern();
    onClose();
  };

  return (
    <div
      className="absolute inset-0 z-40 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
      onClick={handleClose}
      role="presentation"
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-zinc-950 text-white shadow-2xl"
        onClick={stop}
        role="dialog"
        aria-modal="true"
        aria-label="Scoreboard settings"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-lg font-semibold tracking-wide">Settings</h2>
          <button
            type="button"
            className="rounded-full px-3 py-1.5 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
            onClick={handleClose}
          >
            Done
          </button>
        </div>

        <div className="flex gap-1 border-b border-white/10 px-3 pt-2">
          {(
            [
              ['general', 'General'],
              ['sport', 'Sport'],
              ['history', 'History'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`flex-1 rounded-t-xl px-3 py-2.5 text-sm font-semibold tracking-wide transition ${
                tab === id ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white/80'
              }`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto px-5 py-5">
          {tab === 'general' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/45">Sport</h3>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['volleyball', 'Volleyball'],
                      ['ultimate', 'Ultimate'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`rounded-2xl border px-3 py-3 text-sm font-semibold transition ${
                        settings.sport === id
                          ? 'border-white/40 bg-white/15 text-white'
                          : 'border-white/10 bg-white/5 text-white/65 hover:bg-white/10'
                      }`}
                      onClick={() => setSport(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/45">Side colors</h3>
                <label className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <span className="text-sm font-medium text-white/85">Team A</span>
                  <input
                    type="color"
                    value={settings.redColor}
                    onChange={(e) => setColor('redColor', e.target.value, false)}
                    onBlur={(e) => setColor('redColor', e.target.value, true)}
                    className="h-10 w-14 cursor-pointer rounded-lg border-0 bg-transparent"
                    aria-label="Team A color"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <span className="text-sm font-medium text-white/85">Team B</span>
                  <input
                    type="color"
                    value={settings.blueColor}
                    onChange={(e) => setColor('blueColor', e.target.value, false)}
                    onBlur={(e) => setColor('blueColor', e.target.value, true)}
                    className="h-10 w-14 cursor-pointer rounded-lg border-0 bg-transparent"
                    aria-label="Team B color"
                  />
                </label>
              </section>

              <p className="text-xs leading-relaxed text-white/40">
                Scores, settings, and history sync to the URL and this device so you can share or reload the same board.
              </p>
            </div>
          )}

          {tab === 'sport' && settings.sport === 'volleyball' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-base font-semibold">Volleyball</h3>
                <p className="mt-1 text-sm text-white/50">
                  Remind teams to switch sides after every N points combined.
                </p>
              </div>

              <label className="block space-y-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-white/85">Switch every</span>
                  <span className="text-sm tabular-nums text-white/55">
                    {settings.switchEvery === 0 ? 'Off' : `${settings.switchEvery} pts`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={21}
                  step={1}
                  value={settings.switchEvery}
                  onChange={(e) => setSwitchEvery(Number(e.target.value), false)}
                  onPointerUp={(e) => setSwitchEvery(Number((e.target as HTMLInputElement).value), true)}
                  onKeyUp={(e) => setSwitchEvery(Number((e.target as HTMLInputElement).value), true)}
                  className="w-full accent-white"
                />
                <div className="flex justify-between text-[11px] uppercase tracking-wider text-white/35">
                  <span>Off</span>
                  <span>7</span>
                  <span>21</span>
                </div>
              </label>

              <label className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <span className="text-sm font-medium text-white/85">Exact value</span>
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={settings.switchEvery}
                  onChange={(e) => setSwitchEvery(Number(e.target.value), false)}
                  onBlur={(e) => setSwitchEvery(Number(e.target.value), true)}
                  className="w-20 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-right text-sm tabular-nums outline-none focus:border-white/40"
                />
              </label>
            </div>
          )}

          {tab === 'sport' && settings.sport === 'ultimate' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-base font-semibold">Ultimate</h3>
                <p className="mt-1 text-sm text-white/50">
                  Set the repeating gender ratio. Pattern letters repeat each point; the slot always starts on 2 (e.g. <span className="font-mono text-white/75">FMMF</span> → F2 M1 M2 F1…).
                </p>
              </div>

              <label className="block space-y-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
                <span className="text-sm font-medium text-white/85">Gender pattern</span>
                <input
                  type="text"
                  value={settings.genderPattern}
                  onChange={(e) => setPatternDraft(e.target.value)}
                  onBlur={commitPattern}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder="FMMF"
                  spellCheck={false}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-3 font-mono text-lg tracking-[0.35em] uppercase outline-none focus:border-white/40"
                  aria-label="Gender pattern"
                />
                <p className="text-xs text-white/40">Letters F and M only. First point is always …2.</p>
              </label>

              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.16em] text-white/40">Preview</p>
                <p className="mt-2 font-mono text-sm tracking-wide text-white/85">
                  {genderSequencePreview(normalizeGenderPattern(settings.genderPattern))}…
                </p>
              </div>
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold">History</h3>
                  <p className="mt-1 text-sm text-white/50">Points, swaps, resets, and setting changes.</p>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-white/70 transition hover:bg-white/10"
                    onClick={() => {
                      if (confirm('Clear history?')) onClearHistory();
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-white/40">
                  No interactions yet. Tap the board to start scoring.
                </p>
              ) : (
                <ul className="space-y-2">
                  {history.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-sm font-semibold text-white/90">
                          {ACTION_LABELS[entry.action] ?? entry.action}
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums text-white/40">
                          {formatTime(entry.at)}
                        </span>
                      </div>
                      {entry.detail && (
                        <p className="mt-1 text-sm text-white/55">{entry.detail}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
