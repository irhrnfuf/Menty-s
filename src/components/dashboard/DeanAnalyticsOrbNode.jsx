'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MotionConfig } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  LayoutGrid,
  LineChart,
  Maximize2,
  ShieldAlert,
  TrendingUp,
  Users,
  X
} from 'lucide-react';
import { clamp, stillness, useSpring } from '../common/ActionNode.jsx';
import DeanAttendanceTrajectory from './DeanAttendanceTrajectory.jsx';
import DeanCohortTreemap from './DeanCohortTreemap.jsx';
import {
  DepartmentPerformancePanel,
  MentorshipCadencePanel,
  RiskMappingPanel,
  useDeanAnalyticsData
} from './deanAnalyticsData.jsx';
import './dean-analytics-orb.css';

const STORAGE_KEY = 'menty_dean_analytics_orbs_v1';
const ORB_SIZE = 44;
const ORB_R = ORB_SIZE / 2;
const FAN_RADIUS = 126;
const BEAT = 42;

/* Six radial orbs emerging from the Performance Analytics node:
   5 draggable individual stat orbs + 1 Full View action orb. */
const ORB_ITEMS = [
  {
    id: 'trajectory',
    label: 'Cohort Trajectory',
    short: 'Trajectory',
    kind: 'stat',
    tone: 'ink',
    Icon: TrendingUp
  },
  {
    id: 'treemap',
    label: 'Cohort Distribution',
    short: 'Cohort Map',
    kind: 'stat',
    tone: 'ochre',
    Icon: LayoutGrid
  },
  {
    id: 'departments',
    label: 'Department Velocity',
    short: 'Departments',
    kind: 'stat',
    tone: 'slate',
    Icon: BarChart3
  },
  {
    id: 'mentorship',
    label: 'Session Cadence',
    short: 'Mentorship',
    kind: 'stat',
    tone: 'stone',
    Icon: Users
  },
  {
    id: 'risk',
    label: 'Risk Mapping',
    short: 'Risk Map',
    kind: 'stat',
    tone: 'coral',
    Icon: ShieldAlert
  },
  {
    id: 'fullview',
    label: 'Full View',
    short: 'Full View',
    kind: 'action',
    tone: 'full',
    Icon: Maximize2
  }
];

function loadStackedStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = new Set(ORB_ITEMS.filter((o) => o.kind === 'stat').map((o) => o.id));
    return parsed.filter((id) => valid.has(id));
  } catch {
    return [];
  }
}

