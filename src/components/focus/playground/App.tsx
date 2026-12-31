// tslint:disable
/* eslint-disable */
import {
  Activity,
  ArrowLeft,
  Clock,
  HelpCircle,
  Home,
  Menu,
  Package,
  Play,
  RotateCw,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import './forest-tailwind.css';
import {
  ASSETS_MANIFEST,
  BACKGROUND_MUSIC_PATH,
  getConfig,
  LANDSCAPES,
  LandscapeId,
  MEADOW_TREE_SLOTS,
  PACE_MODES,
  SOUNDSCAPES,
  SoundscapeId,
  STUDY_SUBJECTS,
  StudySubject,
  THEME,
  TREE_SPECIES,
  TreeSpeciesId,
} from './constants';
import {ForestModal} from './ForestModal';
import {
  AmbientParticle,
  computePlanterLevel,
  FloatingReward,
  ForestEntry,
  getDateKey,
  getGrowthStage,
  getLandscapeSpec,
  getSpeciesSpec,
  getStageLabel,
  getYesterdayKey,
  GrowthStage,
  loadSavedProgress,
  SanctuaryPhase,
  SavedSanctuaryProgress,
  saveProgress,
  SunbeamMote,
  ThemeMode,
} from './forestTypes';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  clamp,
  createFixedStepper,
  drawAsset,
  formatTime,
  gameAudio,
  GameState,
  MenuOverlay,
  Overlay,
  prepareCanvas,
  useAssets,
  useInput,
  useIsMobile,
  usePageVisibility,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

interface SessionSimState {
  phase: SanctuaryPhase;
  elapsedSimSeconds: number;
  totalSimSeconds: number;
  lastStage: GrowthStage;
  stagePopTimer: number;
  soilRippleTimer: number;
  celebrationTimer: number;
  witherTimer: number;
  hiddenSinceMs: number | null;
  windowBlurred: boolean;
  clockTime: number;
}

interface CompletionReward {
  coins: number;
  xp: number;
  leveledUp: boolean;
  newLevel: number;
  streak: number;
  speciesName: string;
}

interface BackdropTransition {
  prevLandscape: LandscapeId;
  prevTheme: ThemeMode;
  alpha: number;
}

const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap';

const FOREST_CUSTOM_STYLES = `
.forest-no-scrollbar{scrollbar-width:none;-ms-overflow-style:none;}
.forest-no-scrollbar::-webkit-scrollbar{display:none;}
@keyframes forest-plant-bounce{
  0%{transform:scale(1,1) translateY(0);}
  8%{transform:scale(1.13,0.85) translateY(3px);}
  18%{transform:scale(0.92,1.11) translateY(-6px);}
  30%{transform:scale(1.06,0.94) translateY(1px);}
  42%{transform:scale(0.97,1.04) translateY(-2px);}
  55%{transform:scale(1.02,0.985) translateY(0);}
  70%{transform:scale(0.995,1.008) translateY(0);}
  85%{transform:scale(1,1) translateY(0);}
  100%{transform:scale(1,1) translateY(0);}
}
@keyframes forest-water-wave{
  0%{transform:translateX(-115%) skewX(-18deg);opacity:0;}
  12%{opacity:0.95;}
  68%{opacity:0.82;}
  100%{transform:translateX(145%) skewX(-18deg);opacity:0;}
}
@keyframes forest-water-tide{
  0%{transform:translateY(100%);opacity:0;}
  18%{transform:translateY(12%);opacity:0.65;}
  62%{transform:translateY(0%);opacity:0.45;}
  100%{transform:translateY(18%);opacity:0;}
}
@keyframes forest-drop-arc-a{
  0%{transform:translate3d(-18px,14px,0) scale(0.45);opacity:0;}
  14%{opacity:0.95;}
  46%{transform:translate3d(88px,-12px,0) scale(1.05);opacity:0.92;}
  78%{transform:translate3d(172px,4px,0) scale(0.88);opacity:0.55;}
  100%{transform:translate3d(224px,16px,0) scale(0.5);opacity:0;}
}
@keyframes forest-drop-arc-b{
  0%{transform:translate3d(-14px,-8px,0) scale(0.5);opacity:0;}
  16%{opacity:0.9;}
  50%{transform:translate3d(96px,11px,0) scale(1.0);opacity:0.86;}
  82%{transform:translate3d(184px,-4px,0) scale(0.8);opacity:0.42;}
  100%{transform:translate3d(230px,6px,0) scale(0.45);opacity:0;}
}
@keyframes forest-drop-arc-c{
  0%{transform:translate3d(-12px,6px,0) scale(0.4);opacity:0;}
  18%{opacity:0.88;}
  48%{transform:translate3d(76px,-15px,0) scale(1.12);opacity:0.9;}
  80%{transform:translate3d(160px,8px,0) scale(0.75);opacity:0.35;}
  100%{transform:translate3d(210px,14px,0) scale(0.4);opacity:0;}
}
@keyframes forest-water-ripple{
  0%{transform:translate(-50%,-50%) scale(0.2);opacity:0.75;}
  70%{opacity:0.28;}
  100%{transform:translate(-50%,-50%) scale(2.6);opacity:0;}
}
.forest-plant-bounce-active{
  animation:forest-plant-bounce 2s cubic-bezier(0.22,1,0.36,1) 1 forwards;
}
.forest-water-wave-active{
  animation:forest-water-wave 1.85s ease-in-out 1 forwards;
}
.forest-water-tide-active{
  animation:forest-water-tide 2s ease-out 1 forwards;
}
.forest-water-ripple-active{
  animation:forest-water-ripple 1.25s ease-out 1 forwards;
}
`;

interface ButtonWaterDropSpec {
  id: number;
  leftPct: number;
  topPct: number;
  size: number;
  delayMs: number;
  durationMs: number;
  animName: 'forest-drop-arc-a' | 'forest-drop-arc-b' | 'forest-drop-arc-c';
}

const BUTTON_WATER_DROPS: ReadonlyArray<ButtonWaterDropSpec> = [
  {id: 1, leftPct: 2, topPct: 56, size: 11, delayMs: 0, durationMs: 1650, animName: 'forest-drop-arc-a'},
  {id: 2, leftPct: 6, topPct: 30, size: 8, delayMs: 80, durationMs: 1550, animName: 'forest-drop-arc-b'},
  {id: 3, leftPct: 0, topPct: 68, size: 10, delayMs: 160, durationMs: 1680, animName: 'forest-drop-arc-c'},
  {id: 4, leftPct: 12, topPct: 44, size: 13, delayMs: 220, durationMs: 1600, animName: 'forest-drop-arc-a'},
  {id: 5, leftPct: 4, topPct: 24, size: 7, delayMs: 310, durationMs: 1500, animName: 'forest-drop-arc-b'},
  {id: 6, leftPct: 16, topPct: 64, size: 9, delayMs: 390, durationMs: 1520, animName: 'forest-drop-arc-c'},
  {id: 7, leftPct: 8, topPct: 40, size: 11, delayMs: 470, durationMs: 1450, animName: 'forest-drop-arc-a'},
  {id: 8, leftPct: 20, topPct: 28, size: 8, delayMs: 560, durationMs: 1360, animName: 'forest-drop-arc-b'},
  {id: 9, leftPct: 10, topPct: 60, size: 10, delayMs: 650, durationMs: 1300, animName: 'forest-drop-arc-c'},
  {id: 10, leftPct: 24, topPct: 48, size: 7, delayMs: 740, durationMs: 1200, animName: 'forest-drop-arc-a'},
];

function drawCoverBackground(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null | undefined,
  assetAspectRatio: number,
  canvasWidth: number,
  canvasHeight: number,
  fallbackColor: string,
) {
  if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const imgRatio =
      img.naturalWidth / img.naturalHeight ||
      (Number.isFinite(assetAspectRatio) && assetAspectRatio > 0
        ? assetAspectRatio
        : canvasWidth / canvasHeight);
    const canvasRatio = canvasWidth / Math.max(1, canvasHeight);
    let drawW = canvasWidth;
    let drawH = canvasHeight;
    let offsetX = 0;
    let offsetY = 0;
    if (imgRatio > canvasRatio) {
      drawH = canvasHeight;
      drawW = canvasHeight * imgRatio;
      offsetX = (canvasWidth - drawW) / 2;
    } else {
      drawW = canvasWidth;
      drawH = canvasWidth / imgRatio;
      offsetY = (canvasHeight - drawH) / 2;
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }
}

function drawBotanicalSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null | undefined,
  aspectRatio: number,
  centerX: number,
  groundY: number,
  targetHeight: number,
  swayAngle: number,
  scale: number,
  fallbackColor: string,
) {
  const safeRatio =
    Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 0.8;
  const drawH = Math.max(1, targetHeight * Math.max(0.05, scale));
  const drawW = Math.max(1, drawH * safeRatio);

  ctx.save();
  ctx.translate(centerX, groundY);
  ctx.rotate(swayAngle);
  drawAsset(ctx, img, -drawW / 2, -drawH, drawW, drawH, (fCtx) => {
    // Cozy geometric tree fallback if image unavailable
    fCtx.fillStyle = '#6b4c35';
    fCtx.fillRect(-drawW * 0.1, -drawH * 0.45, drawW * 0.2, drawH * 0.45);
    fCtx.fillStyle = fallbackColor;
    fCtx.beginPath();
    fCtx.arc(0, -drawH * 0.62, Math.max(1, drawW * 0.36), 0, Math.PI * 2);
    fCtx.fill();
  });
  ctx.restore();
}

function drawRoundedPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export interface ForestSanctuaryProps {
  onClose?: () => void;
  onProgressChange?: (progress: SavedSanctuaryProgress) => void;
  onSessionComplete?: (minutes: number) => void;
  onReady?: () => void;
}

