export const MIN_MINUTES = 10;
export const MAX_MINUTES = 90;
export const BREAK_MINUTES = 5;
export const GRACE_SECONDS = 10;

export const SUBJECTS = [
  'General',
  'Data Structures',
  'Operating Systems',
  'Database Systems',
  'Exam Prep'
];

export const SPECIES = [
  {
    id: 'oak',
    name: 'Oak Sapling',
    cost: 0,
    shape: 'round',
    colors: { trunk: '#8b5a2b', canopy: '#22c55e', accent: '#86efac' }
  },
  {
    id: 'cherry',
    name: 'Cherry Blossom',
    cost: 0,
    shape: 'round',
    colors: { trunk: '#7c4d3a', canopy: '#f472b6', accent: '#fbcfe8' }
  },
  {
    id: 'pine',
    name: 'Pine Cedar',
    cost: 0,
    shape: 'pine',
    colors: { trunk: '#6b4423', canopy: '#15803d', accent: '#4ade80' }
  },
  {
    id: 'ginkgo',
    name: 'Golden Ginkgo',
    cost: 50,
    shape: 'round',
    colors: { trunk: '#78512b', canopy: '#f59e0b', accent: '#fde047' }
  },
  {
    id: 'bamboo',
    name: 'Bamboo Grove',
    cost: 80,
    shape: 'bamboo',
    colors: { trunk: '#4d7c0f', canopy: '#84cc16', accent: '#d9f99d' }
  },
  {
    id: 'bonsai',
    name: 'Crystal Bonsai',
    cost: 120,
    shape: 'round',
    colors: { trunk: '#57534e', canopy: '#55B99B', accent: '#D8AD60' }
  },
  {
    id: 'neon',
    name: 'Cyberpunk Neon',
    cost: 180,
    shape: 'pine',
    colors: { trunk: '#2c2b28', canopy: '#2d6a4f', accent: '#55B99B' }
  }
];

export function getSpeciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function getStage(progress) {
  if (progress < 0.15) return 'seed';
  if (progress < 0.45) return 'sprout';
  if (progress < 0.85) return 'sapling';
  return 'tree';
}

export function computeReward(minutes, strict) {
  const safeMins = Math.max(MIN_MINUTES, Math.min(MAX_MINUTES, Number(minutes) || 25));
  return {
    coins: Math.round(safeMins * (strict ? 1.2 : 1)),
    xp: safeMins * 10
  };
}

function getDefaultGameState() {
  return {
    coins: 0,
    xp: 0,
    unlockedSpecies: ['oak', 'cherry', 'pine'],
    selectedSpecies: 'oak',
    forestPlot: []
  };
}

export function loadGameState(studentId = 'student-1') {
  const fallback = getDefaultGameState();
  try {
    const raw = localStorage.getItem(`menty_forest_game_v1_${studentId}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const unlocked = Array.isArray(parsed.unlockedSpecies) && parsed.unlockedSpecies.length > 0
      ? Array.from(new Set(['oak', 'cherry', 'pine', ...parsed.unlockedSpecies]))
      : fallback.unlockedSpecies;
    const selected = unlocked.includes(parsed.selectedSpecies) ? parsed.selectedSpecies : unlocked[0];
    return {
      coins: Math.max(0, Number(parsed.coins) || 0),
      xp: Math.max(0, Number(parsed.xp) || 0),
      unlockedSpecies: unlocked,
      selectedSpecies: selected,
      forestPlot: Array.isArray(parsed.forestPlot) ? parsed.forestPlot : []
    };
  } catch {
    return fallback;
  }
}

export function saveGameState(studentId = 'student-1', state) {
  try {
    localStorage.setItem(`menty_forest_game_v1_${studentId}`, JSON.stringify(state));
  } catch {
    // ignore storage quota or privacy mode errors
  }
}
