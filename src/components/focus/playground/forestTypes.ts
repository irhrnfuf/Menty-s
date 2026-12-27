import {
  getConfig,
  LANDSCAPES,
  LandscapeId,
  PaceModeId,
  SoundscapeId,
  STORAGE_KEY,
  StudySubject,
  TREE_SPECIES,
  TreeSpeciesId,
} from './constants';

export type SanctuaryPhase =
  | 'idle'
  | 'focus'
  | 'complete'
  | 'break'
  | 'withered';

export type ThemeMode = 'daylight' | 'twilight';

export type ForestFilter = 'today' | 'week' | 'all';

export type GrowthStage = 'seed' | 'sprout' | 'sapling' | 'mature';

export interface ForestEntry {
  id: string;
  speciesId: TreeSpeciesId;
  subject: StudySubject;
  durationMinutes: number;
  strictMode: boolean;
  status: 'alive' | 'withered';
  timestamp: number;
  coinsEarned: number;
  xpEarned: number;
}

export interface SavedSanctuaryProgress {
  coins: number;
  xp: number;
  unlockedSpecies: TreeSpeciesId[];
  selectedSpecies: TreeSpeciesId;
  selectedSubject: StudySubject;
  durationMinutes: number;
  paceMode: PaceModeId;
  strictMode: boolean;
  soundscape: SoundscapeId;
  ambientVolume: number;
  theme: ThemeMode;
  selectedLandscape: LandscapeId;
  streak: number;
  lastFocusDateKey: string | null;
  forestEntries: ForestEntry[];
}

export interface SunbeamMote {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rotation: number;
  vRot: number;
  color: string;
  kind:
    | 'rain'
    | 'dust'
    | 'orb'
    | 'petal'
    | 'leaf'
    | 'snow'
    | 'waterglint'
    | 'firefly'
    | 'sparkle'
    | 'confetti'
    | 'ripple';
  life: number;
  maxLife: number;
}

export interface FloatingReward {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export const STARTER_SPECIES: TreeSpeciesId[] = ['oak', 'cherry', 'pine'];

export function getDateKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayKey(nowTs: number): string {
  return getDateKey(nowTs - 86_400_000);
}

export function isWithinThisWeek(ts: number, nowTs: number): boolean {
  return nowTs - ts <= 7 * 86_400_000;
}

export function computePlanterLevel(xp: number): number {
  const perLevel = Math.max(1, getConfig('xpPerLevel'));
  return 1 + Math.floor(Math.max(0, xp) / perLevel);
}

export function getGrowthStage(progress: number): GrowthStage {
  if (progress < getConfig('seedStageEnd')) return 'seed';
  if (progress < getConfig('sproutStageEnd')) return 'sprout';
  if (progress < getConfig('saplingStageEnd')) return 'sapling';
  return 'mature';
}

export function getStageLabel(stage: GrowthStage): string {
  switch (stage) {
    case 'seed':
      return 'Seed Stage';
    case 'sprout':
      return 'Sprout Stage';
    case 'sapling':
      return 'Sapling Stage';
    case 'mature':
      return 'Mature Tree';
  }
}

export function getSpeciesSpec(id: TreeSpeciesId) {
  return TREE_SPECIES.find((s) => s.id === id) ?? TREE_SPECIES[0];
}

export function getLandscapeSpec(id: LandscapeId) {
  return LANDSCAPES.find((l) => l.id === id) ?? LANDSCAPES[0];
}

export function createDefaultProgress(): SavedSanctuaryProgress {
  return {
    coins: getConfig('starterCoins'),
    xp: 0,
    unlockedSpecies: [...STARTER_SPECIES],
    selectedSpecies: 'oak',
    selectedSubject: 'General',
    durationMinutes: getConfig('defaultDurationMinutes'),
    paceMode: 'realtime',
    strictMode: false,
    soundscape: 'off',
    ambientVolume: getConfig('defaultAmbientVolume'),
    theme: 'daylight',
    selectedLandscape: 'campus',
    streak: 0,
    lastFocusDateKey: null,
    forestEntries: [],
  };
}

export function loadSavedProgress(): SavedSanctuaryProgress {
  const defaults = createDefaultProgress();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedSanctuaryProgress>;
    const validSpeciesIds = new Set(TREE_SPECIES.map((s) => s.id));
    const unlocked = Array.isArray(parsed.unlockedSpecies)
      ? Array.from(
          new Set<TreeSpeciesId>([
            ...STARTER_SPECIES,
            ...parsed.unlockedSpecies.filter((id): id is TreeSpeciesId =>
              validSpeciesIds.has(id as TreeSpeciesId),
            ),
          ]),
        )
      : defaults.unlockedSpecies;

    const selectedSpecies =
      parsed.selectedSpecies && unlocked.includes(parsed.selectedSpecies)
        ? parsed.selectedSpecies
        : 'oak';

    const minDur = getConfig('minDurationMinutes');
    const maxDur = getConfig('maxDurationMinutes');
    const durationMinutes =
      typeof parsed.durationMinutes === 'number' &&
      Number.isFinite(parsed.durationMinutes)
        ? Math.max(minDur, Math.min(maxDur, Math.round(parsed.durationMinutes)))
        : defaults.durationMinutes;

    const entries = Array.isArray(parsed.forestEntries)
      ? parsed.forestEntries.slice(0, 500)
      : [];

    const validLandscapeIds = new Set(LANDSCAPES.map((l) => l.id));
    const selectedLandscape: LandscapeId =
      parsed.selectedLandscape &&
      validLandscapeIds.has(parsed.selectedLandscape as LandscapeId)
        ? (parsed.selectedLandscape as LandscapeId)
        : defaults.selectedLandscape;

    return {
      coins:
        typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
          ? Math.max(0, Math.floor(parsed.coins))
          : defaults.coins,
      xp:
        typeof parsed.xp === 'number' && Number.isFinite(parsed.xp)
          ? Math.max(0, Math.floor(parsed.xp))
          : defaults.xp,
      unlockedSpecies: unlocked,
      selectedSpecies,
      selectedSubject: parsed.selectedSubject ?? defaults.selectedSubject,
      durationMinutes,
      paceMode:
        parsed.paceMode === 'realtime' ||
        parsed.paceMode === 'fast' ||
        parsed.paceMode === 'demo'
          ? parsed.paceMode
          : defaults.paceMode,
      strictMode: Boolean(parsed.strictMode),
      soundscape:
        parsed.soundscape === 'off' ||
        parsed.soundscape === 'rain' ||
        parsed.soundscape === 'library' ||
        parsed.soundscape === 'lofi'
          ? parsed.soundscape
          : defaults.soundscape,
      ambientVolume:
        typeof parsed.ambientVolume === 'number' &&
        Number.isFinite(parsed.ambientVolume)
          ? Math.max(0, Math.min(1, parsed.ambientVolume))
          : defaults.ambientVolume,
      theme: parsed.theme === 'twilight' ? 'twilight' : 'daylight',
      selectedLandscape,
      streak:
        typeof parsed.streak === 'number' && Number.isFinite(parsed.streak)
          ? Math.max(0, Math.floor(parsed.streak))
          : 0,
      lastFocusDateKey:
        typeof parsed.lastFocusDateKey === 'string'
          ? parsed.lastFocusDateKey
          : null,
      forestEntries: entries,
    };
  } catch {
    return defaults;
  }
}

export function saveProgress(progress: SavedSanctuaryProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing write failures.
  }
}
