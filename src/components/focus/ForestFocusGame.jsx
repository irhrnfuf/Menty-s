'use client';

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flame, Play, Star, Trees } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.jsx';
import ForestLoadingCurtain from './ForestLoadingCurtain.jsx';
import { ASSETS_MANIFEST } from './playground/constants';
import {
  computePlanterLevel,
  getLandscapeSpec,
  getSpeciesSpec,
  loadSavedProgress
} from './playground/forestTypes';

const SanctuaryApp = lazy(() => import('./playground/App'));

export default function ForestFocusGame({ inline = false } = {}) {
  const { user } = useAuth();
  const studentId = user?.studentId || 'student-1';

  const [hostEl, setHostEl] = useState(null);
  const hostRef = useRef(null);

  const [sanctuaryOpen, setSanctuaryOpen] = useState(false);
  const [sanctuaryAssetsReady, setSanctuaryAssetsReady] = useState(false);
  const [showLoaderCurtain, setShowLoaderCurtain] = useState(false);
  const gameLayerRef = useRef(null);

  const openSanctuary = useCallback(() => {
    setSanctuaryAssetsReady(false);
    setShowLoaderCurtain(true);
    setSanctuaryOpen(true);
  }, []);

  const closeSanctuary = useCallback(() => {
    setProgress(loadSavedProgress());
    setSanctuaryOpen(false);
    setShowLoaderCurtain(false);
    setSanctuaryAssetsReady(false);
  }, []);
  const [progress, setProgress] = useState(() => loadSavedProgress());
  const [streak, setStreak] = useState({
    focusStreak: 0,
    focusSessions: 0,
    focusMinutes: 0
  });

  // Mount immediately into #forestFocusMount via MutationObserver (zero 350ms empty-box delay)
  useEffect(() => {
    if (inline) return undefined;
    const syncHost = () => {
      const el = document.getElementById('forestFocusMount');
      if (el && el !== hostRef.current) {
        hostRef.current = el;
        setHostEl(el);
      } else if (!el && hostRef.current) {
        hostRef.current = null;
        setHostEl(null);
      }
    };
    syncHost();
    let observer = null;
    if (typeof MutationObserver !== 'undefined' && document.body) {
      observer = new MutationObserver(syncHost);
      observer.observe(document.body, { childList: true, subtree: true });
    }
    const id = setInterval(syncHost, 1200);
    return () => {
      observer?.disconnect();
      clearInterval(id);
    };
  }, [inline]);

  // Load persisted focus streak & sync with backend
  useEffect(() => {
    setProgress(loadSavedProgress());

    try {
      const cached = localStorage.getItem(`menty_hub_focus_${studentId}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        setStreak({
          focusStreak: Number(parsed.focusStreak) || 0,
          focusSessions: Number(parsed.focusSessions) || 0,
          focusMinutes: Number(parsed.focusMinutes) || 0
        });
      }
    } catch {
      // ignore storage errors
    }

    fetch(`/api/student/productivity?studentId=${encodeURIComponent(studentId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && data.success) {
          setStreak({
            focusStreak: Number(data.focusStreak) || 0,
            focusSessions: Number(data.focusSessions) || 0,
            focusMinutes: Number(data.focusMinutes) || 0
          });
        }
      })
      .catch(() => {});
  }, [studentId]);

  const handleSessionComplete = useCallback(
    (minutes) => {
      fetch('/api/student/productivity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          action: 'complete_focus',
          minutes: Number(minutes) || 25
        })
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && data.success) {
            const nextStreak = {
              focusStreak: Number(data.focusStreak) || 0,
              focusSessions: Number(data.focusSessions) || 0,
              focusMinutes: Number(data.focusMinutes) || 0,
              lastFocusDate: data.lastFocusDate || null
            };
            setStreak(nextStreak);
            try {
              localStorage.setItem(
                `menty_hub_focus_${studentId}`,
                JSON.stringify(nextStreak)
              );
            } catch {
              // ignore storage errors
            }
            window.dispatchEvent(
              new CustomEvent('menty:focus-completed', { detail: data })
            );
          }
        })
        .catch(() => {});
    },
    [studentId]
  );

  const speciesSpec = getSpeciesSpec(progress.selectedSpecies);
  const landscapeSpec = getLandscapeSpec(progress.selectedLandscape);
  const backdropKey =
    progress.theme === 'twilight'
      ? landscapeSpec.twilightAssetKey
      : landscapeSpec.daylightAssetKey;
  const backdropSrc = ASSETS_MANIFEST[backdropKey] || ASSETS_MANIFEST.bg_campus_twilight;
  const treeSrc = ASSETS_MANIFEST[speciesSpec.assetKey] || ASSETS_MANIFEST.tree_oak;

  const livingTrees = progress.forestEntries.filter(
    (e) => e.status === 'alive'
  ).length;
  const planterLevel = computePlanterLevel(progress.xp);
  const displayStreak = Math.max(streak.focusStreak || 0, progress.streak || 0);

  const cardContent = (
    <div
      className="forest-card"
      onClick={openSanctuary}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openSanctuary();
        }
      }}
      aria-label="Open Forest Focus Sanctuary"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        flex: '1 1 auto',
        minHeight: '368px',
        padding: '18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: 'pointer',
        overflow: 'hidden',
        background: '#171717',
        borderRadius: inline ? 'inherit' : '24px',
        border: '0',
        boxSizing: 'border-box'
      }}
    >
      {/* Full-bleed Game Background */}
      <img
        src={backdropSrc}
        alt=""
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          zIndex: 0
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(23, 23, 23, 0.58) 0%, rgba(23, 23, 23, 0.24) 45%, rgba(23, 23, 23, 0.86) 100%)',
          zIndex: 1
        }}
      />

      {/* Top HUD */}
      <div className="forest-card-top" style={{ position: 'relative', zIndex: 2 }}>
        <span
          className="focus-widget-tag forest-tag"
          style={{
            color: '#D8AD60',
            background: 'rgba(23, 23, 23, 0.72)',
            border: '1px solid rgba(216, 173, 96, 0.36)',
            padding: '4px 10px',
            borderRadius: '999px',
            backdropFilter: 'blur(6px)',
            fontFamily: 'var(--font-mono)',
            letterSpacing: '0.06em'
          }}
        >
          <Trees size={14} /> FOREST FOCUS
        </span>
        <div className="forest-top-right">
          <span
            className="forest-coin-pill"
            title="Focus Coins earned"
            style={{
              background: 'rgba(23, 23, 23, 0.72)',
              color: '#D8AD60',
              borderColor: 'rgba(216, 173, 96, 0.38)',
              backdropFilter: 'blur(6px)',
              fontFamily: 'var(--font-mono)',
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            <img
              src={ASSETS_MANIFEST.icon_focus_coin}
              alt=""
              width={14}
              height={14}
              style={{ objectFit: 'contain' }}
            />
            <span>{progress.coins}</span>
          </span>
          <span
            className="forest-open-modal-btn"
            style={{
              cursor: 'default',
              background: 'rgba(23, 23, 23, 0.72)',
              color: '#F1F0ED',
              borderColor: 'rgba(241, 240, 237, 0.22)',
              backdropFilter: 'blur(6px)',
              fontFamily: 'var(--font-mono)',
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            <Star size={12} />
            <span>Lv.{planterLevel}</span>
          </span>
        </div>
      </div>

      {/* Center Active Tree */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '12px 0 6px'
        }}
      >
        <img
          src={treeSrc}
          alt={speciesSpec.name}
          style={{
            width: '104px',
            height: '104px',
            objectFit: 'contain',
            imageRendering: 'pixelated',
            filter: 'drop-shadow(0 8px 16px rgba(0, 0, 0, 0.55))'
          }}
        />
      </div>

      {/* Bottom HUD & Action */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12px',
            fontWeight: 600,
            color: '#F1F0ED',
            textShadow: '0 1px 3px rgba(0, 0, 0, 0.8)'
          }}
        >
          <span>
            {speciesSpec.name} ·{' '}
            <span style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
              {progress.durationMinutes}m
            </span>
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
            {livingTrees} {livingTrees === 1 ? 'tree' : 'trees'}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            fontSize: '12px',
            color: '#F1F0ED',
            textShadow: '0 1px 3px rgba(0, 0, 0, 0.8)'
          }}
        >
          <span
            className="forest-streak-line"
            style={{
              color: '#D97962',
              fontFamily: 'var(--font-mono)',
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            <Flame size={13} />
            <span>
              {displayStreak}d streak · {streak.focusSessions} {streak.focusSessions === 1 ? 'session' : 'sessions'}
            </span>
          </span>
          <span
            style={{
              fontWeight: 600,
              fontFamily: 'var(--font-mono)',
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            {progress.xp} XP
          </span>
        </div>

        <div className="forest-actions" style={{ marginTop: 0 }}>
          <button
            type="button"
            className="focus-btn-action primary forest-primary-btn"
            onClick={(e) => {
              e.stopPropagation();
              openSanctuary();
            }}
          >
            <Play size={15} />
            <span>Open Forest Sanctuary</span>
          </button>
        </div>
      </div>
    </div>
  );

  const sanctuaryPortal = sanctuaryOpen
    ? createPortal(
        <div className="forest-launch-stage">
          <div ref={gameLayerRef} className="forest-game-push-layer">
            <Suspense fallback={null}>
              <SanctuaryApp
                onClose={closeSanctuary}
                onProgressChange={setProgress}
                onSessionComplete={handleSessionComplete}
                onReady={() => setSanctuaryAssetsReady(true)}
              />
            </Suspense>
          </div>
          {showLoaderCurtain && (
            <ForestLoadingCurtain
              gameReady={sanctuaryAssetsReady}
              speciesName={speciesSpec.name}
              landscapeName={landscapeSpec.name}
              planterLevel={planterLevel}
              gameLayerRef={gameLayerRef}
              onPushComplete={() => setShowLoaderCurtain(false)}
            />
          )}
        </div>,
        document.body
      )
    : null;

  if (inline) {
    return (
      <>
        {cardContent}
        {sanctuaryPortal}
      </>
    );
  }

  if (!hostEl) return null;

  return (
    <>
      {createPortal(cardContent, hostEl)}
      {sanctuaryPortal}
    </>
  );
}