export default function App({
  onClose,
  onProgressChange,
  onSessionComplete,
  onReady,
}: ForestSanctuaryProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();

  // --- GLOBAL PAUSE / BACK STATE ---
  const lastCancelRef = useRef(false);

  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');

  // --- ASSETS & VIEWPORT ---
  const {assets, isReady: assetsReady} = useAssets(ASSETS_MANIFEST);
  const isPageVisible = usePageVisibility();
  const isMobile = useIsMobile();

  const readySignaledRef = useRef(false);
  useEffect(() => {
    if (assetsReady && !readySignaledRef.current) {
      readySignaledRef.current = true;
      onReady?.();
    }
  }, [assetsReady, onReady]);

  const canvasWidth = getConfig('baseCanvasWidth');
  const canvasHeight = getConfig('baseCanvasHeight');

  // --- PERSISTENT SANCTUARY PROGRESS ---
  const [progress, setProgress] = useState<SavedSanctuaryProgress>(() =>
    loadSavedProgress(),
  );
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const prevEntriesLenRef = useRef(progress.forestEntries.length);

  useEffect(() => {
    saveProgress(progress);
    onProgressChange?.(progress);
    if (progress.forestEntries.length > prevEntriesLenRef.current) {
      const latest = progress.forestEntries[0];
      if (latest && latest.status === 'alive') {
        onSessionComplete?.(latest.durationMinutes || progress.durationMinutes || 25);
      }
    }
    prevEntriesLenRef.current = progress.forestEntries.length;
  }, [progress, onProgressChange, onSessionComplete]);

  // Inject distinctive cozy Google Fonts and scrollbar-free utility once
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!document.querySelector('link[data-forest-fonts="true"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = GOOGLE_FONTS_HREF;
      link.setAttribute('data-forest-fonts', 'true');
      document.head.appendChild(link);
    }
    let style = document.querySelector<HTMLStyleElement>(
      'style[data-forest-styles="true"]',
    );
    if (!style) {
      style = document.createElement('style');
      style.setAttribute('data-forest-styles', 'true');
      document.head.appendChild(style);
    }
    style.textContent = FOREST_CUSTOM_STYLES;
  }, []);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const computedInitialXp = Math.max(progress.xp, initialScore);
  const startLevel = Math.max(
    initialLevel,
    computePlanterLevel(computedInitialXp),
  );
  const startScore = computedInitialXp;

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
  });
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // --- OVERLAY & SHARED MENU STATES ---
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [forestModalTab, setForestModalTab] = useState<'plot' | 'shop' | null>(
    null,
  );
  const [showGiveUpConfirm, setShowGiveUpConfirm] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [assistOn, setAssistOn] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isInitiatingFocus, setIsInitiatingFocus] = useState(false);
  const [initiationRunId, setInitiationRunId] = useState(0);
  const [hoveredSpeciesId, setHoveredSpeciesId] =
    useState<TreeSpeciesId | null>(null);
  const speciesStripRef = useRef<HTMLDivElement>(null);
  const [speciesScrollEdges, setSpeciesScrollEdges] = useState({
    canLeft: false,
    canRight: true,
  });

  const isGameMenuOpenRef = useRef(isGameMenuOpen);
  isGameMenuOpenRef.current = isGameMenuOpen;
  const isHowToPlayOpenRef = useRef(isHowToPlayOpen);
  isHowToPlayOpenRef.current = isHowToPlayOpen;
  const forestModalTabRef = useRef(forestModalTab);
  forestModalTabRef.current = forestModalTab;
  const showGiveUpConfirmRef = useRef(showGiveUpConfirm);
  showGiveUpConfirmRef.current = showGiveUpConfirm;
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;

  // Smooth canvas crossfade state when switching landscapes or Daylight/Twilight themes
  const bgTransitionRef = useRef<BackdropTransition | null>(null);
  const prevBackdropRef = useRef<{landscape: LandscapeId; theme: ThemeMode}>({
    landscape: progress.selectedLandscape,
    theme: progress.theme,
  });

  // Track active pointer type for subtle ergonomic touch hit-padding on motes
  const usingTouchRef = useRef(false);

  // --- SANCTUARY UI STATE (Low-frequency updates only) ---
  const [sanctuaryPhase, setSanctuaryPhase] = useState<SanctuaryPhase>('idle');
  const [displaySecondsLeft, setDisplaySecondsLeft] = useState<number>(
    progress.durationMinutes * 60,
  );
  const [displayStage, setDisplayStage] = useState<GrowthStage>('seed');
  const [graceBanner, setGraceBanner] = useState<string | null>(null);
  const [witherReason, setWitherReason] = useState<string>('');
  const [lastReward, setLastReward] = useState<CompletionReward | null>(null);
  const [shopNotice, setShopNotice] = useState<string | null>(null);

  const graceBannerTimerRef = useRef<number | null>(null);
  const shopNoticeTimerRef = useRef<number | null>(null);
  const initiationTimerRef = useRef<number | null>(null);

  const clearInitiationEffect = useCallback(() => {
    if (initiationTimerRef.current !== null) {
      window.clearTimeout(initiationTimerRef.current);
      initiationTimerRef.current = null;
    }
    setIsInitiatingFocus(false);
  }, []);

  // --- HIGH-FREQUENCY SIMULATION REFS (Never trigger 60fps React re-renders) ---
  const sessionRef = useRef<SessionSimState>({
    phase: 'idle',
    elapsedSimSeconds: 0,
    totalSimSeconds: progress.durationMinutes * 60,
    lastStage: 'seed',
    stagePopTimer: 0,
    soilRippleTimer: 0,
    celebrationTimer: 0,
    witherTimer: 0,
    hiddenSinceMs: null,
    windowBlurred: false,
    clockTime: 0,
  });

  const motesRef = useRef<SunbeamMote[]>([]);
  const nextMoteIdRef = useRef(1);
  const moteSpawnTimerRef = useRef(1.2);
  const particlesRef = useRef<AmbientParticle[]>([]);
  const rewardsRef = useRef<FloatingReward[]>([]);
  const lastUiSecondRef = useRef(-1);

  const showTimedBanner = useCallback((msg: string) => {
    setGraceBanner(msg);
    if (graceBannerTimerRef.current !== null) {
      window.clearTimeout(graceBannerTimerRef.current);
    }
    graceBannerTimerRef.current = window.setTimeout(() => {
      setGraceBanner(null);
      graceBannerTimerRef.current = null;
    }, 5200);
  }, []);

  const showTimedNotice = useCallback((msg: string) => {
    setShopNotice(msg);
    if (shopNoticeTimerRef.current !== null) {
      window.clearTimeout(shopNoticeTimerRef.current);
    }
    shopNoticeTimerRef.current = window.setTimeout(() => {
      setShopNotice(null);
      shopNoticeTimerRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (graceBannerTimerRef.current !== null) {
        window.clearTimeout(graceBannerTimerRef.current);
      }
      if (shopNoticeTimerRef.current !== null) {
        window.clearTimeout(shopNoticeTimerRef.current);
      }
      if (initiationTimerRef.current !== null) {
        window.clearTimeout(initiationTimerRef.current);
      }
      gameAudio.stopAmbient();
    };
  }, []);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
      gameAudio.playVictoryFanfare();
    } else if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
    }
  }, [gameState.status]);

  useEffect(() => {
    const prev = prevBackdropRef.current;
    if (
      prev.landscape !== progress.selectedLandscape ||
      prev.theme !== progress.theme
    ) {
      bgTransitionRef.current = {
        prevLandscape: prev.landscape,
        prevTheme: prev.theme,
        alpha: 1,
      };
      // Gently fade out previous biome-specific ambient particles during crossfade
      if (prev.landscape !== progress.selectedLandscape) {
        const pts = particlesRef.current;
        for (let i = 0; i < pts.length; i++) {
          const pt = pts[i];
          if (
            pt &&
            (pt.kind === 'leaf' ||
              pt.kind === 'snow' ||
              pt.kind === 'petal' ||
              pt.kind === 'waterglint' ||
              pt.kind === 'firefly')
          ) {
            pt.maxLife = Math.min(pt.maxLife, pt.life + 0.55);
          }
        }
      }
      prevBackdropRef.current = {
        landscape: progress.selectedLandscape,
        theme: progress.theme,
      };
    }
  }, [progress.selectedLandscape, progress.theme]);

  useEffect(() => {
    const canHandleBackKey =
      gameState.status !== 'START' ||
      isGameMenuOpen ||
      isHowToPlayOpen ||
      forestModalTab !== null;
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [gameState.status, isGameMenuOpen, isHowToPlayOpen, forestModalTab]);

  // Sync SFX default volume & ambient soundscape
  useEffect(() => {
    gameAudio.setVolume(getConfig('defaultSfxVolume'));
  }, []);

  useEffect(() => {
    const active =
      gameState.status === 'PLAYING' && !isGameMenuOpen && !sfxMuted;
    if (active) {
      gameAudio.setAmbientSoundscape(
        progress.soundscape,
        progress.ambientVolume,
      );
    } else {
      gameAudio.stopAmbient();
    }
  }, [
    gameState.status,
    isGameMenuOpen,
    sfxMuted,
    progress.soundscape,
    progress.ambientVolume,
  ]);

  const inputRef = useInput(canvasRef, true, {
    width: canvasWidth,
    height: canvasHeight,
  });

  // --- PARTICLE & VFX SPAWNERS ---
  const spawnBurst = useCallback(
    (
      x: number,
      y: number,
      count: number,
      colors: string[],
      kind: 'sparkle' | 'confetti' = 'sparkle',
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const speed =
          kind === 'confetti'
            ? 85 + Math.random() * 190
            : 45 + Math.random() * 115;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy:
            kind === 'confetti'
              ? Math.sin(angle) * speed - 120
              : Math.sin(angle) * speed - 25,
          size:
            kind === 'confetti' ? 5 + Math.random() * 6 : 3 + Math.random() * 4,
          alpha: 1,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 6,
          color: colors[i % colors.length],
          kind,
          life: 0,
          maxLife:
            kind === 'confetti'
              ? 1.8 + Math.random() * 1.4
              : 0.7 + Math.random() * 0.6,
        });
      }
    },
    [],
  );

  const spawnFloatingReward = useCallback(
    (x: number, y: number, text: string, color: string) => {
      rewardsRef.current.push({
        x,
        y,
        vy: -42,
        text,
        color,
        life: 0,
        maxLife: 1.5,
      });
    },
    [],
  );

  // --- CENTRALIZED SANCTUARY LIFECYCLE FUNCTIONS ---
  const resetSanctuaryToIdle = useCallback(() => {
    clearInitiationEffect();
    const durSec = progressRef.current.durationMinutes * 60;
    sessionRef.current = {
      phase: 'idle',
      elapsedSimSeconds: 0,
      totalSimSeconds: durSec,
      lastStage: 'seed',
      stagePopTimer: 0,
      soilRippleTimer: 0,
      celebrationTimer: 0,
      witherTimer: 0,
      hiddenSinceMs: null,
      windowBlurred: false,
      clockTime: sessionRef.current.clockTime,
    };
    lastUiSecondRef.current = durSec;
    setSanctuaryPhase('idle');
    setDisplaySecondsLeft(durSec);
    setDisplayStage('seed');
    setShowGiveUpConfirm(false);
    setLastReward(null);
    setWitherReason('');
    setGraceBanner(null);
  }, [clearInitiationEffect]);

  const startRun = useCallback(
    (level: number, score: number) => {
      levelStartScoreRef.current = score;
      prevLevelRef.current = level;
      runWonRef.current = false;
      motesRef.current = [];
      particlesRef.current = [];
      rewardsRef.current = [];
      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setForestModalTab(null);
      resetSanctuaryToIdle();
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level,
        score,
      }));
      if (sdk) {
        sdk.startGame();
      }
    },
    [sdk, resetSanctuaryToIdle],
  );

  const initGame = useCallback(() => {
    gameAudio.playConfirmSelect();
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(
        computePlanterLevel(progressRef.current.xp),
        progressRef.current.xp,
      );
    }
  }, [startRun, persistenceEnabled]);

  const resetGame = useCallback(() => {
    gameAudio.playConfirmSelect();
    startRun(
      computePlanterLevel(progressRef.current.xp),
      progressRef.current.xp,
    );
  }, [startRun]);

  // --- PLAYGROUND SDK SCORE & LIFECYCLE REPORTING ---
  usePlaygroundGameLifecycle(gameState, sdk);

  // Auto-start when ?autoplay is in URL
  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame]);

  // --- FOCUS SESSION ACTIONS ---
  const startFocusSession = useCallback(() => {
    const p = progressRef.current;
    const totalSec = p.durationMinutes * 60;
    sessionRef.current = {
      ...sessionRef.current,
      phase: 'focus',
      elapsedSimSeconds: 0,
      totalSimSeconds: totalSec,
      lastStage: 'seed',
      stagePopTimer: 0.55,
      soilRippleTimer: 1.0,
      celebrationTimer: 0,
      witherTimer: 0,
      hiddenSinceMs: null,
      windowBlurred: false,
    };
    lastUiSecondRef.current = totalSec;
    setSanctuaryPhase('focus');
    setDisplaySecondsLeft(totalSec);
    setDisplayStage('seed');
    setShowGiveUpConfirm(false);
    setGraceBanner(null);
    setLastReward(null);
    setWitherReason('');
    // Gently retract sidebar so the sanctuary shines unobstructed during focus
    setIsSidebarOpen(false);

    // Dedicated 2-second elastic bounce + flowing internal water-drop initiation window
    clearInitiationEffect();
    setIsInitiatingFocus(true);
    setInitiationRunId((n) => n + 1);
    initiationTimerRef.current = window.setTimeout(() => {
      setIsInitiatingFocus(false);
      initiationTimerRef.current = null;
    }, 2000);

    gameAudio.playConfirmSelect();
    spawnBurst(
      canvasWidth / 2,
      canvasHeight * 0.45,
      14,
      ['#86efac', '#7dd3fc', '#ffffff'],
      'sparkle',
    );
  }, [canvasWidth, canvasHeight, spawnBurst, clearInitiationEffect]);

  const completeFocusSession = useCallback(() => {
    const p = progressRef.current;
    const spec = getSpeciesSpec(p.selectedSpecies);
    const coinMult = p.strictMode ? getConfig('strictCoinMultiplier') : 1;
    const coinsEarned = Math.max(1, Math.round(p.durationMinutes * coinMult));
    const xpEarned = Math.max(1, Math.round(p.durationMinutes * getConfig('xpPerMinute')));

    const nowTs = Date.now();
    const todayKey = getDateKey(nowTs);
    const yesterdayKey = getYesterdayKey(nowTs);
    let nextStreak = p.streak;
    if (p.lastFocusDateKey === todayKey) {
      nextStreak = Math.max(1, p.streak);
    } else if (p.lastFocusDateKey === yesterdayKey) {
      nextStreak = p.streak + 1;
    } else {
      nextStreak = 1;
    }

    const oldLevel = computePlanterLevel(p.xp);
    const nextXp = p.xp + xpEarned;
    const newLevel = computePlanterLevel(nextXp);
    const leveledUp = newLevel > oldLevel;

    const newEntry: ForestEntry = {
      id: `tree_${nowTs}_${Math.random().toString(36).slice(2, 7)}`,
      speciesId: p.selectedSpecies,
      subject: p.selectedSubject,
      durationMinutes: p.durationMinutes,
      strictMode: p.strictMode,
      status: 'alive',
      timestamp: nowTs,
      coinsEarned,
      xpEarned,
    };

    clearInitiationEffect();
    const nextEntries = [newEntry, ...p.forestEntries].slice(0, 500);

    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + coinsEarned,
      xp: nextXp,
      streak: nextStreak,
      lastFocusDateKey: todayKey,
      forestEntries: nextEntries,
    }));

    setGameState((prev) => ({
      ...prev,
      score: Math.max(prev.score + xpEarned, nextXp),
      level: Math.max(prev.level, newLevel),
    }));

    sessionRef.current.phase = 'complete';
    sessionRef.current.elapsedSimSeconds = sessionRef.current.totalSimSeconds;
    sessionRef.current.lastStage = 'mature';
    sessionRef.current.celebrationTimer = 1.0;
    sessionRef.current.stagePopTimer = 0.7;

    setSanctuaryPhase('complete');
    setDisplaySecondsLeft(0);
    setDisplayStage('mature');
    setShowGiveUpConfirm(false);
    setLastReward({
      coins: coinsEarned,
      xp: xpEarned,
      leveledUp,
      newLevel,
      streak: nextStreak,
      speciesName: spec.name,
    });

    if (leveledUp) {
      gameAudio.playLevelUpStinger();
    } else {
      gameAudio.playVictoryFanfare();
    }

    spawnBurst(
      canvasWidth / 2,
      canvasHeight * 0.4,
      46,
      [spec.accentColor, '#fde68a', '#f472b6', '#6ee7b7', '#ffffff'],
      'confetti',
    );
    spawnFloatingReward(
      canvasWidth / 2,
      canvasHeight * 0.28,
      `+${coinsEarned} Coins · +${xpEarned} XP`,
      '#fde68a',
    );

    // Grand Sanctuary Mastery check: all 12 species unlocked & thriving grove
    const livingCount = nextEntries.filter((e) => e.status === 'alive').length;
    if (
      livingCount >= 24 &&
      p.unlockedSpecies.length >= TREE_SPECIES.length
    ) {
      setGameState((prev) => ({
        ...prev,
        status: 'VICTORY',
        score: Math.max(prev.score + xpEarned, nextXp),
        level: Math.max(prev.level, newLevel),
      }));
    }
  }, [canvasWidth, canvasHeight, spawnBurst, spawnFloatingReward, clearInitiationEffect]);

  const witherActiveSession = useCallback(
    (reason: string) => {
      if (sessionRef.current.phase !== 'focus') return;
      clearInitiationEffect();
      const p = progressRef.current;
      const nowTs = Date.now();
      const witheredEntry: ForestEntry = {
        id: `wither_${nowTs}_${Math.random().toString(36).slice(2, 7)}`,
        speciesId: p.selectedSpecies,
        subject: p.selectedSubject,
        durationMinutes: p.durationMinutes,
        strictMode: p.strictMode,
        status: 'withered',
        timestamp: nowTs,
        coinsEarned: 0,
        xpEarned: 0,
      };
      setProgress((prev) => ({
        ...prev,
        forestEntries: [witheredEntry, ...prev.forestEntries].slice(0, 500),
      }));

      sessionRef.current.phase = 'withered';
      sessionRef.current.witherTimer = 1.0;
      sessionRef.current.hiddenSinceMs = null;
      setSanctuaryPhase('withered');
      setShowGiveUpConfirm(false);
      setWitherReason(reason);
      setGraceBanner(null);
      gameAudio.playDefeatMotif();
      spawnBurst(
        canvasWidth / 2,
        canvasHeight * 0.44,
        18,
        ['#94a3b8', '#cbd5e1', '#64748b'],
        'sparkle',
      );
    },
    [canvasWidth, canvasHeight, spawnBurst, clearInitiationEffect],
  );

  const startRechargeBreak = useCallback(() => {
    const breakSec = getConfig('breakDurationMinutes') * 60;
    sessionRef.current = {
      ...sessionRef.current,
      phase: 'break',
      elapsedSimSeconds: 0,
      totalSimSeconds: breakSec,
      stagePopTimer: 0.5,
      hiddenSinceMs: null,
    };
    lastUiSecondRef.current = breakSec;
    setSanctuaryPhase('break');
    setDisplaySecondsLeft(breakSec);
    setLastReward(null);
    gameAudio.playPotionGulp();
    spawnBurst(
      canvasWidth / 2,
      canvasHeight * 0.46,
      16,
      ['#7dd3fc', '#e0f2fe', '#fde68a'],
      'sparkle',
    );
  }, [canvasWidth, canvasHeight, spawnBurst]);

  // --- STRICT MODE 10-SECOND GRACE TIMER & TAB VISIBILITY HANDLING ---
  useEffect(() => {
    const handleVisibility = () => {
      const sim = sessionRef.current;
      if (
        gameStateRef.current.status !== 'PLAYING' ||
        isGameMenuOpenRef.current
      ) {
        sim.hiddenSinceMs = null;
        return;
      }
      if (sim.phase !== 'focus' && sim.phase !== 'break') return;

      if (document.hidden) {
        if (sim.hiddenSinceMs === null) {
          sim.hiddenSinceMs = Date.now();
        }
        return;
      }

      if (sim.hiddenSinceMs !== null) {
        const awaySec = Math.max(0, (Date.now() - sim.hiddenSinceMs) / 1000);
        sim.hiddenSinceMs = null;

        const p = progressRef.current;
        const paceObj =
          PACE_MODES.find((m) => m.id === p.paceMode) ?? PACE_MODES[0];

        if (sim.phase === 'focus' && p.strictMode) {
          const graceLimit =
            getConfig('strictGraceSeconds') +
            (assistOnRef.current ? getConfig('assistGraceBonusSeconds') : 0);
          if (awaySec > graceLimit) {
            witherActiveSession(
              `Strict Mode: away for ${Math.round(awaySec)}s (limit ${graceLimit}s).`,
            );
            return;
          }
          const remainingGrace = Math.max(
            1,
            Math.ceil(graceLimit - awaySec),
          );
          showTimedBanner(
            `Welcome back! Sapling saved (${remainingGrace}s grace margin).`,
          );
        }

        // Catch up wall-clock elapsed time seamlessly
        sim.elapsedSimSeconds = Math.min(
          sim.totalSimSeconds,
          sim.elapsedSimSeconds + awaySec * paceObj.multiplier,
        );
      }
    };

    const handleBlur = () => {
      sessionRef.current.windowBlurred = true;
    };
    const handleFocus = () => {
      sessionRef.current.windowBlurred = false;
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [witherActiveSession, showTimedBanner]);

  // --- SPECIES SHOP HANDLERS ---
  const handleSelectSpecies = useCallback(
    (id: TreeSpeciesId) => {
      if (!progressRef.current.unlockedSpecies.includes(id)) return;
      gameAudio.playCrispClick();
      setProgress((prev) => ({...prev, selectedSpecies: id}));
    },
    [],
  );

  const handleUnlockSpecies = useCallback(
    (id: TreeSpeciesId) => {
      const spec = getSpeciesSpec(id);
      const p = progressRef.current;
      if (p.unlockedSpecies.includes(id)) {
        handleSelectSpecies(id);
        return;
      }
      if (p.coins < spec.cost) {
        gameAudio.playErrorBuzz();
        showTimedNotice(
          `Need ${spec.cost - p.coins} more Focus Coins to unlock ${spec.name}.`,
        );
        return;
      }
      gameAudio.playConfirmSelect();
      gameAudio.playPowerupChime();
      setProgress((prev) => ({
        ...prev,
        coins: prev.coins - spec.cost,
        unlockedSpecies: [...prev.unlockedSpecies, id],
        selectedSpecies: id,
      }));
      showTimedNotice(`Unlocked & equipped ${spec.name}!`);
    },
    [handleSelectSpecies, showTimedNotice],
  );

  // --- CANVAS POINTER TAP (Interactive Drifting Sunbeam Motes) ---
  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (
        gameStateRef.current.status !== 'PLAYING' ||
        isGameMenuOpenRef.current ||
        forestModalTabRef.current !== null
      ) {
        return;
      }
      usingTouchRef.current =
        e.pointerType === 'touch' || e.pointerType === 'pen';
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const lx = ((e.clientX - rect.left) / rect.width) * canvasWidth;
      const ly = ((e.clientY - rect.top) / rect.height) * canvasHeight;

      const baseR = getConfig('moteTapRadius');
      const touchMult = usingTouchRef.current
        ? getConfig('touchMoteRadiusMultiplier')
        : 1;
      const assistMult = assistOnRef.current
        ? getConfig('assistMoteRadiusMultiplier')
        : 1;
      const hitRadius = baseR * touchMult * assistMult;

      const motes = motesRef.current;
      let hitIndex = -1;
      let bestDist = Infinity;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const dist = Math.hypot(m.x - lx, m.y - ly);
        if (dist <= hitRadius + m.radius && dist < bestDist) {
          bestDist = dist;
          hitIndex = i;
        }
      }

      if (hitIndex >= 0) {
        const mote = motes[hitIndex];
        motes.splice(hitIndex, 1);

        const coinBonus = getConfig('moteRewardCoins');
        const xpBonus = getConfig('moteRewardXp');
        const oldLvl = computePlanterLevel(progressRef.current.xp);
        const nextXp = progressRef.current.xp + xpBonus;
        const newLvl = computePlanterLevel(nextXp);

        setProgress((prev) => ({
          ...prev,
          coins: prev.coins + coinBonus,
          xp: prev.xp + xpBonus,
        }));
        setGameState((prev) => ({
          ...prev,
          score: Math.max(prev.score + xpBonus, nextXp),
          level: Math.max(prev.level, newLvl),
        }));

        if (newLvl > oldLvl) {
          gameAudio.playLevelUpStinger();
        } else {
          gameAudio.playCoinPickup();
        }

        spawnBurst(
          mote.x,
          mote.y,
          12,
          ['#fde68a', '#fbbf24', '#ffffff', '#a7f3d0'],
          'sparkle',
        );
        spawnFloatingReward(
          mote.x,
          mote.y - 12,
          `+${coinBonus} Coin · +${xpBonus} XP`,
          '#fde68a',
        );
        return;
      }

      // Gentle tactile soil ripple if tapping the central planter mound
      const centerX = canvasWidth / 2;
      const centerY = canvasHeight * 0.405;
      if (Math.hypot(lx - centerX, ly - centerY) <= getConfig('ringRadius')) {
        sessionRef.current.soilRippleTimer = Math.max(
          sessionRef.current.soilRippleTimer,
          0.65,
        );
        sessionRef.current.stagePopTimer = Math.max(
          sessionRef.current.stagePopTimer,
          0.28,
        );
        gameAudio.playCrispClick();
      }
    },
    [canvasWidth, canvasHeight, spawnBurst, spawnFloatingReward],
  );

  // --- KEYBOARD SHORTCUTS (Esc, F, Space/Enter) ---
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      const isFormInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        lastCancelRef.current = true;
        if (isHowToPlayOpenRef.current) {
          setIsHowToPlayOpen(false);
          gameAudio.playCrispClick();
          return;
        }
        if (showGiveUpConfirmRef.current) {
          setShowGiveUpConfirm(false);
          gameAudio.playCrispClick();
          return;
        }
        if (forestModalTabRef.current !== null) {
          setForestModalTab(null);
          gameAudio.playCrispClick();
          return;
        }
        const status = gameStateRef.current.status;
        if (status === 'PLAYING') {
          setIsGameMenuOpen((prev) => !prev);
          gameAudio.playCrispClick();
        } else if (status === 'START') {
          exitChat({}).catch(() => {});
        } else {
          setGameState((prev) => ({...prev, status: 'START'}));
        }
        return;
      }

      if (isFormInput) return;

      if (
        (e.key === 'f' || e.key === 'F') &&
        gameStateRef.current.status === 'PLAYING' &&
        !isGameMenuOpenRef.current &&
        !isHowToPlayOpenRef.current &&
        !showGiveUpConfirmRef.current
      ) {
        e.preventDefault();
        gameAudio.playCrispClick();
        setForestModalTab((prev) => (prev ? null : 'plot'));
        return;
      }

      if (
        (e.key === ' ' || e.code === 'Space' || e.key === 'Enter') &&
        gameStateRef.current.status === 'PLAYING' &&
        !isGameMenuOpenRef.current &&
        !isHowToPlayOpenRef.current &&
        forestModalTabRef.current === null &&
        !showGiveUpConfirmRef.current
      ) {
        const activeEl = document.activeElement;
        if (activeEl instanceof HTMLButtonElement) return;
        if (sessionRef.current.phase === 'idle') {
          e.preventDefault();
          startFocusSession();
        } else if (sessionRef.current.phase === 'complete') {
          e.preventDefault();
          startRechargeBreak();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitChat, startFocusSession, startRechargeBreak]);

  // --- SIMULATION UPDATE LOOP (60Hz fixed step) ---
  const update = (dt: number) => {
    const sim = sessionRef.current;
    const isPausedOverlay =
      isGameMenuOpenRef.current ||
      isHowToPlayOpenRef.current ||
      gameStateRef.current.status !== 'PLAYING';

    // Always advance gentle ambiance clock on canvas even on Start screen
    sim.clockTime += dt;

    // Advance smooth backdrop crossfade
    if (bgTransitionRef.current) {
      bgTransitionRef.current.alpha = Math.max(
        0,
        bgTransitionRef.current.alpha - dt * 1.85,
      );
      if (bgTransitionRef.current.alpha <= 0.004) {
        bgTransitionRef.current = null;
      }
    }

    if (sim.stagePopTimer > 0) {
      sim.stagePopTimer = Math.max(0, sim.stagePopTimer - dt * 1.45);
    }
    if (sim.soilRippleTimer > 0) {
      sim.soilRippleTimer = Math.max(0, sim.soilRippleTimer - dt * 0.9);
    }
    if (sim.celebrationTimer > 0) {
      sim.celebrationTimer = Math.max(0, sim.celebrationTimer - dt * 0.5);
    }

    const p = progressRef.current;
    const activeSpecies = getSpeciesSpec(p.selectedSpecies);

    // Active countdown update (only when PLAYING and not paused by Game Menu)
    if (!isPausedOverlay) {
      const paceObj =
        PACE_MODES.find((m) => m.id === p.paceMode) ?? PACE_MODES[0];

      if (sim.phase === 'focus') {
        sim.elapsedSimSeconds = Math.min(
          sim.totalSimSeconds,
          sim.elapsedSimSeconds + dt * paceObj.multiplier,
        );
        const ratio =
          sim.totalSimSeconds > 0
            ? clamp(sim.elapsedSimSeconds / sim.totalSimSeconds, 0, 1)
            : 1;
        const nextStage = getGrowthStage(ratio);

        if (nextStage !== sim.lastStage) {
          sim.lastStage = nextStage;
          sim.stagePopTimer = 0.85;
          sim.soilRippleTimer = 0.75;
          setDisplayStage(nextStage);
          gameAudio.playPowerupChime();
          spawnBurst(
            canvasWidth / 2,
            canvasHeight * 0.48,
            22,
            [activeSpecies.accentColor, '#fde68a', '#ffffff'],
            'sparkle',
          );
        }

        const secsLeft = Math.max(
          0,
          Math.ceil(sim.totalSimSeconds - sim.elapsedSimSeconds),
        );
        if (secsLeft !== lastUiSecondRef.current) {
          lastUiSecondRef.current = secsLeft;
          setDisplaySecondsLeft(secsLeft);
        }

        if (sim.elapsedSimSeconds >= sim.totalSimSeconds) {
          completeFocusSession();
        }
      } else if (sim.phase === 'break') {
        sim.elapsedSimSeconds = Math.min(
          sim.totalSimSeconds,
          sim.elapsedSimSeconds + dt * paceObj.multiplier,
        );
        const secsLeft = Math.max(
          0,
          Math.ceil(sim.totalSimSeconds - sim.elapsedSimSeconds),
        );
        if (secsLeft !== lastUiSecondRef.current) {
          lastUiSecondRef.current = secsLeft;
          setDisplaySecondsLeft(secsLeft);
        }
        if (sim.elapsedSimSeconds >= sim.totalSimSeconds) {
          gameAudio.playPowerupChime();
          showTimedBanner('Recharge complete! Ready to plant your next tree.');
          resetSanctuaryToIdle();
        }
      }

      // Spawn drifting collectible Sunbeam Motes
      moteSpawnTimerRef.current -= dt;
      const maxMotes = getConfig('maxActiveMotes');
      if (moteSpawnTimerRef.current <= 0 && motesRef.current.length < maxMotes) {
        moteSpawnTimerRef.current = 2.4 + Math.random() * 2.2;
        const fromLeft = Math.random() < 0.5;
        const spawnX = fromLeft
          ? 70 + Math.random() * 160
          : canvasWidth - 70 - Math.random() * 160;
        const spawnY = 120 + Math.random() * (canvasHeight * 0.55);
        motesRef.current.push({
          id: nextMoteIdRef.current++,
          x: spawnX,
          y: spawnY,
          vx: (fromLeft ? 1 : -1) * (18 + Math.random() * 24),
          vy: (Math.random() - 0.5) * 14,
          radius: 13 + Math.random() * 6,
          phase: Math.random() * Math.PI * 2,
          alpha: 0,
          life: 0,
          maxLife: 11 + Math.random() * 6,
        });
      }
    }

    // Update drifting Sunbeam Motes
    const motes = motesRef.current;
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i];
      m.life += dt;
      m.x += m.vx * dt;
      m.y += (m.vy + Math.sin(sim.clockTime * 1.6 + m.phase) * 14) * dt;
      const fadeIn = clamp(m.life / 1.0, 0, 1);
      const fadeOut = clamp((m.maxLife - m.life) / 1.5, 0, 1);
      m.alpha = Math.min(fadeIn, fadeOut);
      if (
        m.life >= m.maxLife ||
        m.x < -50 ||
        m.x > canvasWidth + 50 ||
        m.y < -50 ||
        m.y > canvasHeight + 50
      ) {
        motes.splice(i, 1);
      }
    }

    // Spawn weather particles synced to Soundscape + gentle biome-specific ambient particles
    const particles = particlesRef.current;
    if (particles.length < 135) {
      // 1. Active Soundscape Layer
      if (p.soundscape === 'rain') {
        for (let k = 0; k < 2; k++) {
          particles.push({
            x: Math.random() * (canvasWidth + 180) - 60,
            y: -20,
            vx: -115,
            vy: 560 + Math.random() * 180,
            size: 14 + Math.random() * 10,
            alpha: 0.35 + Math.random() * 0.25,
            rotation: 0,
            vRot: 0,
            color: p.theme === 'twilight' ? '#93c5fd' : '#60a5fa',
            kind: 'rain',
            life: 0,
            maxLife: 1.8,
          });
        }
      } else if (p.soundscape === 'library' && Math.random() < 0.25) {
        particles.push({
          x: Math.random() * canvasWidth,
          y: Math.random() * canvasHeight * 0.8,
          vx: 8 + Math.random() * 12,
          vy: -4 + Math.random() * 8,
          size: 2 + Math.random() * 2.5,
          alpha: 0.42,
          rotation: 0,
          vRot: 0,
          color: p.theme === 'twilight' ? '#fde68a' : '#fffbeb',
          kind: 'dust',
          life: 0,
          maxLife: 4.5 + Math.random() * 2.5,
        });
      } else if (p.soundscape === 'lofi' && Math.random() < 0.14) {
        particles.push({
          x: Math.random() * canvasWidth,
          y: canvasHeight + 10,
          vx: (Math.random() - 0.5) * 18,
          vy: -24 - Math.random() * 22,
          size: 7 + Math.random() * 11,
          alpha: 0.26,
          rotation: 0,
          vRot: 0,
          color: p.theme === 'twilight' ? '#f59e0b' : '#fbbf24',
          kind: 'orb',
          life: 0,
          maxLife: 7 + Math.random() * 3,
        });
      }

      // 2. Landscape Biome Signature Ambient Particles
      const biome = p.selectedLandscape;
      if (biome === 'autumn') {
        if (Math.random() < 0.19) {
          const autumnPalette = ['#f59e0b', '#d97706', '#c2410c', '#fbbf24', '#ea580c'];
          particles.push({
            x: Math.random() * (canvasWidth + 120) - 60,
            y: -18,
            vx: 18 + Math.random() * 28,
            vy: 28 + Math.random() * 26,
            size: 5.5 + Math.random() * 4.5,
            alpha: p.theme === 'twilight' ? 0.62 : 0.82,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 2.6,
            color:
              autumnPalette[Math.floor(Math.random() * autumnPalette.length)],
            kind: 'leaf',
            life: 0,
            maxLife: 9 + Math.random() * 4,
          });
        }
        if (p.theme === 'twilight' && Math.random() < 0.06) {
          particles.push({
            x: 80 + Math.random() * (canvasWidth - 160),
            y: canvasHeight * (0.28 + Math.random() * 0.55),
            vx: (Math.random() - 0.5) * 16,
            vy: (Math.random() - 0.5) * 12,
            size: 3 + Math.random() * 2.5,
            alpha: 0.8,
            rotation: Math.random() * Math.PI * 2,
            vRot: 1.5,
            color: '#fbbf24',
            kind: 'firefly',
            life: 0,
            maxLife: 5 + Math.random() * 3,
          });
        }
      } else if (biome === 'alpine') {
        if (Math.random() < 0.34) {
          const snowPalette = ['#ffffff', '#f0f9ff', '#dbeafe'];
          particles.push({
            x: Math.random() * (canvasWidth + 120) - 60,
            y: -12,
            vx: -8 + Math.random() * 24,
            vy: 24 + Math.random() * 28,
            size: 2.2 + Math.random() * 3.4,
            alpha: p.theme === 'twilight' ? 0.72 : 0.82,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 1.4,
            color: snowPalette[Math.floor(Math.random() * snowPalette.length)],
            kind: 'snow',
            life: 0,
            maxLife: 10 + Math.random() * 4,
          });
        }
      } else if (biome === 'zen') {
        if (Math.random() < 0.16) {
          const petalPalette = ['#fbcfe8', '#fce7f3', '#fde2e4', '#fff1f2'];
          particles.push({
            x: Math.random() * (canvasWidth + 100) - 50,
            y: -14,
            vx: 14 + Math.random() * 20,
            vy: 18 + Math.random() * 20,
            size: 4 + Math.random() * 3.5,
            alpha: p.theme === 'twilight' ? 0.58 : 0.78,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 2.2,
            color:
              petalPalette[Math.floor(Math.random() * petalPalette.length)],
            kind: 'petal',
            life: 0,
            maxLife: 9 + Math.random() * 4,
          });
        }
        // Subtle water / lantern sparkles over the lakeside pond band
        if (Math.random() < 0.12) {
          particles.push({
            x: canvasWidth * (0.14 + Math.random() * 0.72),
            y: canvasHeight * (0.37 + Math.random() * 0.15),
            vx: (Math.random() - 0.5) * 6,
            vy: 0,
            size: 3 + Math.random() * 4,
            alpha: p.theme === 'twilight' ? 0.65 : 0.52,
            rotation: Math.random() * Math.PI * 2,
            vRot: 0,
            color: p.theme === 'twilight' ? '#fde68a' : '#ecfeff',
            kind: 'waterglint',
            life: 0,
            maxLife: 2.2 + Math.random() * 1.8,
          });
        }
        if (p.theme === 'twilight' && Math.random() < 0.06) {
          particles.push({
            x: 90 + Math.random() * (canvasWidth - 180),
            y: canvasHeight * (0.32 + Math.random() * 0.5),
            vx: (Math.random() - 0.5) * 14,
            vy: (Math.random() - 0.5) * 10,
            size: 3 + Math.random() * 2.5,
            alpha: 0.82,
            rotation: Math.random() * Math.PI * 2,
            vRot: 1.4,
            color: '#fde68a',
            kind: 'firefly',
            life: 0,
            maxLife: 5.5 + Math.random() * 3,
          });
        }
      } else {
        // Campus Clearing: soft meadow specks / species petals in Daylight, fireflies in Twilight
        if (p.theme === 'twilight') {
          if (Math.random() < 0.11) {
            particles.push({
              x: 60 + Math.random() * (canvasWidth - 120),
              y: canvasHeight * (0.28 + Math.random() * 0.56),
              vx: (Math.random() - 0.5) * 18,
              vy: (Math.random() - 0.5) * 12,
              size: 3 + Math.random() * 2.6,
              alpha: 0.85,
              rotation: Math.random() * Math.PI * 2,
              vRot: 1.5,
              color: Math.random() < 0.7 ? '#fde047' : '#bef264',
              kind: 'firefly',
              life: 0,
              maxLife: 5.5 + Math.random() * 3.5,
            });
          }
        } else if (Math.random() < 0.14) {
          const petalColor =
            p.selectedSpecies === 'cherry'
              ? '#fbcfe8'
              : p.selectedSpecies === 'maple'
                ? '#fca5a5'
                : p.selectedSpecies === 'ginkgo'
                  ? '#fde047'
                  : p.selectedSpecies === 'wisteria'
                    ? '#f5b5a4'
                    : p.selectedSpecies === 'willow'
                      ? '#a7f3d0'
                      : p.selectedSpecies === 'palm'
                        ? '#bbf7d0'
                        : p.selectedSpecies === 'neon'
                          ? '#55B99B'
                          : p.selectedSpecies === 'starlight'
                            ? '#fef08a'
                            : '#dcfce7';
          particles.push({
            x: Math.random() * canvasWidth,
            y: -15,
            vx: 14 + Math.random() * 22,
            vy: 20 + Math.random() * 22,
            size: 3.5 + Math.random() * 3.5,
            alpha: 0.62,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 2.2,
            color: petalColor,
            kind: 'petal',
            life: 0,
            maxLife: 8 + Math.random() * 4,
          });
        }
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rotation += pt.vRot * dt;

      if (pt.kind === 'confetti') {
        pt.vy += 260 * dt;
        pt.vx *= Math.max(0, 1 - 1.1 * dt);
      } else if (pt.kind === 'petal') {
        pt.x += Math.sin(sim.clockTime * 2 + pt.rotation) * 14 * dt;
      } else if (pt.kind === 'leaf') {
        pt.x += Math.sin(sim.clockTime * 1.9 + pt.rotation) * 28 * dt;
        pt.y += Math.cos(sim.clockTime * 1.4 + pt.rotation) * 8 * dt;
      } else if (pt.kind === 'snow') {
        pt.x += Math.sin(sim.clockTime * 1.3 + pt.rotation) * 18 * dt;
      } else if (pt.kind === 'firefly') {
        pt.x += Math.sin(sim.clockTime * 1.6 + pt.rotation) * 12 * dt;
        pt.y += Math.cos(sim.clockTime * 2.1 + pt.rotation) * 10 * dt;
      } else if (pt.kind === 'rain' && pt.y > canvasHeight * 0.72) {
        if (Math.random() < 0.22 && particles.length < 150) {
          particles.push({
            x: pt.x,
            y: pt.y,
            vx: 0,
            vy: 0,
            size: 6,
            alpha: 0.35,
            rotation: 0,
            vRot: 0,
            color: pt.color,
            kind: 'ripple',
            life: 0,
            maxLife: 0.45,
          });
        }
        particles.splice(i, 1);
        continue;
      }

      if (pt.life >= pt.maxLife || pt.y > canvasHeight + 40) {
        particles.splice(i, 1);
      }
    }

    // Update floating reward texts
    const rewards = rewardsRef.current;
    for (let i = rewards.length - 1; i >= 0; i--) {
      const r = rewards[i];
      r.life += dt;
      r.y += r.vy * dt;
      if (r.life >= r.maxLife) {
        rewards.splice(i, 1);
      }
    }
  };

  // --- CANVAS RENDERER (60fps) ---
  const draw = (ctx: CanvasRenderingContext2D) => {
    prepareCanvas(ctx, canvasWidth, canvasHeight);
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const p = progressRef.current;
    const sim = sessionRef.current;
    const isTwilight = p.theme === 'twilight';
    const themeColors = isTwilight ? THEME.twilight : THEME.daylight;
    const speciesSpec = getSpeciesSpec(p.selectedSpecies);
    const t = sim.clockTime;

    // 1 & 2. Selectable Sanctuary Landscape Backdrop + Atmospheric Lighting & Smooth Crossfade
    const drawLandscapeLayer = (
      landscapeId: LandscapeId,
      layerTwilight: boolean,
    ) => {
      const lSpec = getLandscapeSpec(landscapeId);
      const bgKey = layerTwilight
        ? lSpec.twilightAssetKey
        : lSpec.daylightAssetKey;
      const aspectRatio = getConfig(lSpec.aspectRatioConfigKey) as number;
      drawCoverBackground(
        ctx,
        assets[bgKey],
        aspectRatio,
        canvasWidth,
        canvasHeight,
        layerTwilight ? lSpec.fallbackTwilight : lSpec.fallbackDaylight,
      );

      ctx.save();
      if (layerTwilight && lSpec.usesSyntheticTwilightGrade) {
        // Harmonious warm charcoal dusk atmospheric grade so Twilight mode stays restful across every biome
        const veil = ctx.createLinearGradient(0, 0, 0, canvasHeight);
        if (landscapeId === 'autumn') {
          veil.addColorStop(0, 'rgba(23, 21, 19, 0.62)');
          veil.addColorStop(0.52, 'rgba(32, 26, 23, 0.45)');
          veil.addColorStop(1, 'rgba(23, 20, 18, 0.54)');
        } else if (landscapeId === 'alpine') {
          veil.addColorStop(0, 'rgba(20, 22, 22, 0.60)');
          veil.addColorStop(0.5, 'rgba(26, 28, 28, 0.42)');
          veil.addColorStop(1, 'rgba(20, 22, 22, 0.50)');
        } else {
          // Zen Lakeside Garden
          veil.addColorStop(0, 'rgba(18, 23, 21, 0.60)');
          veil.addColorStop(0.5, 'rgba(22, 28, 25, 0.45)');
          veil.addColorStop(1, 'rgba(18, 23, 21, 0.50)');
        }
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // Soft moonlit clearing accent
        const moonGlow = ctx.createRadialGradient(
          canvasWidth * 0.5,
          canvasHeight * 0.42,
          30,
          canvasWidth * 0.5,
          canvasHeight * 0.42,
          canvasWidth * 0.42,
        );
        moonGlow.addColorStop(
          0,
          landscapeId === 'alpine'
            ? 'rgba(241, 240, 237, 0.14)'
            : landscapeId === 'autumn'
              ? 'rgba(216, 173, 96, 0.12)'
              : 'rgba(85, 185, 155, 0.12)',
        );
        moonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = moonGlow;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      }

      if (!layerTwilight) {
        if (landscapeId === 'campus' || landscapeId === 'autumn') {
          const rayGrad = ctx.createLinearGradient(
            canvasWidth * 0.15,
            0,
            canvasWidth * 0.55,
            canvasHeight * 0.78,
          );
          rayGrad.addColorStop(
            0,
            landscapeId === 'autumn'
              ? 'rgba(255, 226, 174, 0.18)'
              : 'rgba(255, 250, 224, 0.16)',
          );
          rayGrad.addColorStop(1, 'rgba(255, 250, 224, 0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(canvasWidth * 0.12 + Math.sin(t * 0.25) * 20, 0);
          ctx.lineTo(canvasWidth * 0.38 + Math.sin(t * 0.25) * 20, 0);
          ctx.lineTo(canvasWidth * 0.62, canvasHeight);
          ctx.lineTo(canvasWidth * 0.28, canvasHeight);
          ctx.closePath();
          ctx.fill();
        } else if (landscapeId === 'alpine') {
          // Soft pale winter sky brightness & gentle frost shimmer
          const frostGlow = ctx.createRadialGradient(
            canvasWidth * 0.5,
            canvasHeight * 0.16,
            20,
            canvasWidth * 0.5,
            canvasHeight * 0.24,
            canvasWidth * 0.48,
          );
          frostGlow.addColorStop(0, 'rgba(240, 249, 255, 0.18)');
          frostGlow.addColorStop(1, 'rgba(240, 249, 255, 0)');
          ctx.fillStyle = frostGlow;
          ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        } else if (landscapeId === 'zen') {
          // Subtle warm lantern shimmer on the lakeside garden stone lanterns
          const lPulse = 0.14 + 0.05 * Math.sin(t * 2.1);
          const gR = ctx.createRadialGradient(
            canvasWidth * 0.94,
            canvasHeight * 0.39,
            3,
            canvasWidth * 0.94,
            canvasHeight * 0.39,
            68,
          );
          gR.addColorStop(0, `rgba(253, 212, 120, ${lPulse.toFixed(2)})`);
          gR.addColorStop(1, 'rgba(253, 212, 120, 0)');
          ctx.fillStyle = gR;
          ctx.beginPath();
          ctx.arc(canvasWidth * 0.94, canvasHeight * 0.39, 68, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Twinkling evening stars in upper sky for every Twilight landscape
        for (let s = 0; s < 24; s++) {
          const sx = ((s * 173) % (canvasWidth - 80)) + 40;
          const sy = ((s * 67) % Math.floor(canvasHeight * 0.26)) + 16;
          const twinkle =
            0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.9 + s * 1.7));
          ctx.fillStyle =
            landscapeId === 'alpine'
              ? `rgba(224, 242, 254, ${twinkle.toFixed(2)})`
              : `rgba(255, 250, 225, ${twinkle.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.5, 1.3 + (s % 2) * 0.8), 0, Math.PI * 2);
          ctx.fill();
        }

        // Biome-positioned warm twilight lantern / dusk glows
        const lanternPulse = 0.22 + 0.08 * Math.sin(t * 2.2);
        const drawLantern = (
          lx: number,
          ly: number,
          r: number,
          rgb = '251, 191, 36',
        ) => {
          const safeR = Math.max(1, r);
          const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, safeR);
          g.addColorStop(0, `rgba(${rgb}, ${lanternPulse.toFixed(2)})`);
          g.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(lx, ly, safeR, 0, Math.PI * 2);
          ctx.fill();
        };
        if (landscapeId === 'zen') {
          drawLantern(canvasWidth * 0.215, canvasHeight * 0.345, 92);
          drawLantern(canvasWidth * 0.94, canvasHeight * 0.39, 108);
        } else if (landscapeId === 'campus') {
          drawLantern(canvasWidth * 0.16, canvasHeight * 0.49, 95);
          drawLantern(canvasWidth * 0.84, canvasHeight * 0.49, 95);
        } else if (landscapeId === 'autumn') {
          drawLantern(
            canvasWidth * 0.15,
            canvasHeight * 0.54,
            95,
            '245, 158, 11',
          );
          drawLantern(
            canvasWidth * 0.85,
            canvasHeight * 0.54,
            95,
            '245, 158, 11',
          );
        } else if (landscapeId === 'alpine') {
          drawLantern(
            canvasWidth * 0.5,
            canvasHeight * 0.14,
            135,
            '186, 230, 253',
          );
        }
      }
      ctx.restore();
    };

    drawLandscapeLayer(p.selectedLandscape, isTwilight);
    const trans = bgTransitionRef.current;
    if (trans && trans.alpha > 0.004) {
      const easedAlpha = trans.alpha * trans.alpha * (3 - 2 * trans.alpha);
      ctx.save();
      ctx.globalAlpha = clamp(easedAlpha, 0, 1);
      drawLandscapeLayer(trans.prevLandscape, trans.prevTheme === 'twilight');
      ctx.restore();
    }

    // 3. Background Planted Campus Meadow Trees (up to 16 living trees blooming around clearing)
    const livingTrees = p.forestEntries.filter((e) => e.status === 'alive');
    const meadowCount = Math.min(livingTrees.length, MEADOW_TREE_SLOTS.length);
    for (let i = 0; i < meadowCount; i++) {
      const entry = livingTrees[i];
      const slot = MEADOW_TREE_SLOTS[i];
      if (!entry || !slot) continue;
      const spec = getSpeciesSpec(entry.speciesId);
      const ratio = getConfig(spec.aspectRatioConfigKey) as number;
      const sx = slot.x * canvasWidth;
      const sy = slot.y * canvasHeight;
      const sway = Math.sin(t * 1.3 + i * 0.9) * 0.028;

      // Ground contact shadow
      ctx.save();
      ctx.fillStyle = isTwilight
        ? 'rgba(5, 10, 20, 0.38)'
        : 'rgba(30, 58, 40, 0.18)';
      ctx.beginPath();
      ctx.ellipse(
        sx,
        sy - 4,
        Math.max(1, 44 * slot.scale),
        Math.max(1, 14 * slot.scale),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();

      drawBotanicalSprite(
        ctx,
        assets[spec.assetKey],
        ratio,
        sx,
        sy,
        240 * slot.scale,
        sway,
        1,
        spec.accentColor,
      );
    }

    // 4. Central Sanctuary Radial Progress Ring & Active Tree Planter
    const cx = canvasWidth / 2;
    const cy = canvasHeight * 0.405;
    const ringR = getConfig('ringRadius');

    const progressRatio =
      sim.phase === 'focus' || sim.phase === 'break'
        ? sim.totalSimSeconds > 0
          ? clamp(sim.elapsedSimSeconds / sim.totalSimSeconds, 0, 1)
          : 0
        : sim.phase === 'complete'
          ? 1
          : 0;

    // Determine ring stroke accent color
    const isStrictWarning =
      sim.phase === 'focus' && p.strictMode && sim.windowBlurred;
    const ringColor =
      sim.phase === 'withered'
        ? '#94a3b8'
        : sim.phase === 'break'
          ? '#38bdf8'
          : isStrictWarning
            ? '#f59e0b'
            : speciesSpec.accentColor;

    // Soft circular frosted sanctuary aura behind central planter
    ctx.save();
    const auraGrad = ctx.createRadialGradient(
      cx,
      cy,
      ringR * 0.15,
      cx,
      cy,
      ringR * 1.15,
    );
    auraGrad.addColorStop(0, themeColors.ringAura);
    auraGrad.addColorStop(
      0.78,
      isTwilight ? 'rgba(23, 23, 23, 0.48)' : 'rgba(253, 252, 249, 0.34)',
    );
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, ringR * 1.15), 0, Math.PI * 2);
    ctx.fill();

    // Soil-planting expanding ripple ring
    if (sim.soilRippleTimer > 0) {
      const ripProg = 1 - sim.soilRippleTimer;
      const ripR = Math.max(1, ringR * (0.45 + ripProg * 0.72));
      ctx.strokeStyle =
        sim.phase === 'withered'
          ? `rgba(148, 163, 184, ${(sim.soilRippleTimer * 0.55).toFixed(2)})`
          : `rgba(134, 239, 172, ${(sim.soilRippleTimer * 0.65).toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, ripR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ring Track
    ctx.strokeStyle = themeColors.ringTrack;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, ringR), 0, Math.PI * 2);
    ctx.stroke();

    // Stage Milestone Ticks (15%, 45%, 85%) during focus/idle
    if (sim.phase === 'focus' || sim.phase === 'idle') {
      const milestones = [
        getConfig('seedStageEnd'),
        getConfig('sproutStageEnd'),
        getConfig('saplingStageEnd'),
      ];
      milestones.forEach((m) => {
        const ang = -Math.PI / 2 + m * Math.PI * 2;
        const innerR = ringR - 11;
        const outerR = ringR + 11;
        ctx.strokeStyle =
          progressRatio >= m
            ? ringColor
            : isTwilight
              ? 'rgba(255,255,255,0.28)'
              : 'rgba(30,53,41,0.28)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
        ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
        ctx.stroke();
      });
    }

    // Active Radial Progress Arc
    if (progressRatio > 0.002) {
      const startAng = -Math.PI / 2;
      const endAng = startAng + progressRatio * Math.PI * 2;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = 14;
      ctx.strokeStyle = ringColor;
      ctx.shadowColor = ringColor;
      ctx.shadowBlur = isStrictWarning
        ? 18 + Math.sin(t * 8) * 8
        : 16;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1, ringR), startAng, endAng);
      ctx.stroke();

      // Leading glowing orb tip
      const tipX = cx + Math.cos(endAng) * ringR;
      const tipY = cy + Math.sin(endAng) * ringR;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(tipX, tipY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (sim.phase === 'idle') {
      // Gentle breathing preview dashed ring in idle
      ctx.save();
      ctx.setLineDash([10, 12]);
      ctx.strokeStyle = speciesSpec.accentColor;
      ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 2);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1, ringR + 16), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Central Planter Soft Ground Shadow
    const groundY = cy + ringR * 0.62;
    ctx.save();
    ctx.fillStyle = isTwilight
      ? 'rgba(6, 11, 22, 0.5)'
      : 'rgba(30, 58, 40, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, groundY - 4, 86, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5. Central Botanical Entity (strictly respecting original asset aspect ratios)
    const popEase =
      sim.stagePopTimer > 0
        ? 1 + Math.sin(sim.stagePopTimer * Math.PI) * 0.16
        : 1;
    const gentleSway =
      sim.phase === 'withered'
        ? Math.sin(t * 1.1) * 0.012
        : Math.sin(t * 1.7) * 0.032;

    if (sim.phase === 'break') {
      // Recharge Break Coffee Mug + rising procedural steam curls
      const mugRatio = getConfig('assetIconBreakCoffeeAspectRatio');
      const mugH = 192;
      const bobY = Math.sin(t * 2.1) * 5;
      drawBotanicalSprite(
        ctx,
        assets['icon_break_coffee'],
        mugRatio,
        cx,
        groundY - 6 + bobY,
        mugH,
        Math.sin(t * 1.4) * 0.02,
        popEase,
        '#38bdf8',
      );
      // Soft animated extra steam wisps
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const st = (t * 0.7 + i * 0.33) % 1;
        const sx = cx - 18 + i * 18 + Math.sin(st * Math.PI * 2 + i) * 10;
        const sy = groundY - mugH - st * 44;
        ctx.fillStyle = `rgba(255, 255, 255, ${((1 - st) * 0.35).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1, 5 + st * 9), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (sim.phase === 'withered') {
      drawBotanicalSprite(
        ctx,
        assets['tree_withered'],
        getConfig('assetTreeWitheredAspectRatio'),
        cx,
        groundY,
        228,
        gentleSway,
        1,
        '#94a3b8',
      );
    } else if (sim.phase === 'idle' || sim.phase === 'complete') {
      // Preview or matured full tree of selected species
      const ratio = getConfig(speciesSpec.aspectRatioConfigKey) as number;
      const targetH = 234;
      // Subtle species glow halo on completion or mystical species
      if (
        sim.phase === 'complete' ||
        p.selectedSpecies === 'bonsai' ||
        p.selectedSpecies === 'neon' ||
        p.selectedSpecies === 'starlight'
      ) {
        ctx.save();
        const glowR = 118 + Math.sin(t * 2.8) * 10;
        const g = ctx.createRadialGradient(
          cx,
          cy - 10,
          12,
          cx,
          cy - 10,
          Math.max(1, glowR),
        );
        g.addColorStop(0, speciesSpec.canopyGlow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy - 10, Math.max(1, glowR), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawBotanicalSprite(
        ctx,
        assets[speciesSpec.assetKey],
        ratio,
        cx,
        groundY,
        targetH,
        gentleSway,
        popEase,
        speciesSpec.accentColor,
      );
    } else {
      // Active Focus Growth Stages: Seed (0-15%) -> Sprout (15-45%) -> Sapling (45-85%) -> Mature (85-100%)
      const stage = getGrowthStage(progressRatio);
      if (stage === 'seed') {
        const subScale = 0.9 + (progressRatio / getConfig('seedStageEnd')) * 0.14;
        drawBotanicalSprite(
          ctx,
          assets['stage_seed'],
          getConfig('assetStageSeedAspectRatio'),
          cx,
          groundY,
          126,
          gentleSway * 0.4,
          subScale * popEase,
          '#84cc16',
        );
      } else if (stage === 'sprout') {
        const stageSpan =
          getConfig('sproutStageEnd') - getConfig('seedStageEnd');
        const localP = clamp(
          (progressRatio - getConfig('seedStageEnd')) / Math.max(0.01, stageSpan),
          0,
          1,
        );
        const subScale = 0.88 + localP * 0.2;
        drawBotanicalSprite(
          ctx,
          assets['stage_sprout'],
          getConfig('assetStageSproutAspectRatio'),
          cx,
          groundY,
          168,
          gentleSway * 0.8,
          subScale * popEase,
          '#34d399',
        );
      } else if (stage === 'sapling') {
        const stageSpan =
          getConfig('saplingStageEnd') - getConfig('sproutStageEnd');
        const localP = clamp(
          (progressRatio - getConfig('sproutStageEnd')) /
            Math.max(0.01, stageSpan),
          0,
          1,
        );
        const ratio = getConfig(speciesSpec.aspectRatioConfigKey) as number;
        const subScale = 0.68 + localP * 0.18;
        drawBotanicalSprite(
          ctx,
          assets[speciesSpec.assetKey],
          ratio,
          cx,
          groundY,
          234,
          gentleSway,
          subScale * popEase,
          speciesSpec.accentColor,
        );
      } else {
        const ratio = getConfig(speciesSpec.aspectRatioConfigKey) as number;
        drawBotanicalSprite(
          ctx,
          assets[speciesSpec.assetKey],
          ratio,
          cx,
          groundY,
          234,
          gentleSway,
          1.0 * popEase,
          speciesSpec.accentColor,
        );
      }
    }

    // 6. Crisp High-Contrast Timer & Stage Readout Pill right below the Ring
    const timerSec =
      sim.phase === 'idle'
        ? p.durationMinutes * 60
        : sim.phase === 'complete'
          ? 0
          : Math.max(0, Math.ceil(sim.totalSimSeconds - sim.elapsedSimSeconds));
    const timerStr = formatTime(timerSec);
    const stageStr =
      sim.phase === 'idle'
        ? `${speciesSpec.name} · Ready`
        : sim.phase === 'focus'
          ? `${getStageLabel(getGrowthStage(progressRatio))} · ${Math.round(progressRatio * 100)}%`
          : sim.phase === 'complete'
            ? `${speciesSpec.name} Matured!`
            : sim.phase === 'break'
              ? '5-Min Recharge Break'
              : 'Sapling Withered';

    const pillW = 304;
    const pillH = 66;
    const pillX = cx - pillW / 2;
    const pillY = cy + ringR + 14;

    ctx.save();
    ctx.fillStyle = themeColors.pillBg;
    ctx.strokeStyle =
      sim.phase === 'withered' ? '#64748b' : themeColors.pillBorder;
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
    ctx.shadowBlur = 16;
    drawRoundedPill(ctx, pillX, pillY, pillW, pillH, 20);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = themeColors.ink;
    ctx.font = `700 30px ${THEME.monoFont}`;
    ctx.fillText(timerStr, cx, pillY + 26);

    ctx.fillStyle = themeColors.mutedInk;
    ctx.font = `700 13px ${THEME.bodyFont}`;
    ctx.fillText(stageStr, cx, pillY + 50);
    ctx.restore();

    // 7. Interactive Drifting Sunbeam Motes (Tap for Bonus Coins & XP!)
    const motes = motesRef.current;
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      if (!m || m.alpha <= 0.01) continue;
      const pulse = 1 + 0.16 * Math.sin(t * 3.6 + m.phase);
      const outerR = Math.max(1, m.radius * 2.2 * pulse);
      const coreR = Math.max(1, m.radius * 0.58 * pulse);

      ctx.save();
      ctx.globalAlpha = m.alpha;
      const g = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, outerR);
      if (isTwilight) {
        g.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        g.addColorStop(0.45, 'rgba(251, 191, 36, 0.45)');
        g.addColorStop(1, 'rgba(251, 191, 36, 0)');
      } else {
        g.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        g.addColorStop(0.42, 'rgba(250, 204, 21, 0.58)');
        g.addColorStop(1, 'rgba(250, 204, 21, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(m.x, m.y, outerR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(m.x, m.y, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Weather, Petal, Sparkle & Confetti Particles
    const particles = particlesRef.current;
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      if (!pt) continue;
      const lifeRatio = clamp(1 - pt.life / Math.max(0.01, pt.maxLife), 0, 1);
      ctx.save();
      ctx.globalAlpha = pt.alpha * lifeRatio;
      if (pt.kind === 'rain') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x - pt.size * 0.2, pt.y + pt.size);
        ctx.stroke();
      } else if (pt.kind === 'ripple') {
        const rr = Math.max(1, pt.size + (1 - lifeRatio) * 18);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, rr, rr * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'leaf') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rotation);
        const flutter = 0.45 + 0.55 * Math.abs(Math.cos(pt.rotation * 1.3));
        ctx.scale(1, flutter);
        ctx.fillStyle = pt.color;
        const s = Math.max(1.5, pt.size);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.9, -s * 0.25, 0, s);
        ctx.quadraticCurveTo(-s * 0.9, -s * 0.25, 0, -s);
        ctx.closePath();
        ctx.fill();
      } else if (pt.kind === 'snow') {
        ctx.translate(pt.x, pt.y);
        ctx.fillStyle = pt.color;
        const r = Math.max(1, pt.size);
        if (r > 3.6) {
          ctx.rotate(pt.rotation);
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = 1.25;
          for (let spoke = 0; spoke < 3; spoke++) {
            const ang = (spoke * Math.PI) / 3;
            const dx = Math.cos(ang) * r;
            const dy = Math.sin(ang) * r;
            ctx.beginPath();
            ctx.moveTo(-dx, -dy);
            ctx.lineTo(dx, dy);
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (pt.kind === 'waterglint') {
        const shimmer = 0.45 + 0.55 * Math.sin(t * 4.2 + pt.rotation);
        ctx.globalAlpha = pt.alpha * lifeRatio * shimmer;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(
          pt.x,
          pt.y,
          Math.max(1.5, pt.size * 2.1),
          Math.max(0.8, pt.size * 0.45),
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      } else if (pt.kind === 'firefly') {
        const pulse = 0.45 + 0.55 * Math.sin(t * 4.5 + pt.rotation);
        const fade =
          Math.min(1, pt.life / 0.8) * lifeRatio * pulse;
        ctx.globalAlpha = pt.alpha * fade;
        const haloR = Math.max(2, pt.size * 3.1);
        const g = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, haloR);
        g.addColorStop(0, pt.color);
        g.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, haloR, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'petal' || pt.kind === 'confetti') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rotation);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          Math.max(1, pt.size),
          Math.max(1, pt.size * 0.55),
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(1, pt.size), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Floating Reward Popups (+Coin / +XP)
    const rewards = rewardsRef.current;
    for (let i = 0; i < rewards.length; i++) {
      const r = rewards[i];
      if (!r) continue;
      const alpha = clamp(1 - r.life / Math.max(0.01, r.maxLife), 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 18px ${THEME.bodyFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(23, 23, 23, 0.82)';
      ctx.strokeText(r.text, r.x, r.y);
      ctx.fillStyle = r.color;
      ctx.fillText(r.text, r.x, r.y);
      ctx.restore();
    }
  };

  // --- REF-CACHED GAME LOOP ---
  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  const drawCanvasFrame = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawRef.current(ctx);
  }, []);

  const handleCancelInput = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;
    lastCancelRef.current = input.actions.cancel;
  }, [inputRef]);

  useEffect(() => {
    if (!isPageVisible) return;

    stepperRef.current = createFixedStepper(
      getConfig('stepMs'),
      getConfig('maxSubSteps'),
    );
    let raf = 0;
    const loop = (time: number) => {
      handleCancelInput();
      stepperRef.current?.(time, (dt) => updateRef.current(dt));
      drawCanvasFrame();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [assetsReady, drawCanvasFrame, handleCancelInput, isPageVisible]);

  // --- SPECIES STRIP SCROLL HELPERS ---
  const syncSpeciesScrollEdges = useCallback(() => {
    const el = speciesStripRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setSpeciesScrollEdges({
      canLeft: el.scrollLeft > 2,
      canRight: el.scrollLeft < maxScroll - 2,
    });
  }, []);

  const scrollSpeciesStrip = useCallback((direction: -1 | 1) => {
    const el = speciesStripRef.current;
    if (!el) return;
    gameAudio.playCrispClick();
    el.scrollBy({left: direction * 116, behavior: 'smooth'});
  }, []);

  useEffect(() => {
    if (gameState.status !== 'PLAYING' || !isSidebarOpen) return;
    syncSpeciesScrollEdges();
    window.addEventListener('resize', syncSpeciesScrollEdges);
    return () => window.removeEventListener('resize', syncSpeciesScrollEdges);
  }, [gameState.status, isSidebarOpen, syncSpeciesScrollEdges]);

  // --- DERIVED UI VALUES ---
  const isTwilight = progress.theme === 'twilight';
  const planterLevel = computePlanterLevel(progress.xp);
  const livingTreesCount = useMemo(
    () => progress.forestEntries.filter((e) => e.status === 'alive').length,
    [progress.forestEntries],
  );
  const activeSpeciesSpec = getSpeciesSpec(progress.selectedSpecies);
  const activeLandscapeSpec = getLandscapeSpec(progress.selectedLandscape);
  const previewSpeciesSpec = hoveredSpeciesId
    ? getSpeciesSpec(hoveredSpeciesId)
    : activeSpeciesSpec;
  const isPreviewSpeciesUnlocked = progress.unlockedSpecies.includes(
    previewSpeciesSpec.id,
  );
  const activeSoundscapeSpec =
    SOUNDSCAPES.find((s) => s.id === progress.soundscape) ?? SOUNDSCAPES[0];
  const activePaceSpec =
    PACE_MODES.find((m) => m.id === progress.paceMode) ?? PACE_MODES[0];
  const projectedCoins = Math.round(
    progress.durationMinutes *
      (progress.strictMode ? getConfig('strictCoinMultiplier') : 1),
  );
  const projectedXp = progress.durationMinutes * getConfig('xpPerMinute');

  const isMusicPlaying =
    gameState.status === 'PLAYING' && !isGameMenuOpen;

  const pillSurface = isTwilight
    ? 'bg-[#242321] border-[#353432] text-[#F1F0ED]'
    : 'bg-[#f0ede5] border-[#1c1917]/15 text-[#1c1917]';

  const liquidGlassHeaderStyle: React.CSSProperties = isTwilight
    ? {
        backdropFilter: 'blur(18px) saturate(160%)',
        WebkitBackdropFilter: 'blur(18px) saturate(160%)',
        background:
          'linear-gradient(180deg, rgba(23, 23, 23, 0.84) 0%, rgba(23, 23, 23, 0.74) 100%)',
        borderBottom: '1px solid #353432',
        boxShadow: '0 8px 24px -8px rgba(0, 0, 0, 0.45)',
      }
    : {
        backdropFilter: 'blur(18px) saturate(160%)',
        WebkitBackdropFilter: 'blur(18px) saturate(160%)',
        background:
          'linear-gradient(180deg, rgba(247, 245, 240, 0.86) 0%, rgba(247, 245, 240, 0.76) 100%)',
        borderBottom: '1px solid rgba(28, 25, 23, 0.12)',
        boxShadow: '0 8px 24px -8px rgba(28, 25, 23, 0.12)',
      };

  const glassHeaderPill = isTwilight
    ? 'bg-[#242321]/80 border-[#353432] text-[#F1F0ED]'
    : 'bg-[#fdfcf9]/80 border-[#1c1917]/15 text-[#1c1917]';

  const panelSurface = isTwilight
    ? 'bg-[#242321] border-[#353432] text-[#F1F0ED]'
    : 'bg-[#fdfcf9] border-[#1c1917]/14 text-[#1c1917]';

  const mutedText = isTwilight ? 'text-[#96938D]' : 'text-[#57534e]';

  const activeBackdropKey = isTwilight
    ? activeLandscapeSpec.twilightAssetKey
    : activeLandscapeSpec.daylightAssetKey;

  const liquidGlassDrawerStyle: React.CSSProperties = isTwilight
    ? {
        backdropFilter: 'blur(18px) saturate(160%)',
        WebkitBackdropFilter: 'blur(18px) saturate(160%)',
        background:
          'linear-gradient(180deg, rgba(36, 35, 33, 0.88) 0%, rgba(23, 23, 23, 0.86) 100%)',
        border: '1px solid #353432',
        boxShadow: '0 20px 44px -10px rgba(0, 0, 0, 0.56)',
      }
    : {
        backdropFilter: 'blur(18px) saturate(160%)',
        WebkitBackdropFilter: 'blur(18px) saturate(160%)',
        background:
          'linear-gradient(180deg, rgba(253, 252, 249, 0.88) 0%, rgba(247, 245, 240, 0.84) 100%)',
        border: '1px solid rgba(28, 25, 23, 0.14)',
        boxShadow: '0 18px 40px -10px rgba(28, 25, 23, 0.16)',
      };

  const glassLabelText = isTwilight ? 'text-[#F1F0ED]' : 'text-[#1c1917]';
  const glassMutedText = isTwilight ? 'text-[#96938D]' : 'text-[#57534e]';
  const glassControlSurface = isTwilight
    ? 'bg-[#20201F]/85 border-[#353432] text-[#F1F0ED] hover:bg-[#2c2b28]'
    : 'bg-[#fdfcf9]/80 border-[#1c1917]/15 text-[#1c1917] hover:bg-[#f0ede5]';
  const glassTextShadow = isTwilight
    ? {textShadow: '0 1px 2px rgba(0, 0, 0, 0.45)'}
    : {textShadow: 'none'};
  const isSetupLocked = sanctuaryPhase !== 'idle';

  return (
    <div
      className={`forest-sanctuary-root fixed inset-0 z-[1500] w-screen h-screen overflow-hidden touch-none flex flex-col ${
        isTwilight ? 'bg-[#171717] text-[#F1F0ED]' : 'bg-[#f7f5f0] text-[#1c1917]'
      }`}
      style={{fontFamily: THEME.bodyFont}}>
      {!assetsReady && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#171717] text-[#F1F0ED] gap-3">
          <Sparkles size={32} className="text-[#55B99B] animate-pulse" />
          <div
            className="text-xl font-normal"
            style={{fontFamily: THEME.displayFont}}>
            Growing Your Campus Clearing...
          </div>
        </div>
      )}

      <BackgroundMusic
        url={BACKGROUND_MUSIC_PATH}
        isPlaying={isMusicPlaying}
        isMuted={musicMuted}
        volume={getConfig('defaultMusicVolume')}
      />

      {/* FULL-VIEWPORT SANCTUARY BACKDROP & LIVE CANVAS (Extends behind Liquid-Glass Top Bar & Sidebar) */}
      <div className="absolute inset-0 z-0 overflow-hidden flex items-center justify-center">
        {/* Soft full-bleed ambient landscape fill behind responsive canvas (enhances portrait & Liquid Glass refraction) */}
        {assetsReady && (
          <div
            className="absolute inset-0 pointer-events-none overflow-hidden"
            aria-hidden="true">
            <img
              src={ASSETS_MANIFEST[activeBackdropKey]}
              alt=""
              className="w-full h-full object-cover scale-105 blur-md opacity-85"
            />
            <div
              className="absolute inset-0"
              style={{
                background: isTwilight
                  ? 'rgba(23, 23, 23, 0.58)'
                  : 'rgba(247, 245, 240, 0.22)',
              }}
            />
          </div>
        )}

        {/* LIVE SANCTUARY CANVAS (100% Full-Bleed Cover — Fills Entire Viewport) */}
        {assetsReady && (
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onPointerDown={handleCanvasPointerDown}
            style={{
              width: `max(100%, calc(100vh * ${canvasWidth} / ${canvasHeight}))`,
              height: `max(100%, calc(100vw * ${canvasHeight} / ${canvasWidth}))`,
              maxWidth: 'none',
              maxHeight: 'none',
              flexShrink: 0,
            }}
            className="cursor-pointer block relative z-[1]"
          />
        )}
      </div>

      {/* LIQUID-GLASS TOP HUD HEADER (Single-row fit at 360px, live sanctuary visible behind frosted glass) */}
      <header
        style={liquidGlassHeaderStyle}
        className={`relative z-20 w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1 sm:gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1.5 shrink-0 ${glassLabelText}`}>
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 min-w-0">
          <span
            className="font-extrabold text-[11px] sm:text-sm tracking-tight whitespace-nowrap pr-0.5"
            style={{fontFamily: THEME.displayFont, ...glassTextShadow}}>
            Forest Focus
          </span>

          {/* Focus Coins Liquid-Glass Pill */}
          <div
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] sm:text-xs font-extrabold whitespace-nowrap ${glassHeaderPill}`}
            style={glassTextShadow}
            title="Focus Coins">
            <img
              src={ASSETS_MANIFEST.icon_focus_coin}
              alt="Coins"
              className="w-3.5 h-3.5 object-contain"
            />
            <span style={{fontFamily: THEME.monoFont}}>{progress.coins}</span>
          </div>

          {/* Planter Level & XP Liquid-Glass Pill (hidden under 430px to keep 360px strictly single-row) */}
          <div
            className={`max-[430px]:hidden inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] sm:text-xs font-extrabold whitespace-nowrap ${glassHeaderPill}`}
            style={glassTextShadow}
            title="Planter Level & Total Focus XP">
            <Star size={11} className="text-amber-500 shrink-0" />
            <span>Lv.{planterLevel}</span>
            <span
              className={`max-[560px]:hidden ${glassMutedText}`}
              style={{fontFamily: THEME.monoFont}}>
              · {progress.xp} XP
            </span>
          </div>

          {/* Focus Streak Liquid-Glass Pill */}
          <div
            className={`max-[640px]:hidden inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] sm:text-xs font-extrabold whitespace-nowrap ${glassHeaderPill}`}
            style={glassTextShadow}
            title="Daily Focus Streak">
            <Zap size={11} className="text-emerald-500 shrink-0" />
            <span>{progress.streak}d</span>
          </div>

          {/* My Campus Forest Liquid-Glass Button (All Time Living Trees Total) */}
          <button
            type="button"
            aria-label={`Open My Campus Forest (${livingTreesCount} living ${
              livingTreesCount === 1 ? 'tree' : 'trees'
            } planted all time)`}
            title={`My Campus Forest · ${livingTreesCount} planted`}
            onClick={() => {
              gameAudio.playCrispClick();
              setForestModalTab('plot');
            }}
            className={`inline-flex items-center gap-1 min-h-[32px] px-2 py-1 rounded-xl border text-[10px] sm:text-xs font-extrabold whitespace-nowrap transition-all active:scale-95 ${
              isTwilight
                ? 'bg-emerald-500/25 border-emerald-300/45 text-emerald-50 hover:bg-emerald-500/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                : 'bg-emerald-700/80 border-emerald-400/50 text-white hover:bg-emerald-700/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_2px_8px_rgba(16,80,48,0.2)]'
            }`}>
            <Trophy size={12} className="shrink-0" />
            <span className="max-[400px]:hidden">My Forest ·</span>
            <span style={{fontFamily: THEME.monoFont}}>{livingTreesCount}</span>
          </button>
        </div>

        {/* RIGHT UTILITY CONTROLS (Theme Toggle, Icon-Only Sidebar Toggle, Persistent Menu) */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 shrink-0 min-w-0">
          {onClose && (
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}
              aria-label="Back to Student Dashboard"
              title="Back to Student Dashboard"
              style={glassTextShadow}
              className={`inline-flex items-center justify-center gap-1 min-h-[32px] px-2 py-1 rounded-xl border text-[10px] sm:text-xs font-extrabold whitespace-nowrap transition-all active:scale-95 ${glassControlSurface}`}>
              <ArrowLeft size={12} className="shrink-0" />
              <span>Dashboard</span>
            </button>
          )}
          {/* Daylight / Twilight Theme Toggle */}
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setProgress((prev) => ({
                ...prev,
                theme: prev.theme === 'daylight' ? 'twilight' : 'daylight',
              }));
            }}
            aria-label={
              isTwilight ? 'Switch to Daylight theme' : 'Switch to Twilight theme'
            }
            title={isTwilight ? 'Twilight Mode' : 'Daylight Mode'}
            style={glassTextShadow}
            className={`inline-flex items-center justify-center gap-1 min-h-[32px] min-w-[32px] px-1.5 sm:px-2 py-1 rounded-xl border text-[10px] sm:text-xs font-extrabold whitespace-nowrap transition-all active:scale-95 ${
              isTwilight
                ? 'bg-[#242321]/85 border-[#474542] text-[#D8AD60] hover:bg-[#2c2b28]'
                : 'bg-[#f0ede5]/85 border-[#1c1917]/15 text-[#92400e] hover:bg-[#ece8de]'
            }`}>
            {isTwilight ? (
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            )}
            <span className="max-[560px]:hidden">
              {isTwilight ? 'Twilight' : 'Daylight'}
            </span>
          </button>

          {/* Icon-Only Retractable Sidebar Toggle (No visible label; active glass glow when open) */}
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setIsSidebarOpen((prev) => !prev);
            }}
            aria-label="Toggle customization panel"
            aria-expanded={isSidebarOpen}
            title={isSidebarOpen ? 'Hide sanctuary panel' : 'Show sanctuary panel'}
            className={`inline-flex items-center justify-center min-h-[32px] min-w-[34px] px-2 py-1 rounded-xl border transition-all active:scale-95 ${
              isSidebarOpen
                ? isTwilight
                  ? 'bg-[#55B99B]/20 border-[#55B99B]/55 text-[#55B99B]'
                  : 'bg-[#2d6a4f]/15 border-[#2d6a4f]/45 text-[#2d6a4f]'
                : isTwilight
                  ? 'bg-[#242321]/85 border-[#353432] text-[#F1F0ED] hover:bg-[#2c2b28]'
                  : 'bg-[#fdfcf9]/80 border-[#1c1917]/15 text-[#1c1917] hover:bg-[#f0ede5]'
            }`}>
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true">
              <line x1="4" y1="6" x2="20" y2="6" />
              <circle cx="9" cy="6" r="2" fill="currentColor" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <circle cx="15" cy="12" r="2" fill="currentColor" />
              <line x1="4" y1="18" x2="20" y2="18" />
              <circle cx="10" cy="18" r="2" fill="currentColor" />
            </svg>
          </button>

          {/* PERSISTENT TOP-RIGHT MENU BUTTON */}
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setIsGameMenuOpen(true);
            }}
            aria-label="Open Game Menu"
            style={glassTextShadow}
            className={`shrink-0 inline-flex items-center gap-1 min-h-[32px] px-2 sm:px-2.5 py-1 rounded-xl border text-[11px] sm:text-xs font-semibold transition-all active:scale-95 ${
              isTwilight
                ? 'bg-[#242321]/85 border-[#353432] text-[#F1F0ED] hover:bg-[#2c2b28]'
                : 'bg-[#fdfcf9]/80 border-[#1c1917]/15 text-[#1c1917] hover:bg-[#f0ede5]'
            }`}>
            <Menu size={14} />
            <span>Menu</span>
          </button>
        </div>
      </header>

      {/* MAIN HUD WORKSPACE OVERLAY (Positioned strictly below Liquid-Glass Top Bar; clicks pass through to live canvas) */}
      <main className="relative z-10 flex-1 w-full min-h-0 overflow-hidden pointer-events-none">
        <div className="w-full h-full relative">
          {/* Soft Transient Grace / Shop Toast Banner (top-center, pointer-events-none) */}
          {(graceBanner || shopNotice) && (
            <div className="absolute top-2.5 inset-x-0 flex justify-center px-3 pointer-events-none z-10">
              <div
                className={`px-3 py-1.5 rounded-full border text-xs font-bold shadow-lg flex items-center gap-1.5 ${
                  graceBanner
                    ? 'bg-amber-100 border-amber-400 text-amber-950'
                    : 'bg-emerald-900/95 border-emerald-400 text-emerald-50'
                }`}>
                <Sparkles size={13} />
                <span>{graceBanner ?? shopNotice}</span>
              </div>
            </div>
          )}

          {/* MAIN SANCTUARY SCREEN PRIMARY ACTION BAR (Centered below central ring & timer, safe bottom >= 28px) */}
          {gameState.status === 'PLAYING' && (
            <div
              className="absolute inset-x-0 flex justify-center px-3 pointer-events-none z-10"
              style={{
                bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
              }}>
              {/* IDLE: Primary Plant & Start Focus CTA */}
              {sanctuaryPhase === 'idle' && (
                <button
                  type="button"
                  onClick={startFocusSession}
                  className="pointer-events-auto relative overflow-hidden min-h-[48px] px-7 py-2.5 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 active:scale-[0.98] text-white font-extrabold text-sm sm:text-base shadow-[0_12px_28px_-6px_rgba(16,185,129,0.55)] border border-emerald-200/45 transition-all flex items-center justify-center gap-2.5">
                  <Play size={18} className="shrink-0 fill-current" />
                  <span>Plant &amp; Start Focus</span>
                </button>
              )}

              {/* FOCUS (EXACT 2-SECOND INITIATION WINDOW): Elastic Bounce + Flowing Water Drops Inside Button */}
              {sanctuaryPhase === 'focus' && isInitiatingFocus && (
                <div
                  key={initiationRunId}
                  role="status"
                  aria-live="polite"
                  className="pointer-events-auto relative overflow-hidden min-h-[48px] min-w-[218px] px-7 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-500 to-sky-500 text-white font-extrabold text-sm sm:text-base shadow-[0_14px_32px_-6px_rgba(14,165,233,0.62)] border border-sky-200/70 flex items-center justify-center gap-2.5 select-none forest-plant-bounce-active">
                  {/* Soft rising translucent liquid tide sheen inside the button */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none forest-water-tide-active"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(186, 230, 253, 0.14) 0%, rgba(56, 189, 248, 0.44) 65%, rgba(16, 185, 129, 0.28) 100%)',
                    }}
                  />

                  {/* Flowing aqua specular wave gliding across button interior */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-2/3 pointer-events-none forest-water-wave-active"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(186,230,253,0.48) 45%, rgba(255,255,255,0.62) 55%, rgba(125,211,252,0.34) 75%, rgba(255,255,255,0) 100%)',
                    }}
                  />

                  {/* Concentric water ripple rings around icon */}
                  <span
                    aria-hidden="true"
                    className="absolute left-[34%] top-1/2 w-10 h-10 rounded-full border-2 border-sky-100/75 pointer-events-none forest-water-ripple-active"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute left-[34%] top-1/2 w-10 h-10 rounded-full border border-white/60 pointer-events-none forest-water-ripple-active"
                    style={{animationDelay: '220ms'}}
                  />

                  {/* Multiple luminous translucent water droplets gliding & arcing inside the button */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none overflow-hidden">
                    {BUTTON_WATER_DROPS.map((drop) => (
                      <span
                        key={drop.id}
                        className="absolute rounded-full"
                        style={{
                          left: `${drop.leftPct}%`,
                          top: `${drop.topPct}%`,
                          width: `${drop.size}px`,
                          height: `${Math.round(drop.size * 1.12)}px`,
                          borderRadius: '52% 48% 58% 42% / 60% 60% 40% 40%',
                          background:
                            'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.96) 0%, rgba(186,230,253,0.86) 42%, rgba(56,189,248,0.52) 100%)',
                          boxShadow:
                            '0 0 8px rgba(186, 230, 253, 0.72), inset -1px -1px 2px rgba(14, 116, 144, 0.35)',
                          opacity: 0,
                          animation: `${drop.animName} ${drop.durationMs}ms cubic-bezier(0.25, 0.46, 0.45, 0.94) ${drop.delayMs}ms 1 forwards`,
                        }}
                      />
                    ))}
                  </span>

                  {/* Foreground Water-Droplet & Sprout Icon + Label */}
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="relative z-10 shrink-0 drop-shadow">
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                  </svg>
                  <span className="relative z-10 drop-shadow-sm tracking-wide">
                    Planting...
                  </span>
                </div>
              )}

              {/* FOCUS (AFTER 2-SECOND INITIATION): Calm Focus Status + Give Up Pill */}
              {sanctuaryPhase === 'focus' && !isInitiatingFocus && (
                <div
                  className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-xl border shadow-xl backdrop-blur-md transition-all ${
                    isTwilight
                      ? 'bg-[#242321]/92 border-[#353432] text-[#F1F0ED]'
                      : 'bg-[#fdfcf9]/92 border-[#1c1917]/14 text-[#1c1917]'
                  }`}>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                      isTwilight
                        ? 'bg-[#55B99B]/15 text-[#55B99B]'
                        : 'bg-[#2d6a4f]/10 text-[#2d6a4f]'
                    }`}>
                    {progress.selectedSubject}
                  </span>
                  {progress.strictMode && (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                        isTwilight
                          ? 'bg-[#D8AD60]/18 text-[#D8AD60]'
                          : 'bg-[#92400e]/12 text-[#92400e]'
                      }`}>
                      <Shield size={11} />
                      Strict +20%
                    </span>
                  )}
                  <span
                    className={`text-[11px] hidden sm:inline ${mutedText}`}>
                    {getStageLabel(displayStage)} ·{' '}
                    {isMobile ? 'Tap' : 'Click'} drifting motes
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setShowGiveUpConfirm(true);
                    }}
                    className={`min-h-[40px] px-3.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      isTwilight
                        ? 'border-[#D97962]/50 bg-[#D97962]/15 hover:bg-[#D97962] hover:text-[#171717] text-[#D97962]'
                        : 'border-[#9a3412]/40 bg-[#9a3412]/10 hover:bg-[#9a3412] hover:text-[#f7f5f0] text-[#9a3412]'
                    }`}>
                    Give Up
                  </button>
                </div>
              )}

              {/* COMPLETE: Reward Summary + Start 5m Break / Plant Another / My Forest */}
              {sanctuaryPhase === 'complete' && lastReward && (
                <div
                  className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-xl border shadow-2xl backdrop-blur-md ${
                    isTwilight
                      ? 'bg-[#242321]/95 border-[#55B99B]/60 text-[#F1F0ED]'
                      : 'bg-[#fdfcf9]/95 border-[#2d6a4f] text-[#1c1917]'
                  }`}>
                  <div className="flex items-center gap-2 text-xs font-semibold" style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>
                    <span className={`inline-flex items-center gap-1 ${isTwilight ? 'text-[#D8AD60]' : 'text-[#92400e]'}`}>
                      <img
                        src={ASSETS_MANIFEST.icon_focus_coin}
                        alt=""
                        className="w-4 h-4 object-contain"
                      />
                      +{lastReward.coins}
                    </span>
                    <span className={isTwilight ? 'text-[#55B99B]' : 'text-[#2d6a4f]'}>
                      +{lastReward.xp} XP
                    </span>
                    {lastReward.leveledUp && (
                      <span className="px-2 py-0.5 rounded-md bg-[#D8AD60] text-[#171717] text-[10px]">
                        Level {lastReward.newLevel}!
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={startRechargeBreak}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                      isTwilight
                        ? 'bg-[#20201F] hover:bg-[#2c2b28] border border-[#353432] text-[#F1F0ED]'
                        : 'bg-[#f0ede5] hover:bg-[#ece8de] border border-[#1c1917]/15 text-[#1c1917]'
                    }`}>
                    <Clock size={14} />
                    Start 5m Break
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      resetSanctuaryToIdle();
                    }}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      isTwilight
                        ? 'bg-[#FFFFFF] hover:bg-[#E6E4DF] text-[#171717]'
                        : 'bg-[#1c1917] hover:bg-[#2e2926] text-[#f7f5f0]'
                    }`}>
                    Plant Another
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setForestModalTab('plot');
                    }}
                    className={`min-h-[44px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${pillSurface}`}>
                    My Forest
                  </button>
                </div>
              )}

              {/* BREAK: Skip Break Pill */}
              {sanctuaryPhase === 'break' && (
                <div
                  className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl border shadow-xl backdrop-blur-md ${
                    isTwilight
                      ? 'bg-[#242321]/95 border-[#55B99B]/45 text-[#F1F0ED]'
                      : 'bg-[#fdfcf9]/95 border-[#2d6a4f]/35 text-[#1c1917]'
                  }`}>
                  <span className="text-xs font-semibold" style={{fontFamily: THEME.monoFont, fontVariantNumeric: 'tabular-nums'}}>
                    Stretch &amp; sip! {formatTime(displaySecondsLeft)} left
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      resetSanctuaryToIdle();
                    }}
                    className={`min-h-[40px] px-3.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      isTwilight
                        ? 'bg-[#FFFFFF] hover:bg-[#E6E4DF] text-[#171717]'
                        : 'bg-[#1c1917] hover:bg-[#2e2926] text-[#f7f5f0]'
                    }`}>
                    Skip Break
                  </button>
                </div>
              )}

              {/* WITHERED: Try Again Pill */}
              {sanctuaryPhase === 'withered' && (
                <div
                  className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 px-3.5 py-2 rounded-xl border shadow-xl backdrop-blur-md ${
                    isTwilight
                      ? 'bg-[#242321]/95 border-[#353432] text-[#F1F0ED]'
                      : 'bg-[#fdfcf9]/95 border-[#1c1917]/20 text-[#1c1917]'
                  }`}>
                  <span className="text-xs font-semibold">
                    {witherReason || 'Session ended early — sapling withered.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playConfirmSelect();
                      resetSanctuaryToIdle();
                    }}
                    className={`min-h-[44px] px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      isTwilight
                        ? 'bg-[#FFFFFF] hover:bg-[#E6E4DF] text-[#171717]'
                        : 'bg-[#1c1917] hover:bg-[#2e2926] text-[#f7f5f0]'
                    }`}>
                    <RotateCw size={14} />
                    Try Again
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RETRACTABLE FLOATING LIQUID-GLASS SIDEBAR OVERLAY (Toggled from Top Bar; never squishes or shifts canvas) */}
        {gameState.status === 'PLAYING' && (
          <aside
            aria-label="Sanctuary Customization Sidebar"
            aria-hidden={!isSidebarOpen}
            style={liquidGlassDrawerStyle}
            className={`absolute top-2.5 right-2.5 sm:bottom-3 max-sm:bottom-[88px] w-[min(300px,calc(100vw-20px))] sm:w-[276px] md:w-[306px] rounded-2xl flex flex-col min-h-0 z-20 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isSidebarOpen
                ? 'translate-x-0 pointer-events-auto'
                : 'translate-x-[calc(100%+24px)] pointer-events-none'
            } ${glassLabelText}`}>
            {/* Liquid-Glass Drawer Header with Crisp Collapse Chevron */}
            <div
              className={`px-3.5 py-2.5 [@media(max-height:450px)]:py-1.5 flex items-center justify-between gap-2 shrink-0 border-b ${
                isTwilight ? 'border-white/15' : 'border-white/45'
              }`}>
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="text-sm font-extrabold tracking-tight truncate"
                  style={{fontFamily: THEME.displayFont, ...glassTextShadow}}>
                  Sanctuary Setup
                </span>
                {isSetupLocked && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      isTwilight
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/35'
                        : 'bg-emerald-700/15 text-emerald-950 border border-emerald-700/25'
                    }`}>
                    In Session
                  </span>
                )}
              </div>

              <button
                type="button"
                aria-label="Retract sidebar"
                title="Hide Sidebar"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsSidebarOpen(false);
                }}
                className={`shrink-0 w-9 h-9 rounded-xl border flex items-center justify-center transition-all active:scale-95 ${glassControlSurface}`}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto forest-no-scrollbar touch-auto px-3.5 py-3 flex flex-col gap-3.5 [@media(max-height:450px)]:gap-2 [@media(max-height:450px)]:py-2">
              {/* 1. Species Selector (12 Species, Scrollbar-Free Strip) */}
              <section
                className={`flex flex-col gap-1.5 ${
                  isSetupLocked ? 'opacity-65' : ''
                }`}>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex items-baseline gap-1.5 min-w-0"
                    style={glassTextShadow}>
                    <span
                      className={`text-xs font-bold shrink-0 ${glassMutedText}`}>
                      Species
                    </span>
                    <span className="text-xs font-extrabold truncate">
                      {previewSpeciesSpec.name}
                      {!isPreviewSpeciesUnlocked
                        ? ` · ${previewSpeciesSpec.cost}c`
                        : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setForestModalTab('shop');
                    }}
                    style={glassTextShadow}
                    className={`shrink-0 text-xs font-extrabold hover:underline flex items-center gap-1 transition-colors ${
                      isTwilight
                        ? 'text-amber-300 hover:text-amber-200'
                        : 'text-amber-900 hover:text-amber-950'
                    }`}>
                    <Package size={12} />
                    <span>
                      Shop ({progress.unlockedSpecies.length}/
                      {TREE_SPECIES.length})
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Scroll species left"
                    disabled={!speciesScrollEdges.canLeft}
                    onClick={() => scrollSpeciesStrip(-1)}
                    className={`shrink-0 w-6 h-11 rounded-lg flex items-center justify-center transition-all ${
                      speciesScrollEdges.canLeft
                        ? isTwilight
                          ? 'text-[#F1F0ED] hover:bg-white/15 active:scale-95'
                          : 'text-[#1c1917] hover:bg-[#1c1917]/8 active:scale-95'
                        : 'opacity-25 cursor-default'
                    }`}>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </button>

                  <div
                    ref={speciesStripRef}
                    onScroll={syncSpeciesScrollEdges}
                    className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto forest-no-scrollbar touch-auto scroll-smooth py-1 px-0.5">
                    {TREE_SPECIES.map((sp) => {
                      const unlocked = progress.unlockedSpecies.includes(sp.id);
                      const selected = progress.selectedSpecies === sp.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          disabled={isSetupLocked && unlocked}
                          aria-label={
                            unlocked
                              ? `Select ${sp.name}`
                              : `${sp.name}, unlock for ${sp.cost} coins in shop`
                          }
                          aria-pressed={selected}
                          onMouseEnter={() => setHoveredSpeciesId(sp.id)}
                          onMouseLeave={() =>
                            setHoveredSpeciesId((cur) =>
                              cur === sp.id ? null : cur,
                            )
                          }
                          onFocus={() => setHoveredSpeciesId(sp.id)}
                          onBlur={() =>
                            setHoveredSpeciesId((cur) =>
                              cur === sp.id ? null : cur,
                            )
                          }
                          onClick={() => {
                            if (unlocked) {
                              if (!isSetupLocked) handleSelectSpecies(sp.id);
                            } else {
                              gameAudio.playCrispClick();
                              setForestModalTab('shop');
                            }
                          }}
                          className={`shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-xl border p-1.5 relative flex items-center justify-center transition-all ${
                            selected
                              ? isTwilight
                                ? 'border-[#55B99B] bg-[#55B99B]/20 ring-2 ring-[#55B99B]/35 shadow-sm'
                                : 'border-[#2d6a4f] bg-[#fdfcf9] ring-2 ring-[#2d6a4f]/30 shadow-sm'
                              : unlocked
                                ? isTwilight
                                  ? 'border-[#353432] bg-[#20201F]/80 hover:border-[#55B99B]/70 hover:bg-[#2c2b28]'
                                  : 'border-[#1c1917]/15 bg-[#fdfcf9]/75 hover:border-[#2d6a4f]/70 hover:bg-[#fdfcf9]'
                                : isTwilight
                                  ? 'border-[#353432]/70 bg-[#171717]/65 opacity-60 hover:opacity-85'
                                  : 'border-[#1c1917]/10 bg-[#f0ede5]/65 opacity-65 hover:opacity-90'
                          }`}>
                          <img
                            src={ASSETS_MANIFEST[sp.assetKey]}
                            alt={sp.name}
                            className="w-full h-full object-contain pointer-events-none drop-shadow-sm"
                          />
                          {!unlocked && (
                            <span className="absolute -bottom-1 -right-0.5 px-1 rounded-md bg-[#D8AD60] text-[#171717] text-[9px] font-bold leading-tight shadow-sm">
                              {sp.cost}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    aria-label="Scroll species right"
                    disabled={!speciesScrollEdges.canRight}
                    onClick={() => scrollSpeciesStrip(1)}
                    className={`shrink-0 w-6 h-11 rounded-lg flex items-center justify-center transition-all ${
                      speciesScrollEdges.canRight
                        ? isTwilight
                          ? 'text-[#F1F0ED] hover:bg-white/15 active:scale-95'
                          : 'text-[#1c1917] hover:bg-[#1c1917]/8 active:scale-95'
                        : 'opacity-25 cursor-default'
                    }`}>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                </div>
              </section>

              {/* 2. Sanctuary Landscape Selector (Always Live — Compact 2x2 Thumbnail Grid) */}
              <section className="flex flex-col gap-1.5">
                <div
                  className="flex items-center justify-between gap-2"
                  style={glassTextShadow}>
                  <span className={`text-xs font-bold ${glassMutedText}`}>
                    Landscape
                  </span>
                  <span className="text-[11px] font-extrabold truncate">
                    {activeLandscapeSpec.name}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {LANDSCAPES.map((land) => {
                    const isSelected = progress.selectedLandscape === land.id;
                    const thumbKey = isTwilight
                      ? land.twilightAssetKey
                      : land.daylightAssetKey;
                    return (
                      <button
                        key={land.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setProgress((prev) => ({
                            ...prev,
                            selectedLandscape: land.id,
                          }));
                        }}
                        className={`group rounded-xl border overflow-hidden text-left transition-all flex flex-col ${
                          isSelected
                            ? isTwilight
                              ? 'border-[#55B99B] ring-2 ring-[#55B99B]/35 bg-[#55B99B]/15 shadow-md'
                              : 'border-[#2d6a4f] ring-2 ring-[#2d6a4f]/30 bg-[#fdfcf9] shadow-md'
                            : isTwilight
                              ? 'border-[#353432] bg-[#20201F]/70 hover:border-[#474542]'
                              : 'border-[#1c1917]/15 bg-[#fdfcf9]/70 hover:border-[#2d6a4f]/60 hover:bg-[#fdfcf9]'
                        }`}>
                        <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#20201F]">
                          <img
                            src={ASSETS_MANIFEST[thumbKey]}
                            alt={land.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {isTwilight && land.usesSyntheticTwilightGrade && (
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{
                                background:
                                  land.id === 'autumn'
                                    ? 'linear-gradient(180deg, rgba(23,21,19,0.54) 0%, rgba(32,26,23,0.40) 100%)'
                                    : land.id === 'alpine'
                                      ? 'linear-gradient(180deg, rgba(20,22,22,0.52) 0%, rgba(26,28,28,0.38) 100%)'
                                      : 'linear-gradient(180deg, rgba(18,23,21,0.50) 0%, rgba(22,28,25,0.38) 100%)',
                              }}
                            />
                          )}
                          {isSelected && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">
                              <svg
                                width="10"
                                height="10"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            </span>
                          )}
                        </div>
                        <div className="px-2 py-1 flex items-center justify-between gap-1">
                          <span
                            className="text-[11px] font-extrabold leading-tight truncate"
                            style={glassTextShadow}>
                            {land.shortName}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 3. Session Duration Slider */}
              <section
                className={`flex flex-col gap-1.5 ${
                  isSetupLocked ? 'opacity-65' : ''
                }`}>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="forest-duration-slider"
                    style={glassTextShadow}
                    className={`text-xs font-bold ${glassMutedText}`}>
                    Duration
                  </label>
                  <span
                    className={`text-xs font-extrabold px-2 py-0.5 rounded-full border ${
                      isTwilight
                        ? 'bg-emerald-500/20 border-emerald-400/35 text-emerald-200'
                        : 'bg-white/55 border-white/65 text-emerald-950'
                    }`}
                    style={{fontFamily: THEME.monoFont}}>
                    {progress.durationMinutes} min · +{projectedCoins}c
                  </span>
                </div>
                <input
                  id="forest-duration-slider"
                  type="range"
                  disabled={isSetupLocked}
                  aria-label="Focus session duration in minutes"
                  min={getConfig('minDurationMinutes')}
                  max={getConfig('maxDurationMinutes')}
                  step={5}
                  value={progress.durationMinutes}
                  onChange={(e) => {
                    if (isSetupLocked) return;
                    const mins = Number(e.target.value);
                    setProgress((prev) => ({...prev, durationMinutes: mins}));
                    sessionRef.current.totalSimSeconds = mins * 60;
                    setDisplaySecondsLeft(mins * 60);
                  }}
                  className="w-full h-6 accent-emerald-600 cursor-pointer touch-auto disabled:cursor-not-allowed"
                />
                <div
                  style={glassTextShadow}
                  className={`flex items-center justify-between text-[10px] font-bold -mt-1 ${glassMutedText}`}>
                  <span>{getConfig('minDurationMinutes')}m</span>
                  <span>+{projectedXp} XP</span>
                  <span>{getConfig('maxDurationMinutes')}m</span>
                </div>
              </section>

              {/* 4. Session Row: Compact Subject Dropdown + Inline Strict Mode Pill */}
              <section
                className={`flex flex-col gap-1.5 ${
                  isSetupLocked ? 'opacity-65' : ''
                }`}>
                <div
                  className="flex items-center justify-between"
                  style={glassTextShadow}>
                  <label
                    htmlFor="forest-subject-select"
                    className={`text-xs font-bold ${glassMutedText}`}>
                    Session
                  </label>
                  {progress.strictMode && (
                    <span
                      className={`text-[10px] font-extrabold ${
                        isTwilight ? 'text-amber-300' : 'text-amber-900'
                      }`}>
                      10s tab grace · +20% coins
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <select
                      id="forest-subject-select"
                      disabled={isSetupLocked}
                      aria-label="Study Subject"
                      value={progress.selectedSubject}
                      onChange={(e) => {
                        if (isSetupLocked) return;
                        gameAudio.playCrispClick();
                        setProgress((prev) => ({
                          ...prev,
                          selectedSubject: e.target.value as StudySubject,
                        }));
                      }}
                      className={`w-full min-h-[42px] appearance-none rounded-xl border pl-3 pr-8 text-xs font-extrabold cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:cursor-not-allowed ${glassControlSurface}`}>
                      {STUDY_SUBJECTS.map((subj) => (
                        <option
                          key={subj}
                          value={subj}
                          className={
                            isTwilight
                              ? 'bg-[#242321] text-[#F1F0ED]'
                              : 'bg-[#fdfcf9] text-[#1c1917]'
                          }>
                          {subj}
                        </option>
                      ))}
                    </select>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 ${glassMutedText}`}>
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </div>

                  <button
                    type="button"
                    disabled={isSetupLocked}
                    role="switch"
                    aria-checked={progress.strictMode}
                    aria-label="Strict Mode: +20% Coins with 10-second tab-return grace window"
                    onClick={() => {
                      if (isSetupLocked) return;
                      gameAudio.playCrispClick();
                      setProgress((prev) => ({
                        ...prev,
                        strictMode: !prev.strictMode,
                      }));
                    }}
                    className={`shrink-0 min-h-[42px] px-2.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition-all disabled:cursor-not-allowed ${
                      progress.strictMode
                        ? isTwilight
                          ? 'bg-amber-500/25 border-amber-300/75 text-amber-100 shadow-sm'
                          : 'bg-amber-200/75 border-amber-600/70 text-amber-950 shadow-sm'
                        : glassControlSurface
                    }`}>
                    <Shield
                      size={14}
                      className={
                        progress.strictMode
                          ? isTwilight
                            ? 'text-amber-300'
                            : 'text-amber-700'
                          : glassMutedText
                      }
                    />
                    <span>Strict</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                        progress.strictMode
                          ? 'bg-[#D8AD60] text-[#171717]'
                          : isTwilight
                            ? 'bg-[#2c2b28] text-[#F1F0ED]'
                            : 'bg-[#1c1917]/10 text-[#1c1917]'
                      }`}>
                      +20%
                    </span>
                  </button>
                </div>
              </section>

              {/* 5. Collapsible Sound & Pace Accordion (Always Live for Soundscape!) */}
              <section
                className={`rounded-xl border transition-colors ${
                  isTwilight
                    ? 'bg-[#20201F]/75 border-[#353432]'
                    : 'bg-[#fdfcf9]/70 border-[#1c1917]/12'
                }`}>
                <button
                  type="button"
                  aria-expanded={isOptionsOpen}
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsOptionsOpen((prev) => !prev);
                  }}
                  style={glassTextShadow}
                  className="w-full min-h-[42px] px-3 flex items-center justify-between gap-2 text-xs font-extrabold">
                  <span className="flex items-center gap-2 min-w-0">
                    {progress.soundscape === 'off' ? (
                      <VolumeX size={14} className={glassMutedText} />
                    ) : (
                      <Volume2
                        size={14}
                        className={
                          isTwilight ? 'text-[#55B99B]' : 'text-[#2d6a4f]'
                        }
                      />
                    )}
                    <span>Sound &amp; Pace</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isTwilight
                          ? 'bg-[#171717]/75 text-[#F1F0ED]'
                          : 'bg-[#f0ede5] text-[#1c1917]'
                      }`}>
                      {activeSoundscapeSpec.shortLabel} ·{' '}
                      {activePaceSpec.shortLabel.split(' ')[0]}
                    </span>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className={`transition-transform duration-200 ${glassMutedText} ${
                        isOptionsOpen ? 'rotate-180' : ''
                      }`}>
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </span>
                </button>

                {isOptionsOpen && (
                  <div
                    className={`px-3 pb-3 pt-2 border-t flex flex-col gap-3 ${
                      isTwilight ? 'border-white/15' : 'border-white/45'
                    }`}>
                    {/* Ambient Soundscape Dropdown + Volume */}
                    <div className="flex flex-col gap-1.5">
                      <div
                        className="flex items-center justify-between"
                        style={glassTextShadow}>
                        <label
                          htmlFor="forest-soundscape-select"
                          className={`text-[11px] font-bold ${glassMutedText}`}>
                          Soundscape
                        </label>
                        {progress.soundscape !== 'off' && (
                          <span
                            className={`text-[10px] font-bold ${glassMutedText}`}
                            style={{fontFamily: THEME.monoFont}}>
                            {Math.round(progress.ambientVolume * 100)}%
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <select
                          id="forest-soundscape-select"
                          aria-label="Ambient Soundscape"
                          value={progress.soundscape}
                          onChange={(e) => {
                            gameAudio.playCrispClick();
                            setProgress((prev) => ({
                              ...prev,
                              soundscape: e.target.value as SoundscapeId,
                            }));
                          }}
                          className={`w-full min-h-[38px] appearance-none rounded-lg border pl-3 pr-8 text-xs font-extrabold cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${glassControlSurface}`}>
                          {SOUNDSCAPES.map((sc) => (
                            <option
                              key={sc.id}
                              value={sc.id}
                              className={
                                isTwilight
                                  ? 'bg-[#242321] text-[#F1F0ED]'
                                  : 'bg-[#fdfcf9] text-[#1c1917]'
                              }>
                              {sc.label}
                            </option>
                          ))}
                        </select>
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 ${glassMutedText}`}>
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </div>

                      {progress.soundscape !== 'off' && (
                        <input
                          type="range"
                          aria-label="Ambient soundscape volume"
                          min={0}
                          max={1}
                          step={0.05}
                          value={progress.ambientVolume}
                          onChange={(e) => {
                            const vol = Number(e.target.value);
                            setProgress((prev) => ({
                              ...prev,
                              ambientVolume: vol,
                            }));
                          }}
                          className="w-full h-5 accent-emerald-600 cursor-pointer touch-auto"
                        />
                      )}
                    </div>

                    {/* Demo Pace Segmented Control */}
                    <div className="flex flex-col gap-1.5">
                      <span
                        style={glassTextShadow}
                        className={`text-[11px] font-bold ${glassMutedText}`}>
                        Timer Pace
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {PACE_MODES.map((mode) => {
                          const active = progress.paceMode === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                gameAudio.playCrispClick();
                                setProgress((prev) => ({
                                  ...prev,
                                  paceMode: mode.id,
                                }));
                              }}
                              className={`min-h-[36px] px-1.5 rounded-lg text-[11px] font-extrabold border transition-colors ${
                                active
                                  ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                                  : glassControlSurface
                              }`}>
                              {mode.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </aside>
        )}
      </main>

      {/* GIVE UP CONFIRMATION MODAL (Fairness Tool) */}
      {showGiveUpConfirm && (
        <MenuOverlay tone="neutral" zIndex={45}>
          <div
            className={`w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto rounded-2xl border-2 p-5 [@media(max-height:450px)]:p-3 flex flex-col items-center gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl ${panelSurface}`}>
            <h2
              className="text-xl sm:text-2xl font-bold text-center"
              style={{fontFamily: THEME.displayFont}}>
              Leave Your Sapling?
            </h2>
            <p className={`text-sm text-center ${mutedText}`}>
              Giving up now will wither your growing {activeSpeciesSpec.name}{' '}
              and record a withered tree in your Campus Forest.
            </p>
            <div className="w-full grid grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playCrispClick();
                  setShowGiveUpConfirm(false);
                }}
                className="min-h-[48px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors">
                Keep Focusing
              </button>
              <button
                type="button"
                onClick={() =>
                  witherActiveSession('Forfeited session via Give Up.')
                }
                className="min-h-[48px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition-colors">
                Yes, Give Up
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* MY CAMPUS FOREST MODAL (Dynamic Forest Plot & 12-Species Shop) */}
      {forestModalTab !== null && gameState.status === 'PLAYING' && (
        <ForestModal
          initialTab={forestModalTab}
          theme={progress.theme}
          selectedLandscape={progress.selectedLandscape}
          coins={progress.coins}
          xp={progress.xp}
          streak={progress.streak}
          unlockedSpecies={progress.unlockedSpecies}
          selectedSpecies={progress.selectedSpecies}
          forestEntries={progress.forestEntries}
          onClose={() => {
            gameAudio.playCrispClick();
            setForestModalTab(null);
          }}
          onSelectSpecies={handleSelectSpecies}
          onUnlockSpecies={handleUnlockSpecies}
        />
      )}

      {/* GAME MENU OVERLAY (Pauses countdown without changing gameState.status) */}
      {isGameMenuOpen && gameState.status === 'PLAYING' && (
        <MenuOverlay
          tone="neutral"
          zIndex={40}
          backdropClassName="bg-black/80">
          <div
            className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center border-2 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl ${panelSurface}`}>
            <h2
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-extrabold leading-tight text-center"
              style={{fontFamily: THEME.displayFont}}>
              Game Menu
            </h2>

            {/* ONLY Resume is full-width */}
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsGameMenuOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-base sm:text-lg [@media(max-height:450px)]:text-sm transition-colors flex items-center justify-center gap-2 shadow-md">
              <Play size={18} />
              Resume
            </button>

            {/* ALL secondary buttons in 2-column grid (<= 4 button rows total) */}
            <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const newMuted = gameAudio.toggleMute();
                  setSfxMuted(newMuted);
                  if (!newMuted) gameAudio.playCrispClick();
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border font-bold text-sm transition-colors flex items-center justify-center gap-1.5 ${
                  sfxMuted
                    ? isTwilight
                      ? 'bg-[#2c2b28] border-[#353432] text-[#96938D]'
                      : 'bg-[#e8e4da] border-[#1c1917]/15 text-[#57534e]'
                    : isTwilight
                      ? 'bg-[#20201F] border-[#55B99B]/55 text-[#55B99B] hover:bg-[#2c2b28]'
                      : 'bg-[#2d6a4f]/10 border-[#2d6a4f]/35 text-[#2d6a4f] hover:bg-[#2d6a4f]/15'
                }`}>
                {sfxMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                SFX: {sfxMuted ? 'Off' : 'On'}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setMusicMuted((prev) => !prev);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border font-bold text-sm transition-colors flex items-center justify-center gap-1.5 ${
                  musicMuted
                    ? isTwilight
                      ? 'bg-[#2c2b28] border-[#353432] text-[#96938D]'
                      : 'bg-[#e8e4da] border-[#1c1917]/15 text-[#57534e]'
                    : isTwilight
                      ? 'bg-[#20201F] border-[#55B99B]/55 text-[#55B99B] hover:bg-[#2c2b28]'
                      : 'bg-[#2d6a4f]/10 border-[#2d6a4f]/35 text-[#2d6a4f] hover:bg-[#2d6a4f]/15'
                }`}>
                {musicMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                Music: {musicMuted ? 'Off' : 'On'}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setAssistOn((prev) => !prev);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border font-bold text-sm transition-colors flex items-center justify-center gap-1.5 ${
                  assistOn
                    ? 'bg-[#D8AD60] border-[#D8AD60] text-[#171717]'
                    : isTwilight
                      ? 'bg-[#20201F] border-[#353432] text-[#F1F0ED] hover:bg-[#2c2b28]'
                      : 'bg-[#f0ede5] border-[#1c1917]/15 text-[#1c1917] hover:bg-[#ece8de]'
                }`}>
                <Activity size={16} />
                Assist: {assistOn ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border font-bold text-sm transition-colors flex items-center justify-center gap-1.5 ${
                  isTwilight
                    ? 'bg-[#20201F] border-[#353432] text-[#F1F0ED] hover:bg-[#2c2b28]'
                    : 'bg-[#f0ede5] border-[#1c1917]/15 text-[#1c1917] hover:bg-[#ece8de]'
                }`}>
                <HelpCircle size={16} />
                How to Play
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  setIsGameMenuOpen(false);
                  startRun(gameStateRef.current.level, levelStartScoreRef.current);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border font-bold text-sm transition-colors flex items-center justify-center gap-1.5 ${
                  isTwilight
                    ? 'bg-[#20201F] border-[#353432] text-[#F1F0ED] hover:bg-[#2c2b28]'
                    : 'bg-[#f0ede5] border-[#1c1917]/15 text-[#1c1917] hover:bg-[#ece8de]'
                }`}>
                <RotateCw size={16} />
                Try Level Again
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                  setIsHowToPlayOpen(false);
                  setForestModalTab(null);
                  setShowGiveUpConfirm(false);
                  resetSanctuaryToIdle();
                  setGameState((prev) => ({...prev, status: 'START'}));
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl border border-rose-500/50 bg-rose-700/90 hover:bg-rose-600 text-white font-bold text-sm transition-colors flex items-center justify-center gap-1.5">
                <Home size={16} />
                Quit to Menu
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* HOW TO PLAY OVERLAY (Renders above Game Menu / Start with heavily dimmed backdrop) */}
      {isHowToPlayOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={50}
          backdropClassName="bg-black/85">
          <div
            className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center border-2 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl ${panelSurface}`}>
            <h2
              className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-extrabold leading-tight text-center"
              style={{fontFamily: THEME.displayFont}}>
              How to Play
            </h2>

            <div className="w-full flex flex-col gap-2 text-xs sm:text-sm leading-relaxed">
              <div
                className={`p-2.5 rounded-xl border ${
                  isTwilight
                    ? 'bg-[#20201F] border-[#353432]'
                    : 'bg-[#f0ede5] border-[#1c1917]/12'
                }`}>
                <strong>1. Configure &amp; Plant:</strong> Pick a study subject,
                duration (10–90m), pace (Real 1x, Fast 10x, or 60x Quick Demo),
                and tree species, then {isMobile ? 'tap' : 'press'}{' '}
                <strong>Plant</strong>
                {isMobile ? '.' : ' (or Space).'}
              </div>
              <div
                className={`p-2.5 rounded-xl border ${
                  isTwilight
                    ? 'bg-[#20201F] border-[#353432]'
                    : 'bg-[#f0ede5] border-[#1c1917]/12'
                }`}>
                <strong>2. Grow &amp; Collect:</strong> Watch your seed evolve
                through Sprout (15%), Sapling (45%), and Mature Tree (85%). Tap
                drifting golden sunbeam motes on the clearing for bonus Coins
                and XP!
              </div>
              <div
                className={`p-2.5 rounded-xl border ${
                  isTwilight
                    ? 'bg-[#20201F] border-[#353432]'
                    : 'bg-[#f0ede5] border-[#1c1917]/12'
                }`}>
                <strong>3. Strict Mode &amp; Campus Forest:</strong> Strict
                Mode grants +20% Coins with a 10-second tab-return grace window.
                Spend Coins in the Species Shop to unlock all 12 trees and grow
                your personal Campus Forest!
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-base transition-colors flex items-center justify-center gap-2">
              <ArrowLeft size={18} />
              Back
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* START SCREEN OVERLAY (Mounted at root; primary CTA above copy; fits 800x360 with 0px shift) */}
      {gameState.status === 'START' && !autoStartPending && assetsReady && (
        <MenuOverlay
          tone="neutral"
          zIndex={40}
          backdropClassName={
            isTwilight ? 'bg-[#171717]/80' : 'bg-[#1c1917]/55'
          }>
          <div
            className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center border-2 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl ${panelSurface}`}>
            <div className="[@media(max-height:450px)]:hidden flex items-center justify-center gap-3">
              <img
                src={ASSETS_MANIFEST.tree_cherry}
                alt="Cherry Blossom"
                className="w-12 h-12 object-contain drop-shadow"
              />
              <img
                src={ASSETS_MANIFEST.tree_oak}
                alt="Oak Tree"
                className="w-16 h-16 object-contain drop-shadow-md"
              />
              <img
                src={ASSETS_MANIFEST.tree_ginkgo}
                alt="Golden Ginkgo"
                className="w-12 h-12 object-contain drop-shadow"
              />
            </div>

            <h1
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-extrabold leading-tight text-center tracking-tight"
              style={{fontFamily: THEME.displayFont}}>
              Forest Focus
            </h1>

            <p className={`text-sm text-center line-clamp-2 ${mutedText}`}>
              Grow twelve botanical tree species through focused study sessions
              and cultivate your personal Campus Forest sanctuary.
            </p>

            {/* Primary CTA placed prominently ABOVE secondary controls */}
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={initGame}
                autoFocus
                data-testid="start-button"
                className="w-full min-h-[48px] px-5 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-base sm:text-lg [@media(max-height:450px)]:text-sm transition-colors flex items-center justify-center gap-2 shadow-lg">
                <Play size={20} />
                Enter Clearing
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className={`w-full min-h-[48px] px-4 py-2 rounded-xl border font-bold text-sm transition-colors flex items-center justify-center gap-1.5 ${
                  isTwilight
                    ? 'bg-[#20201F] border-[#353432] text-[#F1F0ED] hover:bg-[#2c2b28]'
                    : 'bg-[#f0ede5] border-[#1c1917]/15 text-[#1c1917] hover:bg-[#ece8de]'
                }`}>
                <HelpCircle size={16} />
                How to Play
              </button>
            </div>

            <div
              className={`[@media(max-height:450px)]:hidden w-full flex items-center justify-center gap-3 pt-1 text-xs font-bold ${mutedText}`}>
              <span>{progress.coins} Coins</span>
              <span>·</span>
              <span>
                {livingTreesCount}{' '}
                {livingTreesCount === 1 ? 'Tree' : 'Trees'} Planted
              </span>
              <span>·</span>
              <span>Planter Lv.{planterLevel}</span>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* TERMINAL OVERLAYS (Playground SDK Lifecycle Compatible) */}
      {gameState.status === 'GAME_OVER' && (
        <Overlay
          title="GROVE RESTING"
          description={`Focus Score: ${gameState.score} XP`}
          actionLabel="TRY AGAIN"
          onAction={initGame}
          icon={<RotateCw size={22} />}
          tone="danger"
        />
      )}

      {gameState.status === 'VICTORY' && (
        <Overlay
          title="SANCTUARY MASTERED!"
          description={`All 12 Species Unlocked & Grove Thriving · ${gameState.score} XP`}
          actionLabel="CONTINUE PLANTING"
          onAction={resetGame}
          icon={<Trophy size={22} />}
          tone="victory"
        />
      )}
    </div>
  );
}
