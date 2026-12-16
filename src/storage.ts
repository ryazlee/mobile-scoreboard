import {
  DEFAULT_SETTINGS,
  DEFAULT_STATE,
  MAX_HISTORY,
  STORAGE_KEY,
} from './types';
import type { AppState, HistoryEntry, Settings } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asNumber = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const asString = (value: unknown, fallback: string): string =>
  typeof value === 'string' ? value : fallback;

const asBoolean = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback;

const normalizeGenderPattern = (raw: string): string => {
  const cleaned = raw.toUpperCase().replace(/[^FM]/g, '');
  return cleaned.length > 0 ? cleaned : DEFAULT_SETTINGS.genderPattern;
};

const normalizeSettings = (raw: unknown): Settings => {
  if (!isRecord(raw)) return { ...DEFAULT_SETTINGS };

  const sport = raw.sport === 'ultimate' ? 'ultimate' : 'volleyball';
  const switchEvery = Math.max(0, Math.min(99, Math.round(asNumber(raw.switchEvery, DEFAULT_SETTINGS.switchEvery))));

  return {
    sport,
    redColor: asString(raw.redColor, DEFAULT_SETTINGS.redColor),
    blueColor: asString(raw.blueColor, DEFAULT_SETTINGS.blueColor),
    switchEvery,
    genderPattern: normalizeGenderPattern(asString(raw.genderPattern, DEFAULT_SETTINGS.genderPattern)),
  };
};

const normalizeHistory = (raw: unknown): HistoryEntry[] => {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter(isRecord)
    .map((entry, index) => ({
      id: asString(entry.id, `h-${index}`),
      at: asNumber(entry.at, Date.now()),
      action: asString(entry.action, 'settings') as HistoryEntry['action'],
      detail: asString(entry.detail, ''),
    }))
    .slice(0, MAX_HISTORY);
};

export const normalizeState = (raw: unknown): AppState | null => {
  if (!isRecord(raw)) return null;

  // Legacy shape: { red, blue, swapped }
  const hasScores = 'red' in raw || 'blue' in raw;
  if (!hasScores) return null;

  return {
    red: Math.max(0, Math.round(asNumber(raw.red, 0))),
    blue: Math.max(0, Math.round(asNumber(raw.blue, 0))),
    swapped: asBoolean(raw.swapped, false),
    settings: normalizeSettings(raw.settings),
    history: normalizeHistory(raw.history),
  };
};

export const parseState = (str: string): AppState | null => {
  try {
    return normalizeState(JSON.parse(str));
  } catch {
    return null;
  }
};

export const getInitialState = (): AppState => {
  const hash = window.location.hash.slice(1);
  if (hash) {
    try {
      const parsed = parseState(decodeURIComponent(hash));
      if (parsed) return parsed;
    } catch {
      // ignore malformed hash
    }
  }

  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    const parsed = parseState(saved);
    if (parsed) return parsed;
  }

  return {
    ...DEFAULT_STATE,
    settings: { ...DEFAULT_SETTINGS },
    history: [],
  };
};

export const persistState = (state: AppState): void => {
  const json = JSON.stringify(state);
  localStorage.setItem(STORAGE_KEY, json);
  window.history.replaceState(null, '', `#${encodeURIComponent(json)}`);
};

export const appendHistory = (
  history: HistoryEntry[],
  action: HistoryEntry['action'],
  detail: string,
): HistoryEntry[] => {
  const entry: HistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: Date.now(),
    action,
    detail,
  };
  return [entry, ...history].slice(0, MAX_HISTORY);
};

export { normalizeGenderPattern };
