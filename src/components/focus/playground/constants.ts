import {SpriteConfig} from './utils/helper';

export type TreeSpeciesId =
  | 'oak'
  | 'cherry'
  | 'pine'
  | 'maple'
  | 'ginkgo'
  | 'willow'
  | 'bamboo'
  | 'wisteria'
  | 'bonsai'
  | 'palm'
  | 'neon'
  | 'starlight';

export type SoundscapeId = 'off' | 'rain' | 'library' | 'lofi';

export type StudySubject =
  | 'General'
  | 'Data Structures'
  | 'Operating Systems'
  | 'Database Systems'
  | 'Exam Prep';

export type PaceModeId = 'realtime' | 'fast' | 'demo';

export type LandscapeId = 'campus' | 'autumn' | 'alpine' | 'zen';

export interface LandscapeSpec {
  id: LandscapeId;
  name: string;
  shortName: string;
  subtitle: string;
  daylightAssetKey: string;
  twilightAssetKey: string;
  aspectRatioConfigKey: ConfigKey;
  fallbackDaylight: string;
  fallbackTwilight: string;
  accentColor: string;
  plotTileDaylight: string;
  plotTileTwilight: string;
  usesSyntheticTwilightGrade: boolean;
}

export interface TreeSpeciesSpec {
  id: TreeSpeciesId;
  name: string;
  cost: number;
  assetKey: string;
  aspectRatioConfigKey: ConfigKey;
  accentColor: string;
  canopyGlow: string;
  tagline: string;
  silhouetteLabel: string;
}

export interface PaceModeSpec {
  id: PaceModeId;
  label: string;
  shortLabel: string;
  multiplier: number;
  description: string;
}

export interface SoundscapeSpec {
  id: SoundscapeId;
  label: string;
  shortLabel: string;
}

/**
 * Configuration for Forest Focus.
 * Every tunable gameplay parameter and asset aspect ratio is centralized here.
 */
