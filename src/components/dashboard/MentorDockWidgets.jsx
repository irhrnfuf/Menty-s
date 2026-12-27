'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CalendarClock,
  MessageSquare,
  TrendingUp
} from 'lucide-react';
import EyeTracker from '../common/EyeTracker.jsx';
import { RemoveBadge } from '../widgets/index.js';
import {
  attachWidgetEditGestures,
  useWidgetEditMode
} from '../../hooks/useWidgetEditMode.js';
import { showUndoToast } from '../../utils/undoToast.js';
import './mentor-dock-widgets.css';

const STORAGE_KEY = 'menty_mentor_dock_widgets_v1';
const STUDENT_COPILOT_KEY = 'menty_student_copilot_widget_v1';
const GEOM_STORAGE_KEY = 'menty_dock_widgets_geom_v1';

function loadGeom() {
  try {
    const raw = localStorage.getItem(GEOM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveGeom(geom) {
  try {
    localStorage.setItem(GEOM_STORAGE_KEY, JSON.stringify(geom));
  } catch {
    // ignore storage quota errors
  }
}

function FreeformDockCard({
  widgetId,
  className = '',
  ariaLabel,
  removeLabel = 'Remove widget',
  isEditing = false,
  geom,
  onUpdateGeom,
  onBringToFront,
  onRemove,
  children
}) {
  const cardRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const dragRef = useRef(null);
  const resizeRef = useRef(null);
  const suppressClickUntilRef = useRef(0);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return undefined;
    return attachWidgetEditGestures(el, {
      shouldIgnore: (e) => Boolean(e.target.closest('.eyt-ball'))
    });
  }, []);

  const x = Number.isFinite(geom?.x) ? geom.x : 0;
  const y = Number.isFinite(geom?.y) ? geom.y : 0;
  const w = Number.isFinite(geom?.w) ? geom.w : null;
  const h = Number.isFinite(geom?.h) ? geom.h : null;
  const z = Number.isFinite(geom?.z) ? geom.z : 0;
  const fullSpan = Boolean(geom?.fullSpan);

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('button, input, textarea, select, a, label, .aw-resize-arc, .eyt-ball, [contenteditable="true"]')) {
      return;
    }
    const card = cardRef.current;
    if (!card) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: x,
      originY: y,
      liveX: x,
      liveY: y,
      active: false
    };
  };

  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.active) {
      if (Math.hypot(dx, dy) < 5) return;
      d.active = true;
      setDragging(true);
      onBringToFront(widgetId);
      e.preventDefault();
      window.getSelection?.()?.removeAllRanges?.();
      try {
        cardRef.current?.setPointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
    }
    d.liveX = Math.round(d.originX + dx);
    d.liveY = Math.round(d.originY + dy);
    if (cardRef.current) {
      cardRef.current.style.transform = `translate3d(${d.liveX}px, ${d.liveY}px, 0)`;
    }
  };

  const finishDrag = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const wasActive = d.active;
    const finalX = d.liveX;
    const finalY = d.liveY;
    dragRef.current = null;
    if (!wasActive) return;
    setDragging(false);
    suppressClickUntilRef.current = Date.now() + 240;
    onUpdateGeom(widgetId, { x: finalX, y: finalY });
    try {
      cardRef.current?.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onClickCapture = (e) => {
    if (Date.now() < suppressClickUntilRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const onArcDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const parentRect = card.parentElement?.getBoundingClientRect();
    const containerW = Math.max(480, Math.round((parentRect?.width || window.innerWidth) - 16));
    resizeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startW: rect.width,
      startH: rect.height,
      nextW: Math.round(rect.width),
      nextH: Math.round(rect.height),
      containerW
    };
    setResizing(true);
    onBringToFront(widgetId);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onArcMove = (e) => {
    const r = resizeRef.current;
    if (!r || r.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - r.startX;
    const dy = e.clientY - r.startY;
    const maxW = Math.max(r.containerW, window.innerWidth - 96);
    const nextW = Math.round(Math.max(220, Math.min(maxW, r.startW + dx)));
    const nextH = Math.round(Math.max(176, Math.min(960, r.startH + dy)));
    r.nextW = nextW;
    r.nextH = nextH;
    const card = cardRef.current;
    if (card) {
      card.style.width = `${nextW}px`;
      card.style.height = `${nextH}px`;
      card.style.maxWidth = 'none';
      card.style.justifySelf = 'start';
      card.style.alignSelf = 'start';
    }
    const pull = Math.max(-0.06, Math.min(0.14, (dx + dy) * 0.0005));
    e.currentTarget.style.setProperty('--arc-pull', String(pull.toFixed(3)));
  };

  const onArcUp = (e) => {
    const r = resizeRef.current;
    if (!r || r.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const finalW = r.nextW;
    const finalH = r.nextH;
    const nextFullSpan = finalW > r.containerW * 0.62;
    resizeRef.current = null;
    setResizing(false);
    e.currentTarget.style.removeProperty('--arc-pull');
    onUpdateGeom(widgetId, { w: finalW, h: finalH, fullSpan: nextFullSpan });
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onArcKeyDown = (e) => {
    const card = cardRef.current;
    if (!card) return;
    if (e.key === '0' || e.key === 'Backspace') {
      e.preventDefault();
      e.stopPropagation();
      onUpdateGeom(widgetId, { x: 0, y: 0, w: null, h: null, fullSpan: false });
      return;
    }
    const step = e.shiftKey ? 48 : 24;
    const rect = card.getBoundingClientRect();
    const parentW = card.parentElement?.getBoundingClientRect()?.width || 1000;
    let nextW = Math.round(rect.width);
    let nextH = Math.round(rect.height);
    if (e.key === 'ArrowRight') nextW = Math.min(window.innerWidth - 96, nextW + step);
    else if (e.key === 'ArrowLeft') nextW = Math.max(220, nextW - step);
    else if (e.key === 'ArrowDown') nextH = Math.min(1080, nextH + step);
    else if (e.key === 'ArrowUp') nextH = Math.max(160, nextH - step);
    else return;
    e.preventDefault();
    e.stopPropagation();
    onUpdateGeom(widgetId, { w: nextW, h: nextH, fullSpan: nextW > parentW * 0.56 });
  };

  const style = {};
  if (x || y) {
    style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  }
  if (z > 0) {
    style.zIndex = z;
  }
  if (w !== null && h !== null) {
    style.width = `${Math.round(w)}px`;
    style.height = `${Math.round(h)}px`;
    style.maxWidth = 'none';
    style.justifySelf = 'start';
    style.alignSelf = 'start';
    if (fullSpan) {
      style.gridColumn = '1 / -1';
    }
  }

  return (
    <article
      ref={cardRef}
      className={`${className}${isEditing ? ' is-widget-editing' : ''}${dragging ? ' is-mmw-dragging' : ''}${resizing ? ' is-mmw-resizing' : ''}${w !== null ? ' is-mmw-sized' : ''}`}
      style={style}
      aria-label={ariaLabel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClickCapture={onClickCapture}
    >
      <div className="mmw-card-clip">{children}</div>
      <AnimatePresence>
        {isEditing && onRemove && (
          <RemoveBadge
            key="remove"
            onRemove={onRemove}
            label={removeLabel}
          />
        )}
        {isEditing && (
          <motion.button
            key="resize"
            type="button"
            className={`aw-resize-arc mmw-resize-arc${resizing ? ' is-active-drag' : ''}`}
            aria-label="Drag corner or use arrow keys to resize freely. Press 0 to reset."
            title="Drag to resize freely"
            initial={{ opacity: 0, scale: 0.55 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.55 }}
            transition={{ type: 'spring', stiffness: 460, damping: 28 }}
            onPointerDown={onArcDown}
            onPointerMove={onArcMove}
            onPointerUp={onArcUp}
            onPointerCancel={onArcUp}
            onKeyDown={onArcKeyDown}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <svg viewBox="0 0 46 46" width="42" height="42" aria-hidden="true">
              <path
                d="M 38 14 A 24 24 0 0 1 14 38"
                fill="none"
                stroke="currentColor"
                strokeWidth={resizing ? 12.5 : 10.5}
                strokeLinecap="round"
              />
              <path
                d="M 36.5 16 A 22 22 0 0 1 16 36.5"
                fill="none"
                stroke="rgba(255,255,255,0.55)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>
    </article>
  );
}

const VALID_IDS = new Set([
  'mentor-copilot',
  'mentor-students',
  'mentor-meetings',
  'mentor-calendar',
  'mentor-insights',
  'mentor-messages'
]);

const WIDGET_META = {
  'mentor-copilot': {
    title: 'Menty Co-Pilot',
    kicker: 'MENTY CO-PILOT',
    navSelector: '.mentor-main-nav a[data-mentor-page="ai-copilot"]'
  },
  'mentor-students': {
    title: 'My Students',
    kicker: 'COHORT DIRECTORY',
    navSelector: '.mentor-main-nav a[href="#students"]'
  },
  'mentor-meetings': {
    title: 'Meetings',
    kicker: 'TODAY’S SYNCS',
    navSelector: '.mentor-main-nav a[href="#meetings"]'
  },
  'mentor-calendar': {
    title: 'Calendar',
    kicker: 'SCHEDULE · IST',
    navSelector: '.mentor-main-nav a[href="#calendar"]'
  },
  'mentor-insights': {
    title: 'Cohort Insights',
    kicker: 'TELEMETRY PULSE',
    navSelector: '.mentor-main-nav a[href="#insights"]'
  },
  'mentor-messages': {
    title: 'Messages',
    kicker: 'MENTEE INBOX',
    navSelector: '.mentor-main-nav a[href="#messages"]'
  }
};

function loadWidgets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id) => VALID_IDS.has(id));
  } catch {
    return [];
  }
}

function saveWidgets(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function openAssistantWithPrompt(promptText) {
  const trigger = document.querySelector('[data-open-assistant]');
  if (trigger) trigger.click();
  if (promptText) {
    window.setTimeout(() => {
      const input = document.getElementById('assistantInput');
      if (input) {
        input.value = promptText;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
      }
    }, 180);
  }
}

export default function MentorDockWidgets() {
  const { isEditing } = useWidgetEditMode();
  const [mountEl, setMountEl] = useState(null);
  const [studentMountEl, setStudentMountEl] = useState(null);
  const [widgets, setWidgets] = useState(loadWidgets);
  const [geomMap, setGeomMap] = useState(loadGeom);
  const [studentCopilotOpen, setStudentCopilotOpen] = useState(() => {
    try {
      return localStorage.getItem(STUDENT_COPILOT_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    saveWidgets(widgets);
  }, [widgets]);

  useEffect(() => {
    saveGeom(geomMap);
  }, [geomMap]);

  useEffect(() => {
    const onResetOverview = () => {
      setGeomMap((prev) => {
        if (!prev['student-copilot']) return prev;
        const next = { ...prev };
        delete next['student-copilot'];
        return next;
      });
    };
    window.addEventListener('menty:reset-overview-layout', onResetOverview);
    return () => window.removeEventListener('menty:reset-overview-layout', onResetOverview);
  }, []);

  const updateGeom = useCallback((widgetId, patch) => {
    setGeomMap((prev) => ({
      ...prev,
      [widgetId]: {
        ...(prev[widgetId] || {}),
        ...patch
      }
    }));
  }, []);

  const bringToFront = useCallback((widgetId) => {
    setGeomMap((prev) => {
      const maxZ = Math.max(
        20,
        ...Object.values(prev).map((item) => (Number.isFinite(item?.z) ? item.z : 0))
      );
      return {
        ...prev,
        [widgetId]: {
          ...(prev[widgetId] || {}),
          z: maxZ + 1
        }
      };
    });
  }, []);

  const resetWidgetGeom = useCallback((widgetId) => {
    setGeomMap((prev) => {
      if (!prev[widgetId]) return prev;
      const next = { ...prev };
      delete next[widgetId];
      return next;
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STUDENT_COPILOT_KEY, studentCopilotOpen ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [studentCopilotOpen]);

  // Mount containerless hosts inside Mentor home & Student overview
  useEffect(() => {
    const syncMount = () => {
      const cleanGrid = document.querySelector('.dashboard-grid.mentor-clean-grid');
      const parent = cleanGrid?.parentElement;
      if (parent) {
        let host = document.getElementById('mentorDockWidgetsMount');
        if (!host) {
          host = document.createElement('div');
          host.id = 'mentorDockWidgetsMount';
          host.className = 'mmw-host';
          cleanGrid.insertAdjacentElement('afterend', host);
        }
        setMountEl((prev) => (prev === host ? prev : host));
      } else {
        setMountEl(null);
      }

      const studentHome = document.getElementById('hubPanelHome');
      if (studentHome) {
        let sHost = document.getElementById('studentCopilotDockMount');
        if (!sHost) {
          sHost = document.createElement('div');
          sHost.id = 'studentCopilotDockMount';
          sHost.className = 'mmw-student-slot';
          studentHome.appendChild(sHost);
        }
        setStudentMountEl((prev) => (prev === sHost ? prev : sHost));
      } else {
        setStudentMountEl(null);
      }
    };

    syncMount();
    const id = window.setInterval(syncMount, 450);
    return () => window.clearInterval(id);
  }, []);

  // Listen for Student Co-Pilot sidebar drag drops
  useEffect(() => {
    const onDropStudentCopilot = () => {
      const homeLink = document.querySelector('.student-main-nav a[data-route="/student"]');
      const homePanel = document.getElementById('hubPanelHome');
      if (homePanel && !homePanel.classList.contains('active') && homeLink) {
        homeLink.click();
      }
      setStudentCopilotOpen(true);
    };
    window.addEventListener('menty:student-drop-copilot', onDropStudentCopilot);
    return () => window.removeEventListener('menty:student-drop-copilot', onDropStudentCopilot);
  }, []);

  // Listen for Mentor sidebar dock drops
  useEffect(() => {
    const onDropWidget = (e) => {
      const widgetId = e?.detail?.id;
      if (!widgetId || !VALID_IDS.has(widgetId)) return;

      // Ensure we are on Mentor Dashboard home view so the dropped widget is immediately visible
      const homeLink = document.querySelector('.mentor-main-nav a[data-mentor-page="home"]');
      const singleHost = document.getElementById('mentorSinglePageHost');
      if (singleHost && !singleHost.hidden && homeLink) {
        homeLink.click();
      }

      setWidgets((prev) => {
        const filtered = prev.filter((id) => id !== widgetId);
        return [widgetId, ...filtered];
      });
    };

    window.addEventListener('menty:mentor-drop-widget', onDropWidget);
    return () => window.removeEventListener('menty:mentor-drop-widget', onDropWidget);
  }, []);

  const removeWidget = useCallback((widgetId) => {
    const label = WIDGET_META[widgetId]?.title || 'Widget';
    let prevIndex = 0;
    setWidgets((prev) => {
      prevIndex = Math.max(0, prev.indexOf(widgetId));
      return prev.filter((id) => id !== widgetId);
    });
    showUndoToast(`Removed ${label} widget`, () => {
      setWidgets((prev) => {
        if (prev.includes(widgetId)) return prev;
        const next = [...prev];
        next.splice(Math.min(prevIndex, next.length), 0, widgetId);
        return next;
      });
    });
  }, []);

  const moveWidget = useCallback((widgetId, dir) => {
    setWidgets((prev) => {
      const idx = prev.indexOf(widgetId);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  }, []);

  const openFullTarget = useCallback((widgetId) => {
    if (widgetId === 'mentor-copilot') {
      openAssistantWithPrompt('');
      return;
    }
    const sel = WIDGET_META[widgetId]?.navSelector;
    const el = sel ? document.querySelector(sel) : null;
    if (el) el.click();
  }, []);

  const removeStudentCopilot = useCallback(() => {
    setStudentCopilotOpen(false);
    showUndoToast('Removed Menty Co-Pilot widget', () => {
      setStudentCopilotOpen(true);
    });
  }, []);

  const renderCardBody = (id) => {
    switch (id) {
      case 'mentor-copilot':
        return (
          <div className="mmw-copilot-body">
            <div className="mmw-copilot-eye-stage" title="Poke me!">
              <EyeTracker
                size={72}
                shape="Cube"
                eyes="Slant"
                eyeScale={1.25}
                follow={76}
                bounce={34}
                within=".mmw-card--copilot"
              />
            </div>
            <div className="mmw-copilot-content">
              <p className="mmw-copilot-caption">
                Grounded in your live mentee attendance, notes, and sync history.
              </p>
              <div className="mmw-copilot-chips">
                <button
                  type="button"
                  className="mmw-chip"
                  onClick={() => openAssistantWithPrompt('Summarize which students need urgent attention today.')}
                >
                  At-risk mentees
                </button>
                <button
                  type="button"
                  className="mmw-chip"
                  onClick={() => openAssistantWithPrompt('Prepare a 1-on-1 meeting agenda for Meera Nair.')}
                >
                  Meeting agenda
                </button>
                <button
                  type="button"
                  className="mmw-chip"
                  onClick={() => openAssistantWithPrompt('Draft a supportive attendance follow-up message.')}
                >
                  Follow-up draft
                </button>
              </div>
              <button
                type="button"
                className="mmw-primary-cta"
                onClick={() => openAssistantWithPrompt('')}
              >
                <span>Start conversation</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        );

      case 'mentor-students':
        return (
          <div className="mmw-list-body">
            <div className="mmw-kpi-strip">
              <div><strong>32</strong><span>Assigned</span></div>
              <div><strong className="is-danger">2</strong><span>Needs Action</span></div>
              <div><strong>30</strong><span>Followed Up</span></div>
            </div>
            <div className="mmw-rows">
              <div className="mmw-row">
                <span>Meera Nair · BCA Sem 4</span>
                <strong className="is-danger">62%</strong>
              </div>
              <div className="mmw-row">
                <span>Aakash Verma · BCA Sem 4</span>
                <strong className="is-danger">71%</strong>
              </div>
              <div className="mmw-row">
                <span>Sara Khan · CSE Sem 6</span>
                <strong>88%</strong>
              </div>
            </div>
          </div>
        );

      case 'mentor-meetings':
        return (
          <div className="mmw-list-body">
            <div className="mmw-rows">
              <div className="mmw-row">
                <span><CalendarClock size={13} aria-hidden="true" /> Sara Khan · Career 1-on-1</span>
                <strong>11:30 AM</strong>
              </div>
              <div className="mmw-row">
                <span><CalendarClock size={13} aria-hidden="true" /> Meera Nair · Form 4B Review</span>
                <strong>2:00 PM</strong>
              </div>
              <div className="mmw-row">
                <span><CalendarClock size={13} aria-hidden="true" /> Rohan Shah · Lab Check-in</span>
                <strong>4:15 PM</strong>
              </div>
            </div>
          </div>
        );

      case 'mentor-calendar':
        return (
          <div className="mmw-list-body">
            <div className="mmw-kpi-strip">
              <div><strong>3</strong><span>Today’s Syncs</span></div>
              <div><strong>2</strong><span>Open Slots</span></div>
              <div><strong>IST</strong><span>UTC+05:30</span></div>
            </div>
            <p className="mmw-sub-note">
              Timetable conflict protection active — sessions auto-avoid live student lectures.
            </p>
          </div>
        );

      case 'mentor-insights':
        return (
          <div className="mmw-list-body">
            <div className="mmw-kpi-strip">
              <div><strong>85%</strong><span>Cohort Avg</span></div>
              <div><strong className="is-ochre">75%</strong><span>Min Cutoff</span></div>
              <div><strong>94%</strong><span>Follow-up</span></div>
            </div>
            <p className="mmw-sub-note">
              <TrendingUp size={13} aria-hidden="true" /> 28 of 32 mentees currently meet exam eligibility.
            </p>
          </div>
        );

      case 'mentor-messages':
        return (
          <div className="mmw-list-body">
            <div className="mmw-rows">
              <div className="mmw-row">
                <span><MessageSquare size={13} aria-hidden="true" /> Meera Nair · Medical Form 4B</span>
                <strong className="is-ochre">New</strong>
              </div>
              <div className="mmw-row">
                <span><MessageSquare size={13} aria-hidden="true" /> Sara Khan · Confirmed 11:30 sync</span>
                <span>2h ago</span>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <>
      {mountEl && widgets.length > 0 && createPortal(
        <section className="mmw-grid" aria-label="Pinned mentor workspace widgets">
          {widgets.map((id) => {
            const meta = WIDGET_META[id];
            if (!meta) return null;
            const isCopilot = id === 'mentor-copilot';
            return (
              <FreeformDockCard
                key={id}
                widgetId={id}
                className={`mmw-card ${isCopilot ? 'mmw-card--copilot' : ''}`}
                ariaLabel={`${meta.title} widget`}
                removeLabel={`Remove ${meta.title} widget`}
                isEditing={isEditing}
                geom={geomMap[id]}
                onUpdateGeom={updateGeom}
                onBringToFront={bringToFront}
                onRemove={() => removeWidget(id)}
              >
                <header className="mmw-card-head">
                  <div className="mmw-card-title">
                    <span className="mmw-kicker">{meta.kicker}</span>
                    <h3>{meta.title}</h3>
                  </div>
                </header>

                {renderCardBody(id)}
              </FreeformDockCard>
            );
          })}
        </section>,
        mountEl
      )}

      {studentMountEl && studentCopilotOpen && createPortal(
        <FreeformDockCard
          widgetId="student-copilot"
          className="mmw-card mmw-card--copilot mmw-card--student-copilot"
          ariaLabel="Menty Co-Pilot widget"
          removeLabel="Remove Menty Co-Pilot widget"
          isEditing={isEditing}
          geom={geomMap['student-copilot']}
          onUpdateGeom={updateGeom}
          onBringToFront={bringToFront}
          onRemove={removeStudentCopilot}
        >
          <header className="mmw-card-head">
            <div className="mmw-card-title">
              <span className="mmw-kicker">MENTY CO-PILOT</span>
              <h3>Study &amp; Attendance Co-Pilot</h3>
            </div>
          </header>

          <div className="mmw-copilot-body">
            <div className="mmw-copilot-eye-stage" title="Poke me!">
              <EyeTracker
                size={72}
                shape="Cube"
                eyes="Slant"
                eyeScale={1.25}
                follow={76}
                bounce={34}
                within=".mmw-card--student-copilot"
              />
            </div>
            <div className="mmw-copilot-content">
              <p className="mmw-copilot-caption">
                Ask about attendance recovery, subjects, upcoming exams, or Form 4B.
              </p>
              <div className="mmw-copilot-chips">
                <button
                  type="button"
                  className="mmw-chip"
                  onClick={() => openAssistantWithPrompt('How many consecutive classes do I need to reach 75% attendance?')}
                >
                  Attendance recovery
                </button>
                <button
                  type="button"
                  className="mmw-chip"
                  onClick={() => openAssistantWithPrompt('Which subject is pulling my attendance down the most?')}
                >
                  Weakest subject
                </button>
                <button
                  type="button"
                  className="mmw-chip"
                  onClick={() => openAssistantWithPrompt('Build a focused 7-day study plan for my upcoming exams.')}
                >
                  Study plan
                </button>
              </div>
              <button
                type="button"
                className="mmw-primary-cta"
                onClick={() => openAssistantWithPrompt('')}
              >
                <span>Start conversation</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </FreeformDockCard>,
        studentMountEl
      )}
    </>
  );
}