function saveStackedStats(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

/* Compute radial arc coordinates fanning to the right of the sidebar node,
   clamped inside the viewport so orbs never clip off top or bottom. */
function computeOrbSpot(index, total, anchorY, viewportH) {
  const startDeg = -64;
  const endDeg = 64;
  const deg = total <= 1 ? 0 : startDeg + (index / (total - 1)) * (endDeg - startDeg);
  const rad = (deg * Math.PI) / 180;
  const x = Math.cos(rad) * FAN_RADIUS + 28;
  let y = Math.sin(rad) * FAN_RADIUS;

  // Keep below the 70px topbar and within vertical viewport bounds
  const absY = anchorY + y;
  if (absY < 96) y = 96 - anchorY;
  if (absY > viewportH - 48) y = viewportH - 48 - anchorY;
  return { x, y };
}

export default function DeanAnalyticsOrbNode() {
  const still = stillness();
  const [orbOpen, setOrbOpen] = useState(false);
  const [portalMounted, setPortalMounted] = useState(false);
  const [anchor, setAnchor] = useState({ x: 36, y: 260, w: 40, h: 40 });
  const [lit, setLit] = useState([false, false, false, false, false, false]);
  const [stackedStats, setStackedStats] = useState(loadStackedStats);
  const [range, setRange] = useState('semester');
  const [homeHost, setHomeHost] = useState(null);
  const [dragState, setDragState] = useState(null);
  const [hintText, setHintText] = useState('');

  const timersRef = useRef([]);
  const closeTimerRef = useRef(0);
  const bypassInterceptRef = useRef(false);
  const dragSessionRef = useRef(null);

  const { visibleSeries, windowStats, departments, mentorship, riskDist, totalStudents } =
    useDeanAnalyticsData(range);

  // Persist stacked stats
  useEffect(() => {
    saveStackedStats(stackedStats);
  }, [stackedStats]);

  // Mount containerless portal host directly inside #deanAstrixHome (display: contents)
  useEffect(() => {
    const syncHome = () => {
      const home = document.getElementById('deanAstrixHome');
      if (!home) {
        setHomeHost(null);
        return;
      }
      let mount = home.querySelector('#deanOrbWorkspaceMount');
      if (!mount) {
        mount = document.createElement('div');
        mount.id = 'deanOrbWorkspaceMount';
        mount.className = 'dan-workspace-contents';
        const canvasDropzone = home.querySelector('#deanCanvasDropzone');
        if (canvasDropzone) {
          home.insertBefore(mount, canvasDropzone);
        } else {
          home.appendChild(mount);
        }
      }
      setHomeHost((prev) => (prev === mount ? prev : mount));
    };
    syncHome();
    const id = window.setInterval(syncHome, 400);
    return () => window.clearInterval(id);
  }, []);

  // Measure the Performance Analytics icon in the Dock or Dean sidebar
  const measureAnchor = useCallback(() => {
    const dockBtn = document.querySelector('[data-dock-orb="dean-analytics"]');
    if (dockBtn && dockBtn.offsetParent !== null) {
      const rect = dockBtn.getBoundingClientRect();
      const rawX = rect.left + rect.width / 2;
      const rawY = rect.top + rect.height / 2;
      const maxY = typeof window !== 'undefined' ? Math.max(64, window.innerHeight - 64) : rawY;
      return {
        x: Math.max(24, rawX),
        y: Math.max(64, Math.min(maxY, rawY)),
        w: rect.width || 40,
        h: rect.height || 40
      };
    }
    const item = document.querySelector('.dean-main-nav .dean-nav-draggable[data-dean-module="analytics"]');
    const link = item?.querySelector('a[data-dean-page="analytics"]') || item;
    const iconEl = link?.querySelector('svg, i') || link;
    if (!iconEl) return null;
    const rect = iconEl.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    const size = Math.max(38, Math.min(44, linkRect.height || 40));
    const rawX = rect.left + rect.width / 2;
    const rawY = rect.top + rect.height / 2;
    const maxY = typeof window !== 'undefined' ? Math.max(64, window.innerHeight - 64) : rawY;
    return {
      x: Math.max(24, rawX),
      y: Math.max(64, Math.min(maxY, rawY)),
      w: size,
      h: size
    };
  }, []);

  const openFullAnalyticsPage = useCallback(() => {
    setOrbOpen(false);
    setDragState(null);
    const link = document.querySelector('.dean-main-nav a[data-dean-page="analytics"]');
    if (link) {
      bypassInterceptRef.current = true;
      link.click();
      window.setTimeout(() => {
        bypassInterceptRef.current = false;
      }, 0);
    }
  }, []);

  const switchToDeanHome = useCallback(() => {
    const homeEl = document.getElementById('deanAstrixHome');
    if (homeEl && !homeEl.hidden && homeEl.style.display !== 'none') return;
    const homeLink = document.querySelector('.dean-main-nav a[data-dean-page="home"]');
    if (homeLink) {
      homeLink.click();
    } else {
      const backBtn = document.getElementById('deanBackToHomeBtn');
      backBtn?.click();
    }
  }, []);

  // Intercept click & drag on the Performance Analytics sidebar node
  useEffect(() => {
    const handleClickCapture = (e) => {
      if (bypassInterceptRef.current) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      const analyticsNode = target.closest('.dean-main-nav .dean-nav-draggable[data-dean-module="analytics"]');
      if (!analyticsNode) return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();

      const nextAnchor = measureAnchor();
      if (nextAnchor) setAnchor(nextAnchor);
      setHintText('');
      setOrbOpen((prev) => !prev);
    };

    const handleDragStartCapture = (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const analyticsNode = target.closest('.dean-main-nav .dean-nav-draggable[data-dean-module="analytics"]');
      if (!analyticsNode) return;
      // Prevent legacy all-at-once analytics dump; use the orb fan instead
      e.preventDefault();
      e.stopPropagation();
      const nextAnchor = measureAnchor();
      if (nextAnchor) setAnchor(nextAnchor);
      setOrbOpen(true);
    };

    const handleDockToggle = () => {
      const nextAnchor = measureAnchor();
      if (nextAnchor) setAnchor(nextAnchor);
      setHintText('');
      setOrbOpen((prev) => !prev);
    };

    document.addEventListener('click', handleClickCapture, true);
    document.addEventListener('dragstart', handleDragStartCapture, true);
    window.addEventListener('menty:toggle-dean-analytics-orbs', handleDockToggle);
    return () => {
      document.removeEventListener('click', handleClickCapture, true);
      document.removeEventListener('dragstart', handleDragStartCapture, true);
      window.removeEventListener('menty:toggle-dean-analytics-orbs', handleDockToggle);
    };
  }, [measureAnchor]);

  // Escape key closes the orb fan
  useEffect(() => {
    if (!orbOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDragState(null);
        dragSessionRef.current = null;
        setOrbOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [orbOpen]);

  // Highlight the genuine sidebar/dock node in place while orbs are open
  useEffect(() => {
    const sidebar = document.getElementById('sidebar');
    const dockBtn = document.querySelector('[data-dock-orb="dean-analytics"]');
    const link = document.querySelector(
      '.dean-main-nav a[data-dean-page="analytics"]'
    );
    if (orbOpen && !dragState) {
      sidebar?.classList.add('has-orb-source');
      dockBtn?.classList.add('is-orb-source-active');
      link?.classList.add('is-orb-source-active');
    } else {
      sidebar?.classList.remove('has-orb-source');
      dockBtn?.classList.remove('is-orb-source-active');
      link?.classList.remove('is-orb-source-active');
    }
    return () => {
      sidebar?.classList.remove('has-orb-source');
      dockBtn?.classList.remove('is-orb-source-active');
      link?.classList.remove('is-orb-source-active');
    };
  }, [orbOpen, dragState]);

  // Bencho ActionNode staggered spring cascade: first-to-last open, last-to-first fold
  useEffect(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    window.clearTimeout(closeTimerRef.current);

    if (orbOpen) {
      setPortalMounted(true);
    }

    const n = ORB_ITEMS.length;
    const gap = still ? 0 : BEAT;
    for (let i = 0; i < n; i += 1) {
      const place = orbOpen ? i : n - 1 - i;
      const at = gap * place;
      const set = () =>
        setLit((prev) => {
          if (prev[i] === orbOpen) return prev;
          const next = [...prev];
          next[i] = orbOpen;
          return next;
        });
      if (at <= 0) set();
      else timersRef.current.push(window.setTimeout(set, at));
    }

    if (!orbOpen && portalMounted) {
      closeTimerRef.current = window.setTimeout(() => {
        setPortalMounted(false);
      }, still ? 0 : n * BEAT + 240);
    }

    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, [orbOpen, still, portalMounted]);

  // 6 independent Bencho springs (hooks are unconditional)
  const p0 = useSpring(lit[0] ? 100 : 0, 26, still);
  const p1 = useSpring(lit[1] ? 100 : 0, 26, still);
  const p2 = useSpring(lit[2] ? 100 : 0, 26, still);
  const p3 = useSpring(lit[3] ? 100 : 0, 26, still);
  const p4 = useSpring(lit[4] ? 100 : 0, 26, still);
  const p5 = useSpring(lit[5] ? 100 : 0, 26, still);
  const springs = [p0, p1, p2, p3, p4, p5];

  // Add a stat orb to the main workspace (one at a time, stacked cleanly)
  const dropStatIntoWorkspace = useCallback(
    (statId) => {
      switchToDeanHome();
      setStackedStats((prev) => {
        if (prev.includes(statId)) return prev;
        return [...prev, statId];
      });
      setOrbOpen(false);
      setDragState(null);
      dragSessionRef.current = null;

      window.setTimeout(() => {
        const el = document.querySelector(`[data-dan-stat="${statId}"]`);
        el?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'nearest' });
      }, 120);
    },
    [switchToDeanHome, still]
  );

  // Pointer drag handlers for every stat orb
  const handleOrbPointerDown = useCallback(
    (item, e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      if (item.kind === 'action') {
        openFullAnalyticsPage();
        return;
      }

      const startX = e.clientX;
      const startY = e.clientY;
      dragSessionRef.current = {
        item,
        startX,
        startY,
        dragging: false
      };

      const checkOverWorkspace = (clientX, clientY) => {
        const consoleEl = document.getElementById('dean-console');
        if (consoleEl) {
          const rect = consoleEl.getBoundingClientRect();
          return (
            clientX >= rect.left + 8 &&
            clientX <= rect.right &&
            clientY >= rect.top &&
            clientY <= rect.bottom
          );
        }
        return clientX > anchor.x + 80;
      };

      const onMove = (ev) => {
        const sess = dragSessionRef.current;
        if (!sess) return;
        const dist = Math.hypot(ev.clientX - sess.startX, ev.clientY - sess.startY);
        if (!sess.dragging && dist > 6) {
          sess.dragging = true;
          setHintText('');
        }
        if (sess.dragging) {
          setDragState({
            item: sess.item,
            x: ev.clientX,
            y: ev.clientY,
            overWorkspace: checkOverWorkspace(ev.clientX, ev.clientY)
          });
        }
      };

      const onUp = (ev) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);

        const sess = dragSessionRef.current;
        dragSessionRef.current = null;
        if (!sess) return;

        if (sess.dragging) {
          if (checkOverWorkspace(ev.clientX, ev.clientY)) {
            dropStatIntoWorkspace(sess.item.id);
          } else {
            setDragState(null);
          }
        } else {
          // Clicking an individual stat orb adds strictly that single widget to the Dean's dashboard;
          // only the Full View orb opens the full Performance Analytics page.
          dropStatIntoWorkspace(sess.item.id);
        }
      };

      const onCancel = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        dragSessionRef.current = null;
        setDragState(null);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    },
    [anchor.x, dropStatIntoWorkspace, openFullAnalyticsPage]
  );

  const removeStackedStat = useCallback((statId) => {
    setStackedStats((prev) => prev.filter((id) => id !== statId));
  }, []);

  const moveStackedStat = useCallback((statId, dir) => {
    setStackedStats((prev) => {
      const idx = prev.indexOf(statId);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  }, []);

  const renderStatBand = (statId) => {
    switch (statId) {
      case 'trajectory':
        return (
          <DeanAttendanceTrajectory
            series={visibleSeries}
            rangeKey={range}
            windowStats={windowStats}
          />
        );
      case 'treemap':
        return (
          <DeanCohortTreemap
            departments={departments}
            riskDist={riskDist}
            totalStudents={totalStudents}
          />
        );
      case 'departments':
        return <DepartmentPerformancePanel departments={departments} />;
      case 'mentorship':
        return <MentorshipCadencePanel mentorship={mentorship} />;
      case 'risk':
        return <RiskMappingPanel riskDist={riskDist} />;
      default:
        return null;
    }
  };

  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 900;
  const isDraggingOrb = Boolean(dragState);

  return (
    <>
      {/* 1. Focus-Lock Scrim + ActionNode Main Node + Fanned Orbs */}
      {portalMounted &&
        createPortal(
          <div
            className={`dan-layer ${orbOpen ? 'is-open' : 'is-closing'} ${isDraggingOrb ? 'is-dragging' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label="Performance Analytics orbs"
          >
            {/* Scrim deactivates everything else on the page while the node is open */}
            <div
              className="dan-scrim"
              onClick={() => {
                if (!isDraggingOrb) setOrbOpen(false);
              }}
              aria-hidden="true"
            />

            {/* Anchored origin matching the Performance Analytics sidebar icon */}
            <div
              className="dan-origin"
              style={{ left: `${anchor.x}px`, top: `${anchor.y}px` }}
            >
              {/* Fanned Orbs (z-index: 1, emerging out from behind the main node) */}
              <div className="dan-fan">
                {ORB_ITEMS.map((item, idx) => {
                  const u = clamp(springs[idx] / 100, 0, 1.35);
                  const spot = computeOrbSpot(idx, ORB_ITEMS.length, anchor.y, viewportH);
                  const tx = spot.x * u;
                  const ty = spot.y * u;
                  const isPlaced = item.kind === 'stat' && stackedStats.includes(item.id);
                  const isBeingDragged = dragState?.item?.id === item.id;
                  const IconComp = item.Icon;

                  const tagPos =
                    idx === 0 ? 'is-tag-top' : idx === ORB_ITEMS.length - 1 ? 'is-tag-bottom' : 'is-tag-right';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`dan-orb is-tone-${item.tone} ${tagPos} ${isPlaced ? 'is-placed' : ''} ${isBeingDragged ? 'is-ghosted' : ''}`}
                      tabIndex={orbOpen ? 0 : -1}
                      aria-label={
                        item.kind === 'action'
                          ? 'Open Performance Analytics in full view'
                          : `${item.label} — click to open analytics, or drag into workspace`
                      }
                      style={{
                        width: ORB_SIZE,
                        height: ORB_SIZE,
                        marginLeft: -ORB_R,
                        marginTop: -ORB_R,
                        translate: `${tx.toFixed(2)}px ${ty.toFixed(2)}px`,
                        opacity: clamp(u * 1.4, 0, 1),
                        '--pop': 0.72 + 0.28 * Math.min(u, 1)
                      }}
                      onPointerDown={(e) => handleOrbPointerDown(item, e)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openFullAnalyticsPage();
                        }
                      }}
                    >
                      <IconComp size={17} strokeWidth={1.9} />
                      <span className="dan-orb-tag" aria-hidden="true">
                        <strong>{item.short}</strong>
                        {isPlaced && <small>Placed</small>}
                      </span>
                    </button>
                  );
                })}
              </div>

              {hintText && !isDraggingOrb && (
                <div className="dan-hint-pill" role="status">
                  {hintText}
                </div>
              )}
            </div>

            {/* Live cursor-tracking dragged orb */}
            {dragState && (
              <div
                className={`dan-drag-ghost is-tone-${dragState.item.tone} ${dragState.overWorkspace ? 'is-ready' : ''}`}
                style={{
                  transform: `translate3d(${dragState.x}px, ${dragState.y}px, 0)`
                }}
              >
                <dragState.item.Icon size={16} strokeWidth={2} />
                <span>{dragState.item.label}</span>
                <small>{dragState.overWorkspace ? 'Release to place' : 'Drag right'}</small>
              </div>
            )}
          </div>,
          document.body
        )}

      {/* 2. Containerless Stacked Stat Bands directly inside #deanAstrixHome */}
      {homeHost &&
        createPortal(
          <MotionConfig reducedMotion="user">
            {stackedStats.map((statId, idx) => {
              const meta = ORB_ITEMS.find((o) => o.id === statId);
              return (
                <div
                  key={statId}
                  className="dan-stacked-band"
                  data-dan-stat={statId}
                >
                  <div className="dan-band-actions" aria-label={`${meta?.label || statId} controls`}>
                    {(statId === 'trajectory' || statId === 'departments') && (
                      <div className="dan-range-toggle" role="tablist" aria-label="Time window">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={range === 'semester'}
                          className={`dan-range-btn ${range === 'semester' ? 'is-active' : ''}`}
                          onClick={() => setRange('semester')}
                        >
                          W1–W6
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={range === 'recent'}
                          className={`dan-range-btn ${range === 'recent' ? 'is-active' : ''}`}
                          onClick={() => setRange('recent')}
                        >
                          Last 3 Weeks
                        </button>
                      </div>
                    )}
                    {stackedStats.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="dan-band-btn"
                          disabled={idx === 0}
                          onClick={() => moveStackedStat(statId, -1)}
                          title="Move up"
                          aria-label={`Move ${meta?.label} up`}
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          className="dan-band-btn"
                          disabled={idx === stackedStats.length - 1}
                          onClick={() => moveStackedStat(statId, 1)}
                          title="Move down"
                          aria-label={`Move ${meta?.label} down`}
                        >
                          <ArrowDown size={13} />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="dan-band-btn"
                      onClick={openFullAnalyticsPage}
                      title="Open all Performance Analytics in full view"
                      aria-label="Open Performance Analytics full view"
                    >
                      <Maximize2 size={13} />
                    </button>
                    <button
                      type="button"
                      className="dan-band-btn is-close"
                      onClick={() => removeStackedStat(statId)}
                      title={`Remove ${meta?.label}`}
                      aria-label={`Remove ${meta?.label} from workspace`}
                    >
                      <X size={13} />
                    </button>
                  </div>

                  {renderStatBand(statId)}
                </div>
              );
            })}

            {/* Subtle inline drop cue only while actively dragging an orb over the workspace */}
            {dragState?.overWorkspace && (
              <div className="dan-drop-indicator" aria-live="polite">
                <span>Drop to place <strong>{dragState.item.label}</strong> here</span>
              </div>
            )}
          </MotionConfig>,
          homeHost
        )}
    </>
  );
}