export const CONFIG = {
  title: {
    value: 'Forest Focus',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },
  baseCanvasWidth: {
    value: 1376,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 768,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // Theme & Visual Identity
  backgroundColor: {
    value: '#171717',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#2d6a4f',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  fontFamily: {
    value: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // Audio Defaults
  defaultMusicVolume: {
    value: 0.22,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
  },
  defaultSfxVolume: {
    value: 0.6,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },
  defaultAmbientVolume: {
    value: 0.35,
    type: 'number',
    label: 'Default Ambient Volume',
    group: 'AUDIO',
  },

  // Rules & Progression
  defaultDurationMinutes: {
    value: 25,
    type: 'number',
    label: 'Default Session Minutes',
    group: 'Rules',
  },
  minDurationMinutes: {
    value: 10,
    type: 'number',
    label: 'Minimum Session Minutes',
    group: 'Rules',
  },
  maxDurationMinutes: {
    value: 90,
    type: 'number',
    label: 'Maximum Session Minutes',
    group: 'Rules',
  },
  breakDurationMinutes: {
    value: 5,
    type: 'number',
    label: 'Recharge Break Minutes',
    group: 'Rules',
  },
  strictGraceSeconds: {
    value: 10,
    type: 'number',
    label: 'Strict Mode Grace Seconds',
    group: 'Rules',
  },
  assistGraceBonusSeconds: {
    value: 5,
    type: 'number',
    label: 'Assist Bonus Grace Seconds',
    group: 'Rules',
  },
  starterCoins: {
    value: 100,
    type: 'number',
    label: 'Starter Focus Coins',
    group: 'Rules',
  },
  strictCoinMultiplier: {
    value: 1.2,
    type: 'number',
    label: 'Strict Mode Coin Multiplier',
    group: 'Rules',
  },
  xpPerMinute: {
    value: 10,
    type: 'number',
    label: 'XP Per Focus Minute',
    group: 'Rules',
  },
  xpPerLevel: {
    value: 500,
    type: 'number',
    label: 'XP Per Planter Level',
    group: 'Rules',
  },
  forestPlotSize: {
    value: 48,
    type: 'number',
    label: 'Campus Forest Plot Tiles',
    group: 'Rules',
  },

  // Growth Thresholds & Sanctuary Interactions
  seedStageEnd: {
    value: 0.15,
    type: 'number',
    label: 'Seed Stage End Ratio',
    group: 'Rules',
  },
  sproutStageEnd: {
    value: 0.45,
    type: 'number',
    label: 'Sprout Stage End Ratio',
    group: 'Rules',
  },
  saplingStageEnd: {
    value: 0.85,
    type: 'number',
    label: 'Sapling Stage End Ratio',
    group: 'Rules',
  },
  moteRewardCoins: {
    value: 1,
    type: 'number',
    label: 'Sunbeam Mote Coin Bonus',
    group: 'Rules',
  },
  moteRewardXp: {
    value: 5,
    type: 'number',
    label: 'Sunbeam Mote XP Bonus',
    group: 'Rules',
  },
  moteTapRadius: {
    value: 44,
    type: 'number',
    label: 'Sunbeam Mote Tap Radius',
    group: 'CONTROLS',
  },
  touchMoteRadiusMultiplier: {
    value: 1.25,
    type: 'number',
    label: 'Touch Mote Radius Multiplier',
    group: 'CONTROLS',
  },
  assistMoteRadiusMultiplier: {
    value: 1.35,
    type: 'number',
    label: 'Assist Mote Radius Multiplier',
    group: 'CONTROLS',
  },
  maxActiveMotes: {
    value: 5,
    type: 'number',
    label: 'Max Drifting Sunbeam Motes',
    group: 'Visuals',
  },
  ringRadius: {
    value: 176,
    type: 'number',
    label: 'Central Progress Ring Radius',
    group: 'Visuals',
  },

  // Asset Dimensions & Exact Aspect Ratios from read_assets_metadata
  assetBgDaylightAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Daylight Background Aspect Ratio',
    group: 'ASSETS',
  },
  assetBgDaylightWidth: {
    value: 1376,
    type: 'number',
    label: 'Daylight Background Width',
    group: 'ASSETS',
  },
  assetBgDaylightHeight: {
    value: 768,
    type: 'number',
    label: 'Daylight Background Height',
    group: 'ASSETS',
  },

  assetBgTwilightAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Twilight Background Aspect Ratio',
    group: 'ASSETS',
  },
  assetBgTwilightWidth: {
    value: 1376,
    type: 'number',
    label: 'Twilight Background Width',
    group: 'ASSETS',
  },
  assetBgTwilightHeight: {
    value: 768,
    type: 'number',
    label: 'Twilight Background Height',
    group: 'ASSETS',
  },

  assetBgAutumnGroveAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Autumn Maple Ridge Aspect Ratio',
    group: 'ASSETS',
  },
  assetBgAutumnGroveWidth: {
    value: 1376,
    type: 'number',
    label: 'Autumn Maple Ridge Width',
    group: 'ASSETS',
  },
  assetBgAutumnGroveHeight: {
    value: 768,
    type: 'number',
    label: 'Autumn Maple Ridge Height',
    group: 'ASSETS',
  },

  assetBgAlpineSnowAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Snowy Alpine Meadow Aspect Ratio',
    group: 'ASSETS',
  },
  assetBgAlpineSnowWidth: {
    value: 1376,
    type: 'number',
    label: 'Snowy Alpine Meadow Width',
    group: 'ASSETS',
  },
  assetBgAlpineSnowHeight: {
    value: 768,
    type: 'number',
    label: 'Snowy Alpine Meadow Height',
    group: 'ASSETS',
  },

  assetBgZenLakesideAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Zen Lakeside Garden Aspect Ratio',
    group: 'ASSETS',
  },
  assetBgZenLakesideWidth: {
    value: 1376,
    type: 'number',
    label: 'Zen Lakeside Garden Width',
    group: 'ASSETS',
  },
  assetBgZenLakesideHeight: {
    value: 768,
    type: 'number',
    label: 'Zen Lakeside Garden Height',
    group: 'ASSETS',
  },

  assetStageSeedAspectRatio: {
    value: 578 / 455,
    type: 'number',
    label: 'Seed Stage Aspect Ratio',
    group: 'ASSETS',
  },
  assetStageSeedWidth: {
    value: 178,
    type: 'number',
    label: 'Seed Stage Draw Width',
    group: 'ASSETS',
  },
  assetStageSeedHeight: {
    value: 140,
    type: 'number',
    label: 'Seed Stage Draw Height',
    group: 'ASSETS',
  },

  assetStageSproutAspectRatio: {
    value: 619 / 620,
    type: 'number',
    label: 'Sprout Stage Aspect Ratio',
    group: 'ASSETS',
  },
  assetStageSproutWidth: {
    value: 185,
    type: 'number',
    label: 'Sprout Stage Draw Width',
    group: 'ASSETS',
  },
  assetStageSproutHeight: {
    value: 185,
    type: 'number',
    label: 'Sprout Stage Draw Height',
    group: 'ASSETS',
  },

  assetTreeOakAspectRatio: {
    value: 660 / 824,
    type: 'number',
    label: 'Oak Tree Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeOakWidth: {
    value: 205,
    type: 'number',
    label: 'Oak Tree Draw Width',
    group: 'ASSETS',
  },
  assetTreeOakHeight: {
    value: 256,
    type: 'number',
    label: 'Oak Tree Draw Height',
    group: 'ASSETS',
  },

  assetTreeCherryAspectRatio: {
    value: 526 / 650,
    type: 'number',
    label: 'Cherry Tree Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeCherryWidth: {
    value: 207,
    type: 'number',
    label: 'Cherry Tree Draw Width',
    group: 'ASSETS',
  },
  assetTreeCherryHeight: {
    value: 256,
    type: 'number',
    label: 'Cherry Tree Draw Height',
    group: 'ASSETS',
  },

  assetTreePineAspectRatio: {
    value: 394 / 722,
    type: 'number',
    label: 'Pine Tree Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreePineWidth: {
    value: 145,
    type: 'number',
    label: 'Pine Tree Draw Width',
    group: 'ASSETS',
  },
  assetTreePineHeight: {
    value: 266,
    type: 'number',
    label: 'Pine Tree Draw Height',
    group: 'ASSETS',
  },

  assetTreeGinkgoAspectRatio: {
    value: 659 / 792,
    type: 'number',
    label: 'Ginkgo Tree Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeGinkgoWidth: {
    value: 213,
    type: 'number',
    label: 'Ginkgo Tree Draw Width',
    group: 'ASSETS',
  },
  assetTreeGinkgoHeight: {
    value: 256,
    type: 'number',
    label: 'Ginkgo Tree Draw Height',
    group: 'ASSETS',
  },

  assetTreeBambooAspectRatio: {
    value: 433 / 710,
    type: 'number',
    label: 'Bamboo Grove Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeBambooWidth: {
    value: 162,
    type: 'number',
    label: 'Bamboo Grove Draw Width',
    group: 'ASSETS',
  },
  assetTreeBambooHeight: {
    value: 266,
    type: 'number',
    label: 'Bamboo Grove Draw Height',
    group: 'ASSETS',
  },

  assetTreeBonsaiAspectRatio: {
    value: 732 / 752,
    type: 'number',
    label: 'Crystal Bonsai Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeBonsaiWidth: {
    value: 234,
    type: 'number',
    label: 'Crystal Bonsai Draw Width',
    group: 'ASSETS',
  },
  assetTreeBonsaiHeight: {
    value: 240,
    type: 'number',
    label: 'Crystal Bonsai Draw Height',
    group: 'ASSETS',
  },

  assetTreeNeonAspectRatio: {
    value: 414 / 804,
    type: 'number',
    label: 'Cyberpunk Neon Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeNeonWidth: {
    value: 138,
    type: 'number',
    label: 'Cyberpunk Neon Draw Width',
    group: 'ASSETS',
  },
  assetTreeNeonHeight: {
    value: 268,
    type: 'number',
    label: 'Cyberpunk Neon Draw Height',
    group: 'ASSETS',
  },

  assetTreeMapleAspectRatio: {
    value: 741 / 842,
    type: 'number',
    label: 'Crimson Maple Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeMapleWidth: {
    value: 225,
    type: 'number',
    label: 'Crimson Maple Draw Width',
    group: 'ASSETS',
  },
  assetTreeMapleHeight: {
    value: 256,
    type: 'number',
    label: 'Crimson Maple Draw Height',
    group: 'ASSETS',
  },

  assetTreeWillowAspectRatio: {
    value: 678 / 813,
    type: 'number',
    label: 'Weeping Willow Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeWillowWidth: {
    value: 213,
    type: 'number',
    label: 'Weeping Willow Draw Width',
    group: 'ASSETS',
  },
  assetTreeWillowHeight: {
    value: 256,
    type: 'number',
    label: 'Weeping Willow Draw Height',
    group: 'ASSETS',
  },

  assetTreeWisteriaAspectRatio: {
    value: 804 / 801,
    type: 'number',
    label: 'Lavender Wisteria Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeWisteriaWidth: {
    value: 248,
    type: 'number',
    label: 'Lavender Wisteria Draw Width',
    group: 'ASSETS',
  },
  assetTreeWisteriaHeight: {
    value: 247,
    type: 'number',
    label: 'Lavender Wisteria Draw Height',
    group: 'ASSETS',
  },

  assetTreePalmAspectRatio: {
    value: 496 / 722,
    type: 'number',
    label: 'Sunlit Palm Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreePalmWidth: {
    value: 179,
    type: 'number',
    label: 'Sunlit Palm Draw Width',
    group: 'ASSETS',
  },
  assetTreePalmHeight: {
    value: 260,
    type: 'number',
    label: 'Sunlit Palm Draw Height',
    group: 'ASSETS',
  },

  assetTreeStarlightAspectRatio: {
    value: 679 / 680,
    type: 'number',
    label: 'Starlight Baobab Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeStarlightWidth: {
    value: 246,
    type: 'number',
    label: 'Starlight Baobab Draw Width',
    group: 'ASSETS',
  },
  assetTreeStarlightHeight: {
    value: 246,
    type: 'number',
    label: 'Starlight Baobab Draw Height',
    group: 'ASSETS',
  },

  assetTreeWitheredAspectRatio: {
    value: 337 / 624,
    type: 'number',
    label: 'Withered Tree Aspect Ratio',
    group: 'ASSETS',
  },
  assetTreeWitheredWidth: {
    value: 136,
    type: 'number',
    label: 'Withered Tree Draw Width',
    group: 'ASSETS',
  },
  assetTreeWitheredHeight: {
    value: 252,
    type: 'number',
    label: 'Withered Tree Draw Height',
    group: 'ASSETS',
  },

  assetIconBreakCoffeeAspectRatio: {
    value: 521 / 691,
    type: 'number',
    label: 'Recharge Mug Aspect Ratio',
    group: 'ASSETS',
  },
  assetIconBreakCoffeeWidth: {
    value: 158,
    type: 'number',
    label: 'Recharge Mug Draw Width',
    group: 'ASSETS',
  },
  assetIconBreakCoffeeHeight: {
    value: 210,
    type: 'number',
    label: 'Recharge Mug Draw Height',
    group: 'ASSETS',
  },

  assetIconFocusCoinAspectRatio: {
    value: 618 / 618,
    type: 'number',
    label: 'Focus Coin Aspect Ratio',
    group: 'ASSETS',
  },
  assetIconFocusCoinWidth: {
    value: 36,
    type: 'number',
    label: 'Focus Coin Draw Width',
    group: 'ASSETS',
  },
  assetIconFocusCoinHeight: {
    value: 36,
    type: 'number',
    label: 'Focus Coin Draw Height',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

export type ConfigKey = keyof typeof CONFIG;

export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const PRESETS = {};

export const THEME = {
  displayFont: '"Instrument Serif", Georgia, serif',
  bodyFont: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',
  monoFont: '"IBM Plex Mono", ui-monospace, monospace',
  daylight: {
    shellBg: '#f7f5f0',
    panelBg: '#fdfcf9',
    panelBorder: 'rgba(28, 25, 23, 0.14)',
    ink: '#1c1917',
    mutedInk: '#57534e',
    accent: '#2d6a4f',
    accentHover: '#24553f',
    gold: '#92400e',
    ringTrack: 'rgba(28, 25, 23, 0.14)',
    ringAura: 'rgba(253, 252, 249, 0.78)',
    pillBg: 'rgba(253, 252, 249, 0.94)',
    pillBorder: 'rgba(45, 106, 79, 0.35)',
    warningBg: '#fef3c7',
    warningInk: '#92400e',
  },
  twilight: {
    shellBg: '#171717',
    panelBg: '#242321',
    panelBorder: '#353432',
    ink: '#F1F0ED',
    mutedInk: '#96938D',
    accent: '#55B99B',
    accentHover: '#43a084',
    gold: '#D8AD60',
    ringTrack: 'rgba(241, 240, 237, 0.16)',
    ringAura: 'rgba(23, 23, 23, 0.72)',
    pillBg: 'rgba(36, 35, 33, 0.94)',
    pillBorder: 'rgba(216, 173, 96, 0.38)',
    warningBg: '#2c2416',
    warningInk: '#D8AD60',
  },
} as const;

export const TREE_SPECIES: TreeSpeciesSpec[] = [
  {
    id: 'oak',
    name: 'Oak Sapling',
    cost: 0,
    assetKey: 'tree_oak',
    aspectRatioConfigKey: 'assetTreeOakAspectRatio',
    accentColor: '#34a867',
    canopyGlow: 'rgba(52, 168, 103, 0.32)',
    tagline: 'Sturdy meadow classic for steady study.',
    silhouetteLabel: 'Round Canopy',
  },
  {
    id: 'cherry',
    name: 'Cherry Blossom',
    cost: 0,
    assetKey: 'tree_cherry',
    aspectRatioConfigKey: 'assetTreeCherryAspectRatio',
    accentColor: '#ec6fa0',
    canopyGlow: 'rgba(236, 111, 160, 0.34)',
    tagline: 'Soft spring petals drifting on calm air.',
    silhouetteLabel: 'Blossom Dome',
  },
  {
    id: 'pine',
    name: 'Pine Cedar',
    cost: 0,
    assetKey: 'tree_pine',
    aspectRatioConfigKey: 'assetTreePineAspectRatio',
    accentColor: '#1f8a65',
    canopyGlow: 'rgba(31, 138, 101, 0.32)',
    tagline: 'Crisp evergreen spire for deep focus.',
    silhouetteLabel: 'Tall Conifer',
  },
  {
    id: 'maple',
    name: 'Crimson Maple',
    cost: 40,
    assetKey: 'tree_maple',
    aspectRatioConfigKey: 'assetTreeMapleAspectRatio',
    accentColor: '#ea580c',
    canopyGlow: 'rgba(239, 68, 68, 0.36)',
    tagline: 'Layered scarlet and vermilion autumn foliage.',
    silhouetteLabel: 'Autumn Tiered',
  },
  {
    id: 'ginkgo',
    name: 'Golden Ginkgo',
    cost: 50,
    assetKey: 'tree_ginkgo',
    aspectRatioConfigKey: 'assetTreeGinkgoAspectRatio',
    accentColor: '#e59f1f',
    canopyGlow: 'rgba(229, 159, 31, 0.36)',
    tagline: 'Sunlit autumn fan leaves steeped in warmth.',
    silhouetteLabel: 'Golden Fan',
  },
  {
    id: 'willow',
    name: 'Weeping Willow',
    cost: 65,
    assetKey: 'tree_willow',
    aspectRatioConfigKey: 'assetTreeWillowAspectRatio',
    accentColor: '#4ade80',
    canopyGlow: 'rgba(110, 231, 183, 0.35)',
    tagline: 'Flowing curtains of serene sage and mint vines.',
    silhouetteLabel: 'Weeping Dome',
  },
  {
    id: 'bamboo',
    name: 'Bamboo Grove',
    cost: 80,
    assetKey: 'tree_bamboo',
    aspectRatioConfigKey: 'assetTreeBambooAspectRatio',
    accentColor: '#76b92c',
    canopyGlow: 'rgba(118, 185, 44, 0.32)',
    tagline: 'Resilient stalks swaying in tranquil rhythm.',
    silhouetteLabel: 'Triple Stalk',
  },
  {
    id: 'wisteria',
    name: 'Coral Wisteria',
    cost: 95,
    assetKey: 'tree_wisteria',
    aspectRatioConfigKey: 'assetTreeWisteriaAspectRatio',
    accentColor: '#D97962',
    canopyGlow: 'rgba(217, 121, 98, 0.34)',
    tagline: 'Cascading warm coral and blossom vines in breeze.',
    silhouetteLabel: 'Blossom Cascade',
  },
  {
    id: 'bonsai',
    name: 'Crystal Bonsai',
    cost: 120,
    assetKey: 'tree_bonsai',
    aspectRatioConfigKey: 'assetTreeBonsaiAspectRatio',
    accentColor: '#55B99B',
    canopyGlow: 'rgba(85, 185, 155, 0.34)',
    tagline: 'Sculpted moss-and-stone branches of clarity.',
    silhouetteLabel: 'Sculpted Crown',
  },
  {
    id: 'palm',
    name: 'Sunlit Palm',
    cost: 140,
    assetKey: 'tree_palm',
    aspectRatioConfigKey: 'assetTreePalmAspectRatio',
    accentColor: '#2d6a4f',
    canopyGlow: 'rgba(85, 185, 155, 0.34)',
    tagline: 'Arching coastal emerald fronds on golden sand.',
    silhouetteLabel: 'Coastal Fronds',
  },
  {
    id: 'neon',
    name: 'Luminous Spire',
    cost: 180,
    assetKey: 'tree_neon',
    aspectRatioConfigKey: 'assetTreeNeonAspectRatio',
    accentColor: '#55B99B',
    canopyGlow: 'rgba(85, 185, 155, 0.38)',
    tagline: 'Starlit mint-and-amber nocturnal conifer.',
    silhouetteLabel: 'Luminous Spire',
  },
  {
    id: 'starlight',
    name: 'Starlight Baobab',
    cost: 220,
    assetKey: 'tree_starlight',
    aspectRatioConfigKey: 'assetTreeStarlightAspectRatio',
    accentColor: '#D8AD60',
    canopyGlow: 'rgba(216, 173, 96, 0.42)',
    tagline: 'Celestial evening canopy glowing with amber starlight.',
    silhouetteLabel: 'Starlit Crown',
  },
];

export const LANDSCAPES: LandscapeSpec[] = [
  {
    id: 'campus',
    name: 'Campus Clearing',
    shortName: 'Campus',
    subtitle: 'Sunlit meadow & stone path',
    daylightAssetKey: 'bg_campus_daylight',
    twilightAssetKey: 'bg_campus_twilight',
    aspectRatioConfigKey: 'assetBgDaylightAspectRatio',
    fallbackDaylight: '#f0ede5',
    fallbackTwilight: '#171717',
    accentColor: '#2d6a4f',
    plotTileDaylight:
      'bg-emerald-50/90 border-emerald-200 hover:border-emerald-500',
    plotTileTwilight:
      'bg-emerald-950/45 border-emerald-700/60 hover:border-emerald-400',
    usesSyntheticTwilightGrade: false,
  },
  {
    id: 'autumn',
    name: 'Autumn Maple Ridge',
    shortName: 'Autumn',
    subtitle: 'Warm amber hillside',
    daylightAssetKey: 'bg_autumn_grove',
    twilightAssetKey: 'bg_autumn_grove',
    aspectRatioConfigKey: 'assetBgAutumnGroveAspectRatio',
    fallbackDaylight: '#e8e4da',
    fallbackTwilight: '#20201F',
    accentColor: '#92400e',
    plotTileDaylight: 'bg-amber-50/90 border-amber-200 hover:border-amber-500',
    plotTileTwilight:
      'bg-amber-950/40 border-amber-700/60 hover:border-amber-400',
    usesSyntheticTwilightGrade: true,
  },
  {
    id: 'alpine',
    name: 'Snowy Alpine Meadow',
    shortName: 'Alpine',
    subtitle: 'Peaceful winter valley',
    daylightAssetKey: 'bg_alpine_snow',
    twilightAssetKey: 'bg_alpine_snow',
    aspectRatioConfigKey: 'assetBgAlpineSnowAspectRatio',
    fallbackDaylight: '#f7f5f0',
    fallbackTwilight: '#20201F',
    accentColor: '#55B99B',
    plotTileDaylight: 'bg-stone-100/90 border-stone-300 hover:border-stone-500',
    plotTileTwilight: 'bg-stone-900/55 border-stone-700/70 hover:border-stone-500',
    usesSyntheticTwilightGrade: true,
  },
  {
    id: 'zen',
    name: 'Zen Lakeside Garden',
    shortName: 'Zen Lake',
    subtitle: 'Moss terrace & calm pond',
    daylightAssetKey: 'bg_zen_lakeside',
    twilightAssetKey: 'bg_zen_lakeside',
    aspectRatioConfigKey: 'assetBgZenLakesideAspectRatio',
    fallbackDaylight: '#e8e4da',
    fallbackTwilight: '#171717',
    accentColor: '#2d6a4f',
    plotTileDaylight: 'bg-teal-50/90 border-teal-200 hover:border-teal-500',
    plotTileTwilight:
      'bg-teal-950/45 border-teal-700/60 hover:border-teal-400',
    usesSyntheticTwilightGrade: true,
  },
];

export const STUDY_SUBJECTS: StudySubject[] = [
  'General',
  'Data Structures',
  'Operating Systems',
  'Database Systems',
  'Exam Prep',
];

export const SOUNDSCAPES: SoundscapeSpec[] = [
  {id: 'off', label: 'Quiet Meadow', shortLabel: 'Off'},
  {id: 'rain', label: 'Rainforest Rain', shortLabel: 'Rain'},
  {id: 'library', label: 'Quiet Library', shortLabel: 'Library'},
  {id: 'lofi', label: 'Lo-fi Warm Hum', shortLabel: 'Lo-fi'},
];

export const PACE_MODES: PaceModeSpec[] = [
  {
    id: 'realtime',
    label: 'Real Time (1x)',
    shortLabel: '1x Real',
    multiplier: 1,
    description: 'Authentic study timer pace',
  },
  {
    id: 'fast',
    label: 'Fast (10x)',
    shortLabel: '10x Fast',
    multiplier: 10,
    description: '10x speed study preview',
  },
  {
    id: 'demo',
    label: 'Quick Demo (60x)',
    shortLabel: '60x Demo',
    multiplier: 60,
    description: '1 minute per second for instant testing',
  },
];

export const STORAGE_KEY = 'forest_focus_sanctuary_v1';

export const BACKGROUND_MUSIC_PATH = '/forest-assets/audio/bgm_cozy_study.mp3';

export const ASSETS_MANIFEST: Record<string, string> = {
  bg_campus_daylight: '/forest-assets/images/bg_campus_daylight.png',
  bg_campus_twilight: '/forest-assets/images/bg_campus_twilight.png',
  bg_autumn_grove: '/forest-assets/images/bg_autumn_grove.png',
  bg_alpine_snow: '/forest-assets/images/bg_alpine_snow.png',
  bg_zen_lakeside: '/forest-assets/images/bg_zen_lakeside.png',
  stage_seed: '/forest-assets/images/stage_seed.png',
  stage_sprout: '/forest-assets/images/stage_sprout.png',
  tree_oak: '/forest-assets/images/tree_oak.png',
  tree_cherry: '/forest-assets/images/tree_cherry.png',
  tree_pine: '/forest-assets/images/tree_pine.png',
  tree_maple: '/forest-assets/images/tree_maple.png',
  tree_ginkgo: '/forest-assets/images/tree_ginkgo.png',
  tree_willow: '/forest-assets/images/tree_willow.png',
  tree_bamboo: '/forest-assets/images/tree_bamboo.png',
  tree_wisteria: '/forest-assets/images/tree_wisteria.png',
  tree_bonsai: '/forest-assets/images/tree_bonsai.png',
  tree_palm: '/forest-assets/images/tree_palm.png',
  tree_neon: '/forest-assets/images/tree_neon.png',
  tree_starlight: '/forest-assets/images/tree_starlight.png',
  tree_withered: '/forest-assets/images/tree_withered.png',
  icon_break_coffee: '/forest-assets/images/icon_break_coffee.png',
  icon_focus_coin: '/forest-assets/images/icon_focus_coin.png',
};

// Back-arc scenic meadow coordinates (normalized 0..1) where planted trees bloom behind the central ring
export const MEADOW_TREE_SLOTS: ReadonlyArray<{
  x: number;
  y: number;
  scale: number;
}> = [
  {x: 0.14, y: 0.56, scale: 0.52},
  {x: 0.86, y: 0.56, scale: 0.52},
  {x: 0.22, y: 0.49, scale: 0.44},
  {x: 0.78, y: 0.49, scale: 0.44},
  {x: 0.1, y: 0.65, scale: 0.58},
  {x: 0.9, y: 0.65, scale: 0.58},
  {x: 0.3, y: 0.45, scale: 0.38},
  {x: 0.7, y: 0.45, scale: 0.38},
  {x: 0.18, y: 0.61, scale: 0.5},
  {x: 0.82, y: 0.61, scale: 0.5},
  {x: 0.26, y: 0.55, scale: 0.45},
  {x: 0.74, y: 0.55, scale: 0.45},
  {x: 0.37, y: 0.43, scale: 0.34},
  {x: 0.63, y: 0.43, scale: 0.34},
  {x: 0.06, y: 0.59, scale: 0.48},
  {x: 0.94, y: 0.59, scale: 0.48},
];
