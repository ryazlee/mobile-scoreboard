import { useEffect, useState } from 'react';
import { genderSequencePreview } from './gender';
import type { HistoryEntry, Settings, Sport } from './types';
import { normalizeGenderPattern } from './storage';

type Tab = 'sport' | 'board' | 'history';

const ACTION_LABELS: Record<HistoryEntry['action'], string> = {
  score_up: 'Point +',
  score_down: 'Point −',
  reset: 'Reset',
  swap: 'Swap',
  settings: 'Settings',
  clear_history: 'History cleared',
};

const SPORT_OPTIONS: Array<{
  id: Sport;
  label: string;
  blurb: string;
}> = [
  {
    id: 'volleyball',
    label: 'Volleyball',
    blurb: 'Shows a reminder when it’s time to switch sides.',
  },
  {
    id: 'ultimate',
    label: 'Ultimate',
    blurb: 'Shows the next gender ratio callout on the board.',
  },
];

const SWITCH_PRESETS = [0, 5, 7, 10, 15, 21] as const;

const GENDER_PRESETS = [
  { pattern: 'FMMF', label: 'F2 start', hint: 'Common mixed' },
  { pattern: 'MFMF', label: 'M2 start', hint: 'Alternate' },
  { pattern: 'FFMM', label: 'FFMM', hint: 'Two then two' },
  { pattern: 'MMFF', label: 'MMFF', hint: 'Two then two' },
] as const;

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
  const [tab, setTab] = useState<Tab>('sport');

  const commitPattern = () => {
    const genderPattern = normalizeGenderPattern(settings.genderPattern);
    if (genderPattern === settings.genderPattern) return;
    onChangeSettings({ ...settings, genderPattern }, `Gender pattern → ${genderPattern}`);
  };

  const handleClose = () => {
    commitPattern();
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      const genderPattern = normalizeGenderPattern(settings.genderPattern);
      if (genderPattern !== settings.genderPattern) {
        onChangeSettings({ ...settings, genderPattern }, `Gender pattern → ${genderPattern}`);
      }
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, onChangeSettings, settings]);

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

  const applyPattern = (raw: string, log: boolean) => {
    const genderPattern = normalizeGenderPattern(raw);
    onChangeSettings(
      { ...settings, genderPattern },
      log ? `Gender pattern → ${genderPattern}` : undefined,
    );
  };

  const preview = genderSequencePreview(normalizeGenderPattern(settings.genderPattern), 4).split(' ').filter(Boolean);
  const switchLabel =
    settings.switchEvery === 0 ? 'Off' : `Every ${settings.switchEvery} combined points`;

  return (
    <div className="sheet-scrim" onClick={handleClose} role="presentation">
      <div
        className="sheet"
        onClick={stop}
        role="dialog"
        aria-modal="true"
        aria-label="Scoreboard settings"
      >
        <div className="sheet-grab" aria-hidden="true" />

        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 pb-4 pt-2">
          <div>
            <h2 className="text-lg font-semibold tracking-wide">Settings</h2>
            <p className="mt-0.5 text-sm text-white/45">Sport rules, colors, and history</p>
          </div>
          <button type="button" className="sheet-done" onClick={handleClose}>
            Done
          </button>
        </div>

        <div className="sheet-tabs" role="tablist" aria-label="Settings sections">
          {(
            [
              ['sport', 'Sport'],
              ['board', 'Board'],
              ['history', 'History'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`sheet-tab${tab === id ? ' is-active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto overscroll-contain px-5 py-5">
          {tab === 'sport' && (
            <div className="space-y-6">
              <section className="space-y-3">
                <div>
                  <h3 className="sheet-heading">What are you playing?</h3>
                  <p className="sheet-help">Pick a sport to change what shows on the board.</p>
                </div>
                <div className="grid gap-2">
                  {SPORT_OPTIONS.map((option) => {
                    const selected = settings.sport === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        className={`sport-choice${selected ? ' is-selected' : ''}`}
                        onClick={() => setSport(option.id)}
                        aria-pressed={selected}
                      >
                        <span className="sport-choice__title">{option.label}</span>
                        <span className="sport-choice__blurb">{option.blurb}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {settings.sport === 'volleyball' && (
                <section className="space-y-3">
                  <div>
                    <h3 className="sheet-heading">Side switch reminder</h3>
                    <p className="sheet-help">
                      After this many total points (both teams), the board flashes “Switch sides.”
                    </p>
                  </div>

                  <div className="sheet-section space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-white/85">Reminder</span>
                      <span className="text-sm font-semibold tabular-nums text-white/70">{switchLabel}</span>
                    </div>

                    <div className="preset-row">
                      {SWITCH_PRESETS.map((value) => {
                        const selected = settings.switchEvery === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            className={`preset-chip${selected ? ' is-selected' : ''}`}
                            onClick={() => setSwitchEvery(value, true)}
                            aria-pressed={selected}
                          >
                            {value === 0 ? 'Off' : value}
                          </button>
                        );
                      })}
                    </div>

                    <div className="stepper">
                      <button
                        type="button"
                        className="stepper__btn"
                        aria-label="Decrease switch interval"
                        onClick={() => setSwitchEvery(Math.max(0, settings.switchEvery - 1), true)}
                      >
                        −
                      </button>
                      <span className="stepper__value">
                        {settings.switchEvery === 0 ? 'Off' : `${settings.switchEvery} pts`}
                      </span>
                      <button
                        type="button"
                        className="stepper__btn"
                        aria-label="Increase switch interval"
                        onClick={() => setSwitchEvery(Math.min(99, settings.switchEvery + 1), true)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {settings.sport === 'ultimate' && (
                <section className="space-y-3">
                  <div>
                    <h3 className="sheet-heading">Gender ratio pattern</h3>
                    <p className="sheet-help">
                      Letters repeat each point. The first point always ends in 2 — for example
                      FMMF shows F2, then M1, M2, F1.
                    </p>
                  </div>

                  <div className="sheet-section space-y-4">
                    <div className="preset-row">
                      {GENDER_PRESETS.map((preset) => {
                        const selected =
                          normalizeGenderPattern(settings.genderPattern) === preset.pattern;
                        return (
                          <button
                            key={preset.pattern}
                            type="button"
                            className={`preset-chip preset-chip--wide${selected ? ' is-selected' : ''}`}
                            onClick={() => applyPattern(preset.pattern, true)}
                            aria-pressed={selected}
                          >
                            <span className="preset-chip__main">{preset.pattern}</span>
                            <span className="preset-chip__sub">{preset.hint}</span>
                          </button>
                        );
                      })}
                    </div>

                    <label className="block space-y-2">
                      <span className="text-sm font-medium text-white/85">Custom pattern</span>
                      <input
                        type="text"
                        value={settings.genderPattern}
                        onChange={(e) => setPatternDraft(e.target.value)}
                        onBlur={commitPattern}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        placeholder="FMMF"
                        spellCheck={false}
                        className="sheet-input font-mono text-lg tracking-[0.35em] uppercase"
                        aria-label="Gender pattern"
                      />
                      <p className="text-xs text-white/40">Use F and M only.</p>
                    </label>

                    <div>
                      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-white/40">
                        On the board
                      </p>
                      <div className="preview-pills" aria-label="Gender sequence preview">
                        {preview.map((label, index) => (
                          <span key={`${label}-${index}`} className={`preview-pill${index === 0 ? ' is-next' : ''}`}>
                            {label}
                          </span>
                        ))}
                      </div>
                      <p className="mt-2 text-xs text-white/40">Highlighted pill is the next point.</p>
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}

          {tab === 'board' && (
            <div className="space-y-5">
              <section className="space-y-3">
                <div>
                  <h3 className="sheet-heading">Side colors</h3>
                  <p className="sheet-help">Team A is the first side. Team B is the other.</p>
                </div>
                <label className="color-row">
                  <span className="color-row__meta">
                    <span className="color-row__swatch" style={{ backgroundColor: settings.redColor }} />
                    <span>
                      <span className="block text-sm font-semibold text-white/90">Team A</span>
                      <span className="block text-xs text-white/40">{settings.redColor}</span>
                    </span>
                  </span>
                  <input
                    type="color"
                    value={settings.redColor}
                    onChange={(e) => setColor('redColor', e.target.value, false)}
                    onBlur={(e) => setColor('redColor', e.target.value, true)}
                    className="color-row__input"
                    aria-label="Team A color"
                  />
                </label>
                <label className="color-row">
                  <span className="color-row__meta">
                    <span className="color-row__swatch" style={{ backgroundColor: settings.blueColor }} />
                    <span>
                      <span className="block text-sm font-semibold text-white/90">Team B</span>
                      <span className="block text-xs text-white/40">{settings.blueColor}</span>
                    </span>
                  </span>
                  <input
                    type="color"
                    value={settings.blueColor}
                    onChange={(e) => setColor('blueColor', e.target.value, false)}
                    onBlur={(e) => setColor('blueColor', e.target.value, true)}
                    className="color-row__input"
                    aria-label="Team B color"
                  />
                </label>
              </section>

              <p className="text-xs leading-relaxed text-white/35">
                Scores, settings, and history sync to the URL and this device so you can share or reload the same board.
              </p>
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="sheet-heading">History</h3>
                  <p className="sheet-help">Points, swaps, resets, and setting changes.</p>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    className="sheet-secondary"
                    onClick={() => {
                      if (confirm('Clear history?')) onClearHistory();
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className="border border-dashed border-white/15 px-4 py-8 text-center text-sm text-white/35">
                  No interactions yet. Tap the board to start scoring.
                </p>
              ) : (
                <ul className="space-y-2">
                  {history.map((entry) => (
                    <li key={entry.id} className="sheet-section">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-sm font-semibold text-white/90">
                          {ACTION_LABELS[entry.action] ?? entry.action}
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums text-white/35">
                          {formatTime(entry.at)}
                        </span>
                      </div>
                      {entry.detail && <p className="mt-1 text-sm text-white/50">{entry.detail}</p>}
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
