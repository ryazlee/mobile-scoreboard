export type Team = 'red' | 'blue';

export type Sport = 'volleyball' | 'ultimate';

export interface Settings {
  sport: Sport;
  redColor: string;
  blueColor: string;
  /** Volleyball: switch sides every N total points (0 = off) */
  switchEvery: number;
  /** Ultimate: repeating gender ratio pattern, e.g. "FMMF" */
  genderPattern: string;
}

export type HistoryAction =
  | 'score_up'
  | 'score_down'
  | 'reset'
  | 'swap'
  | 'settings'
  | 'clear_history';

export interface HistoryEntry {
  id: string;
  at: number;
  action: HistoryAction;
  detail: string;
}

export interface AppState {
  red: number;
  blue: number;
  swapped: boolean;
  settings: Settings;
  history: HistoryEntry[];
}

export const DEFAULT_SETTINGS: Settings = {
  sport: 'volleyball',
  redColor: '#f43f5e',
  blueColor: '#0ea5e9',
  switchEvery: 7,
  genderPattern: 'FMMF',
};

export const DEFAULT_STATE: AppState = {
  red: 0,
  blue: 0,
  swapped: false,
  settings: DEFAULT_SETTINGS,
  history: [],
};

export const STORAGE_KEY = 'vball-score';
export const MAX_HISTORY = 50;
