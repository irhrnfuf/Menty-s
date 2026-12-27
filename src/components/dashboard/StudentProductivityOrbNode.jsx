'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckSquare,
  FolderKanban,
  Maximize2,
  NotebookPen,
  SquareCheck
} from 'lucide-react';
import { clamp, stillness, useSpring } from '../common/ActionNode.jsx';
import { useStudentProductivity } from '../../hooks/useStudentProductivity.js';
import './dean-analytics-orb.css';

const ORB_SIZE = 44;
const ORB_R = ORB_SIZE / 2;
const FAN_RADIUS = 126;
const BEAT = 42;

/* Five radial orbs emerging from the Student Productivity & Focus sidebar node:
   4 draggable productivity widget orbs + 1 Full View orb. */
const PRODUCTIVITY_ORBS = [
  {
    id: 'project',
    label: 'Projects',
    short: 'Projects',
    kind: 'widget',
    tone: 'coral',
    Icon: FolderKanban
  },
  {
    id: 'task',
    label: 'Subject Tasks',
    short: 'Tasks',
    kind: 'widget',
    tone: 'slate',
    Icon: SquareCheck
  },
  {
    id: 'note',
    label: 'Notes',
    short: 'Notes',
    kind: 'widget',
    tone: 'ochre',
    Icon: NotebookPen
  },
  {
    id: 'calendar',
    label: 'Calendar',
    short: 'Calendar',
    kind: 'widget',
    tone: 'stone',
    Icon: Calendar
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

function computeOrbSpot(index, total, anchorY, viewportH) {
  const startDeg = -64;
  const endDeg = 64;
  const deg = total <= 1 ? 0 : startDeg + (index / (total - 1)) * (endDeg - startDeg);
  const rad = (deg * Math.PI) / 180;
  const x = Math.cos(rad) * FAN_RADIUS + 28;
  let y = Math.sin(rad) * FAN_RADIUS;

  const absY = anchorY + y;
  if (absY < 96) y = 96 - anchorY;
  if (absY > viewportH - 48) y = viewportH - 48 - anchorY;
  return { x, y };
}

export default function StudentProductivityOrbNode() {
  const still = stillness();
  const navigate = useNavigate();
  const { addWidget, workspaceWidgets } = useStudentProductivity();

  const [orbOpen, setOrbOpen] = useState(false);
  const [portalMounted, setPortalMounted] = useState(false);
  const [anchor, setAnchor] = useState({ x: 36, y: 220, w: 40, h: 40 });
  const [lit, setLit] = useState([false, false, false, false, false]);
  const [dragState, setDragState] = useState(null);
  const [hintText, setHintText] = useState('');

  const timersRef = useRef([]);
  const closeTimerRef = useRef(0);
  const bypassInterceptRef = useRef(false);
  const dragSessionRef = useRef(null);

  const measureAnchor = useCallback(() => {
    const dockBtn = document.querySelector('[data-dock-orb="student-productivity"]');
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
    const link = document.querySelector(
      '.student-main-nav a[data-route="/student/productivity"], .student-main-nav a[href="#student-productivity"]'
    );
    const iconEl = link?.querySelector('svg, i') || link;
    if (!iconEl || !link) return null;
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

  const openWidgetPage = useCallback(
    (widgetId) => {
      setOrbOpen(false);
      setDragState(null);
      const routeMap = {
        project: '/student/projects',
        task: '/student/tasks',
        note: '/student/notes',
        calendar: '/student/calendar'
      };
      const targetRoute = routeMap[widgetId];
      if (targetRoute) {
        navigate(targetRoute);
      }
    },
    [navigate]
  );

  const openFullProductivityPage = useCallback(() => {
    setOrbOpen(false);
    setDragState(null);
    const link = document.querySelector(
      '.student-main-nav a[data-route="/student/productivity"], .student-main-nav a[href="#student-productivity"]'
    );
    if (link) {
      bypassInterceptRef.current = true;
      link.click();
      window.setTimeout(() => {
        bypassInterceptRef.current = false;
      }, 0);
    } else {
      navigate('/student/productivity');
    }
  }, [navigate]);

  const switchToStudentOverview = useCallback(() => {
    const homePanel = document.getElementById('hubPanelHome');
    if (homePanel && homePanel.classList.contains('active')) return;
    const homeLink = document.querySelector(
      '.student-main-nav a[data-route="/student"], .student-main-nav a[href="#student-home"]'
    );
    if (homeLink) {
      homeLink.click();
    } else {
      navigate('/student');
    }
  }, [navigate]);

  // Intercept clicks on the Student sidebar Productivity & Focus node
  useEffect(() => {
    const handleClickCapture = (e) => {
      if (bypassInterceptRef.current) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      const prodLink = target.closest(
        '.student-main-nav a[data-route="/student/productivity"], .student-main-nav a[href="#student-productivity"]'
      );
      if (!prodLink) return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();

      const nextAnchor = measureAnchor();
      if (nextAnchor) setAnchor(nextAnchor);
      setHintText('');
      setOrbOpen((prev) => !prev);
    };

    const handleDockToggle = () => {
      const nextAnchor = measureAnchor();
      if (nextAnchor) setAnchor(nextAnchor);
      setHintText('');
      setOrbOpen((prev) => !prev);
    };

    document.addEventListener('click', handleClickCapture, true);
    window.addEventListener('menty:toggle-student-productivity-orbs', handleDockToggle);
    return () => {
      document.removeEventListener('click', handleClickCapture, true);
      window.removeEventListener('menty:toggle-student-productivity-orbs', handleDockToggle);
    };
  }, [measureAnchor]);

  // Escape closes the orb fan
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
    const dockBtn = document.querySelector('[data-dock-orb="student-productivity"]');
    const link = document.querySelector(
      '.student-main-nav a[data-route="/student/productivity"], .student-main-nav a[href="#student-productivity"]'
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

  // Bencho ActionNode staggered spring cascade: open first-to-last, fold last-to-first
  useEffect(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    window.clearTimeout(closeTimerRef.current);

    if (orbOpen) setPortalMounted(true);

    const n = PRODUCTIVITY_ORBS.length;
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

  // 5 independent Bencho springs
  const p0 = useSpring(lit[0] ? 100 : 0, 26, still);
  const p1 = useSpring(lit[1] ? 100 : 0, 26, still);
  const p2 = useSpring(lit[2] ? 100 : 0, 26, still);
  const p3 = useSpring(lit[3] ? 100 : 0, 26, still);
  const p4 = useSpring(lit[4] ? 100 : 0, 26, still);
  const springs = [p0, p1, p2, p3, p4];

  const dropWidgetIntoWorkspace = useCallback(
    (widgetType) => {
      switchToStudentOverview();
      addWidget('workspace', widgetType, 'md');
      window.dispatchEvent(new CustomEvent('menty:widget-dropped', { detail: { type: widgetType } }));
      setOrbOpen(false);
      setDragState(null);
      dragSessionRef.current = null;
    },
    [switchToStudentOverview, addWidget]
  );

  const handleOrbPointerDown = useCallback(
    (item, e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      if (item.kind === 'action') {
        openFullProductivityPage();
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
        const panel = document.getElementById('hubPanelHome') || document.getElementById('student-console');
        if (panel) {
          const rect = panel.getBoundingClientRect();
          if (rect.width > 0) {
            return (
              clientX >= rect.left + 8 &&
              clientX <= rect.right &&
              clientY >= rect.top &&
              clientY <= rect.bottom
            );
          }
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
            dropWidgetIntoWorkspace(sess.item.id);
          } else {
            setDragState(null);
          }
        } else {
          openWidgetPage(sess.item.id);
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
    [anchor.x, dropWidgetIntoWorkspace, openFullProductivityPage, openWidgetPage]
  );

  if (!portalMounted) return null;

  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 900;
  const isDraggingOrb = Boolean(dragState);
  const placedTypes = new Set((workspaceWidgets || []).map((w) => w.type));

  return createPortal(
    <div
      className={`dan-layer ${orbOpen ? 'is-open' : 'is-closing'} ${isDraggingOrb ? 'is-dragging' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Productivity & Focus orbs"
    >
      {/* Scrim deactivates everything else until an orb is dragged in or closed */}
      <div
        className="dan-scrim"
        onClick={() => {
          if (!isDraggingOrb) setOrbOpen(false);
        }}
        aria-hidden="true"
      />

      <div
        className="dan-origin"
        style={{ left: `${anchor.x}px`, top: `${anchor.y}px` }}
      >
        {/* Radial Orbs (z-index: 1, emerging out from behind the main node) */}
        <div className="dan-fan">
          {PRODUCTIVITY_ORBS.map((item, idx) => {
            const u = clamp(springs[idx] / 100, 0, 1.35);
            const spot = computeOrbSpot(idx, PRODUCTIVITY_ORBS.length, anchor.y, viewportH);
            const tx = spot.x * u;
            const ty = spot.y * u;
            const isPlaced = item.kind === 'widget' && placedTypes.has(item.id);
            const isBeingDragged = dragState?.item?.id === item.id;
            const IconComp = item.Icon;
            const tagPos =
              idx === 0
                ? 'is-tag-top'
                : idx === PRODUCTIVITY_ORBS.length - 1
                  ? 'is-tag-bottom'
                  : 'is-tag-right';

            return (
              <button
                key={item.id}
                type="button"
                className={`dan-orb is-tone-${item.tone} ${tagPos} ${isPlaced ? 'is-placed' : ''} ${isBeingDragged ? 'is-ghosted' : ''}`}
                tabIndex={orbOpen ? 0 : -1}
                aria-label={
                  item.kind === 'action'
                    ? 'Open Productivity & Focus in full view'
                    : `${item.label} — click to open page, or drag into overview`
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
                    if (item.kind === 'action') {
                      openFullProductivityPage();
                    } else {
                      openWidgetPage(item.id);
                    }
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
  );
}
