'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  Check,
  FolderKanban,
  LayoutGrid,
  NotebookPen,
  Pin,
  Plus,
  SquareCheck
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  computeProjectProgress,
  computeTaskStats,
  useStudentProductivity
} from '../../hooks/useStudentProductivity.js';
import { showUndoToast } from '../../utils/undoToast.js';
import {
  DOUBLE_TAP_MS,
  HOLD_MOVE_TOLERANCE_PX,
  HOLD_PRIME_MS,
  HOLD_TO_EDIT_MS,
  isInteractiveWidgetTarget,
  useWidgetEditMode
} from '../../hooks/useWidgetEditMode.js';
import {
  RemoveBadge,
  ResizeArcHandle,
  UpcomingPrioritiesWidget
} from '../widgets/index.js';
import ForestFocusGame from '../focus/ForestFocusGame.jsx';
import AppleMusicFocusWidget from './AppleMusicFocusWidget.jsx';
import MentyCopilotCard from './MentyCopilotCard.jsx';
import { rubberBand } from '../widgets/resizePhysics.js';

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

const SPRING_LAYOUT = { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 };

const VALID_WIDGET_TYPES = new Set([
  'project',
  'task',
  'note',
  'calendar',
  'forest',
  'music',
  'priorities',
  'copilot'
]);

const WIDGET_PAGE_ROUTES = {
  project: '/student/projects',
  task: '/student/tasks',
  note: '/student/notes',
  calendar: '/student/calendar'
};

const CAT_BAR_COLORS = {
  Labs: '#55B99B',
  Exams: '#D97962',
  Deadlines: '#D8AD60',
  Study: '#353432'
};

function ProjectWidgetTile({ projects, size, onOpenProject, onOpenAll }) {
  const hero = projects[0];
  const heroPct = hero ? computeProjectProgress(hero) : 0;
  const heroSubs = hero?.subtasks || [];
  const heroDone = heroSubs.filter((s) => s.completed).length;

  if (!hero) {
    return (
      <div className="aw-content aw-empty">
        <span className="aw-eyebrow">PROJECTS</span>
        <strong className="aw-empty-title">No active projects yet</strong>
        <button type="button" className="aw-pill-btn" onClick={onOpenAll}>
          <Plus size={12} /> Create Project
        </button>
      </div>
    );
  }

  if (size === 'sm') {
    return (
      <button
        type="button"
        className="aw-content aw-tap-area"
        onClick={() => onOpenProject(hero.id)}
      >
        <div className="aw-top-meta">
          <span className="aw-eyebrow">
            <FolderKanban size={11} /> UP NEXT
          </span>
          <ArrowUpRight size={14} className="aw-subtle-icon" />
        </div>
        <div className="aw-hero-stat">{heroPct}%</div>
        <div className="aw-sm-foot">
          <strong className="aw-line-clamp-1">{hero.title}</strong>
          <div className="aw-milestone-dots" aria-hidden="true">
            {heroSubs.slice(0, 6).map((s) => (
              <span key={s.id} className={`aw-dot ${s.completed ? 'is-filled' : ''}`} />
            ))}
          </div>
        </div>
      </button>
    );
  }

  if (size === 'md') {
    return (
      <div className="aw-content aw-split-md">
        <div className="aw-split-left">
          <span className="aw-eyebrow">
            <FolderKanban size={11} /> PROJECTS · {hero.status || 'Active'}
          </span>
          <button
            type="button"
            className="aw-title-link"
            onClick={() => onOpenProject(hero.id)}
          >
            <strong>{hero.title}</strong>
          </button>
          <div className="aw-meta-row">
            <div className="aw-milestone-dots" title={`${heroDone} of ${heroSubs.length} steps`}>
              {heroSubs.slice(0, 6).map((s) => (
                <span key={s.id} className={`aw-dot ${s.completed ? 'is-filled' : ''}`} />
              ))}
            </div>
            <span className="aw-sub-copy">
              {heroDone}/{heroSubs.length} steps
            </span>
          </div>
          <button type="button" className="aw-pill-btn" onClick={onOpenAll}>
            Open Projects <ArrowUpRight size={12} />
          </button>
        </div>

        <button
          type="button"
          className="aw-split-right aw-tap-area"
          onClick={() => onOpenProject(hero.id)}
          aria-label={`Open ${hero.title} (${heroPct}%)`}
        >
          <span className="aw-big-pct">{heroPct}%</span>
          <div className="aw-bar-track">
            <div className="aw-bar-fill" style={{ width: `${heroPct}%` }} />
          </div>
        </button>
      </div>
    );
  }

  // LG (2×2) — Option A: Editorial Spotlight + Other Projects (zero duplication)
  const nextStep = heroSubs.find((s) => !s.completed);
  const otherProjects = projects.slice(1, 4);

  return (
    <div className="aw-content aw-proj-lg">
      <div className="aw-proj-topbar">
        <h2 className="aw-eyebrow">
          <FolderKanban size={12} /> PROJECTS
        </h2>
        <button type="button" className="aw-pill-btn aw-proj-all-btn" onClick={onOpenAll}>
          All Projects <ArrowUpRight size={12} />
        </button>
      </div>

      <button
        type="button"
        className="aw-proj-spotlight"
        onClick={() => onOpenProject(hero.id)}
      >
        <div className="aw-proj-spotlight-head">
          <div className="aw-proj-spotlight-text">
            <strong className="aw-proj-title">{hero.title}</strong>
            <span className="aw-proj-meta">
              {hero.category || hero.status || 'Active'} · {heroDone} of {heroSubs.length} steps
            </span>
          </div>
          <span className="aw-proj-pct">{heroPct}%</span>
        </div>

        <div className="aw-proj-segments" aria-label={`${heroDone} of ${heroSubs.length} milestones complete`}>
          {heroSubs.slice(0, 6).map((s) => (
            <span
              key={s.id}
              className={`aw-proj-seg ${s.completed ? 'is-done' : ''}`}
            />
          ))}
        </div>

        {nextStep && (
          <div className="aw-proj-next">
            <span className="aw-proj-next-kicker">Next:</span>
            <span className="aw-proj-next-text">{nextStep.title}</span>
          </div>
        )}
      </button>

      {otherProjects.length > 0 && (
        <div className="aw-proj-others">
          <span className="aw-proj-others-label">UP NEXT</span>
          <div className="aw-proj-others-list">
            {otherProjects.map((proj) => {
              const pct = computeProjectProgress(proj);
              const subs = proj.subtasks || [];
              const done = subs.filter((s) => s.completed).length;
              return (
                <button
                  key={proj.id}
                  type="button"
                  className="aw-list-row"
                  onClick={() => onOpenProject(proj.id)}
                >
                  <div className="aw-list-row-text">
                    <strong>{proj.title}</strong>
                    <span>
                      {proj.category || proj.status || 'Project'} · {done}/{subs.length} steps
                    </span>
                  </div>
                  <div className="aw-list-row-metric">
                    <span>{pct}%</span>
                    <div className="aw-mini-track">
                      <div className="aw-mini-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function TaskWidgetTile({
  subjectTasks,
  size,
  onToggleSubtask,
  onAddSubjectTask,
  onOpenAll
}) {
  const [adding, setAdding] = useState(false);
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');

  const flatSteps = useMemo(() => {
    const list = [];
    subjectTasks.forEach((task) => {
      (task.subtasks || []).forEach((step) => {
        list.push({
          taskId: task.id,
          subject: task.subject,
          stepId: step.id,
          title: step.title,
          completed: Boolean(step.completed)
        });
      });
    });
    return list;
  }, [subjectTasks]);

  const remaining = flatSteps.filter((s) => !s.completed).length;
  const total = flatSteps.length;
  const donePct = total > 0 ? Math.round(((total - remaining) / total) * 100) : 0;

  // Ring geometry for SM
  const r = 18;
  const circ = 2 * Math.PI * r;
  const offset = circ - (donePct / 100) * circ;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddSubjectTask({
      subject: subject.trim() || 'General',
      title: title.trim(),
      priority: 'Medium',
      steps: [title.trim()]
    });
    setSubject('');
    setTitle('');
    setAdding(false);
  };

  if (size === 'sm') {
    return (
      <button type="button" className="aw-content aw-tap-area" onClick={onOpenAll}>
        <div className="aw-top-meta">
          <span className="aw-eyebrow">
            <SquareCheck size={11} /> TASKS
          </span>
          <svg width="42" height="42" viewBox="0 0 42 42" className="aw-ring">
            <circle cx="21" cy="21" r={r} fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="4" />
            <circle
              cx="21"
              cy="21"
              r={r}
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              transform="rotate(-90 21 21)"
            />
          </svg>
        </div>
        <div className="aw-hero-stat">{remaining}</div>
        <span className="aw-sub-copy strong">
          {remaining === 1 ? 'task left today' : 'tasks left today'}
        </span>
      </button>
    );
  }

  if (size === 'md') {
    const visibleSteps = flatSteps.slice(0, 3);
    return (
      <div className="aw-content aw-split-tasks">
        <button type="button" className="aw-task-counter aw-tap-area" onClick={onOpenAll}>
          <span className="aw-eyebrow">
            <SquareCheck size={11} /> TASKS
          </span>
          <div className="aw-hero-stat">{remaining}</div>
          <span className="aw-sub-copy strong">left today</span>
        </button>

        <div className="aw-check-list">
          {visibleSteps.map((s) => (
            <button
              key={`${s.taskId}-${s.stepId}`}
              type="button"
              className={`aw-check-row ${s.completed ? 'is-done' : ''}`}
              onClick={() => onToggleSubtask(s.taskId, s.stepId)}
            >
              <span className="aw-check-circle">
                {s.completed && <Check size={11} strokeWidth={3} />}
              </span>
              <span className="aw-check-label">{s.title}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // LG (2×2)
  return (
    <div className="aw-content aw-lg-stack">
      <div className="aw-lg-head">
        <div>
          <span className="aw-eyebrow">
            <SquareCheck size={11} /> SUBJECT TASKS
          </span>
          <div className="aw-inline-stat">
            <strong>{remaining}</strong>
            <span>left · {donePct}% done</span>
          </div>
        </div>
        <button type="button" className="aw-pill-btn" onClick={() => setAdding((v) => !v)}>
          <Plus size={12} /> {adding ? 'Close' : 'Quick Add'}
        </button>
      </div>

      {adding && (
        <form className="aw-quick-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Subject (e.g. DBMS)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <input
            type="text"
            placeholder="New task step..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <button type="submit" className="aw-pill-btn solid">Add</button>
        </form>
      )}

      <div className="aw-check-list lg">
        {flatSteps.slice(0, 6).map((s) => (
          <button
            key={`${s.taskId}-${s.stepId}`}
            type="button"
            className={`aw-check-row ${s.completed ? 'is-done' : ''}`}
            onClick={() => onToggleSubtask(s.taskId, s.stepId)}
          >
            <span className="aw-check-circle">
              {s.completed && <Check size={11} strokeWidth={3} />}
            </span>
            <span className="aw-check-label">{s.title}</span>
            <small className="aw-step-sub">{s.subject.split('(')[0].trim()}</small>
          </button>
        ))}
      </div>

      <div className="aw-foot-bar">
        <span className="aw-sub-copy">
          {subjectTasks.length} tracks · {subjectTasks.filter((t) => computeTaskStats(t).status === 'Completed').length} completed
        </span>
        <button type="button" className="aw-pill-btn" onClick={onOpenAll}>
          Open Tasks <ArrowUpRight size={12} />
        </button>
      </div>
    </div>
  );
}

function NoteWidgetTile({ notes, size, onOpenNotes }) {
  const latest = notes[0];
  const pinnedCount = notes.filter((n) => n.pinned).length;

  if (size === 'sm') {
    return (
      <button type="button" className="aw-content aw-tap-area" onClick={onOpenNotes}>
        <div className="aw-top-meta">
          <span className="aw-eyebrow">
            <NotebookPen size={11} /> NOTES
          </span>
          <span className="aw-count-chip">{notes.length}</span>
        </div>
        <div className="aw-sm-note-body">
          <strong className="aw-line-clamp-2">{latest?.title || 'Untitled Note'}</strong>
        </div>
        <span className="aw-pill-btn mini">
          <Plus size={11} /> New
        </span>
      </button>
    );
  }

  if (size === 'md') {
    return (
      <div className="aw-content aw-note-md">
        <div className="aw-top-meta">
          <div className="aw-title-chip-row">
            <span className="aw-eyebrow">
              <NotebookPen size={11} /> NOTES
            </span>
            <span className="aw-count-chip">{notes.length}</span>
          </div>
          <button type="button" className="aw-pill-btn mini" onClick={onOpenNotes}>
            <Plus size={11} /> New
          </button>
        </div>

        <button type="button" className="aw-note-hero aw-tap-area" onClick={onOpenNotes}>
          <div className="aw-note-title-line">
            {latest?.pinned && <Pin size={12} />}
            <strong>{latest?.title || 'Start writing a note'}</strong>
          </div>
          <p className="aw-note-preview">
            {latest?.body || 'Capture lecture takeaways, links, and formulas in one place.'}
          </p>
        </button>
      </div>
    );
  }

  // LG (2×2)
  return (
    <div className="aw-content aw-lg-stack">
      <div className="aw-lg-head">
        <div className="aw-title-chip-row">
          <span className="aw-eyebrow">
            <NotebookPen size={11} /> QUICK NOTES
          </span>
          <span className="aw-count-chip">{notes.length}</span>
        </div>
        <button type="button" className="aw-pill-btn" onClick={onOpenNotes}>
          <Plus size={12} /> New Note
        </button>
      </div>

      <div className="aw-list-stack">
        {notes.slice(0, 4).map((note) => (
          <button key={note.id} type="button" className="aw-list-row" onClick={onOpenNotes}>
            <div className="aw-list-row-text">
              <strong className="aw-note-title-line">
                {note.pinned && <Pin size={11} />}
                <span>{note.title}</span>
              </strong>
              <span className="aw-line-clamp-1">{note.body || 'Empty note...'}</span>
            </div>
            <ArrowUpRight size={13} className="aw-subtle-icon" />
          </button>
        ))}
      </div>

      <div className="aw-foot-bar">
        <span className="aw-sub-copy">{pinnedCount} pinned</span>
        <button type="button" className="aw-pill-btn" onClick={onOpenNotes}>
          Open Notes <ArrowUpRight size={12} />
        </button>
      </div>
    </div>
  );
}

function CalendarWidgetTile({ calendarEvents, size, onOpenCalendar }) {
  const todayDay = 19;
  const weekdayLabel = 'SAT';
  const monthLabel = 'DEC';

  const upcoming = useMemo(() => {
    return [...calendarEvents].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [calendarEvents]);

  const eventDaySet = useMemo(() => {
    const map = {};
    calendarEvents.forEach((ev) => {
      const parts = String(ev.date || '').split('-');
      if (parts[0] === '2026' && parts[1] === '12') {
        const d = Number(parts[2]);
        if (!map[d]) map[d] = ev.category;
      }
    });
    return map;
  }, [calendarEvents]);

  // Mini dot-grid for December 2026 (starts Tuesday => 1 offset Mon-first)
  const monthCells = useMemo(() => {
    const cells = [{ key: 'pad-0', day: null }];
    for (let d = 1; d <= 31; d += 1) {
      cells.push({ key: `d-${d}`, day: d, cat: eventDaySet[d] });
    }
    return cells;
  }, [eventDaySet]);

  if (size === 'sm') {
    const nextEv = upcoming[0];
    return (
      <button type="button" className="aw-content aw-tap-area" onClick={onOpenCalendar}>
        <div className="aw-top-meta">
          <span className="aw-eyebrow aw-coral-text">{weekdayLabel} · {monthLabel}</span>
          <Calendar size={13} className="aw-subtle-icon" />
        </div>
        <div className="aw-hero-stat">{todayDay}</div>
        <span className="aw-sub-copy strong aw-line-clamp-1">
          {nextEv ? `${nextEv.title}` : 'No events'}
        </span>
      </button>
    );
  }

  if (size === 'md') {
    return (
      <div className="aw-content aw-cal-split">
        <button type="button" className="aw-cal-date-col aw-tap-area" onClick={onOpenCalendar}>
          <span className="aw-eyebrow aw-coral-text">{weekdayLabel}</span>
          <div className="aw-hero-stat">{todayDay}</div>
          <span className="aw-sub-copy">{monthLabel} 2026</span>
        </button>

        <div className="aw-cal-events-col">
          {upcoming.slice(0, 2).map((ev) => (
            <button
              key={ev.id}
              type="button"
              className="aw-cal-ev-row"
              onClick={onOpenCalendar}
            >
              <span
                className="aw-cal-bar"
                style={{ background: CAT_BAR_COLORS[ev.category] || '#D97962' }}
              />
              <div className="aw-cal-ev-text">
                <strong>{ev.title}</strong>
                <span>{ev.date.slice(5)} · {ev.time}</span>
              </div>
            </button>
          ))}
          <button type="button" className="aw-pill-btn mini" onClick={onOpenCalendar}>
            Open Calendar <ArrowUpRight size={11} />
          </button>
        </div>
      </div>
    );
  }

  // LG (2×2)
  return (
    <div className="aw-content aw-lg-stack">
      <div className="aw-lg-head">
        <div className="aw-cal-lg-date">
          <span className="aw-hero-stat sm">{todayDay}</span>
          <div>
            <span className="aw-eyebrow aw-coral-text">{weekdayLabel}</span>
            <span className="aw-sub-copy block">December 2026</span>
          </div>
        </div>
        <button type="button" className="aw-pill-btn" onClick={onOpenCalendar}>
          <Plus size={12} /> Full Calendar
        </button>
      </div>

      <div className="aw-dot-cal" aria-label="December 2026 mini calendar">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={`dow-${i}`} className="aw-dot-cal-head">{d}</span>
        ))}
        {monthCells.map((cell) => {
          if (!cell.day) return <span key={cell.key} />;
          const isToday = cell.day === todayDay;
          return (
            <span
              key={cell.key}
              className={`aw-dot-cal-cell ${isToday ? 'is-today' : ''} ${cell.cat ? 'has-event' : ''}`}
              title={cell.cat ? `${cell.cat} on Dec ${cell.day}` : `Dec ${cell.day}`}
            >
              {cell.day}
              {cell.cat && (
                <i
                  className="aw-cal-cell-dot"
                  style={{ background: CAT_BAR_COLORS[cell.cat] || '#D97962' }}
                />
              )}
            </span>
          );
        })}
      </div>

      <div className="aw-cal-events-col lg">
        {upcoming.slice(0, 2).map((ev) => (
          <button key={ev.id} type="button" className="aw-cal-ev-row" onClick={onOpenCalendar}>
            <span
              className="aw-cal-bar"
              style={{ background: CAT_BAR_COLORS[ev.category] || '#D97962' }}
            />
            <div className="aw-cal-ev-text">
              <strong>{ev.title}</strong>
              <span>{ev.date.slice(5)} · {ev.time}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function WidgetGridContent({ target, title }) {
  const navigate = useNavigate();
  const {
    projects,
    subjectTasks,
    notes,
    calendarEvents,
    workspaceWidgets,
    productivityWidgets,
    addWidget,
    moveWidget,
    bringWidgetToFront,
    resetWidgetLayout,
    cycleWidgetSize,
    setWidgetSize,
    setWidgetDimensions,
    clearWidgetDimensions,
    reorderWidgets,
    removeWidget,
    restoreWidget,
    toggleSubjectSubtask,
    addSubjectTask
  } = useStudentProductivity();
  const { isEditing, setEditing, toggleEditing } = useWidgetEditMode();

  const canvasRef = useRef(null);
  const dragStateRef = useRef(null);
  const holdRef = useRef({
    timer: null,
    primeTimer: null,
    pointerId: null,
    widgetId: null,
    el: null,
    startX: 0,
    startY: 0,
    lastTouchTapAt: 0,
    lastTouchTapX: 0,
    lastTouchTapY: 0,
    lastToggleAt: 0,
    wasDragged: false
  });
  const pendingNavTimerRef = useRef(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [globalDragActive, setGlobalDragActive] = useState(false);
  const [draggedWidgetId, setDraggedWidgetId] = useState(null);
  const [resizePreview, setResizePreview] = useState(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth > 900
  );

  useEffect(() => {
    const onReset = () => clearWidgetDimensions(target);
    window.addEventListener('menty:reset-overview-layout', onReset);
    return () => window.removeEventListener('menty:reset-overview-layout', onReset);
  }, [clearWidgetDimensions, target]);

  const clearPendingNav = () => {
    if (pendingNavTimerRef.current) {
      clearTimeout(pendingNavTimerRef.current);
      pendingNavTimerRef.current = null;
    }
  };

  const clearHoldTimers = () => {
    const h = holdRef.current;
    if (h.primeTimer) {
      clearTimeout(h.primeTimer);
      h.primeTimer = null;
    }
    if (h.timer) {
      clearTimeout(h.timer);
      h.timer = null;
    }
    h.el?.classList.remove('is-hold-priming');
    h.pointerId = null;
    h.widgetId = null;
    h.el = null;
  };

  useEffect(
    () => () => {
      clearHoldTimers();
      clearPendingNav();
    },
    []
  );

  const startHoldGesture = (e, widgetId) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (isInteractiveWidgetTarget(e.target)) return;
    clearPendingNav();
    clearHoldTimers();
    const el = e.currentTarget;
    const h = holdRef.current;
    h.pointerId = e.pointerId;
    h.widgetId = widgetId;
    h.el = el;
    h.startX = e.clientX;
    h.startY = e.clientY;
    h.wasDragged = false;

    h.primeTimer = setTimeout(() => {
      h.el?.classList.add('is-hold-priming');
    }, HOLD_PRIME_MS);

    h.timer = setTimeout(() => {
      const heldWidgetId = h.widgetId;
      const heldEl = h.el;
      const heldPointerId = h.pointerId;
      clearHoldTimers();
      // Cancel any pending freeform drag lift cleanly so the card stays in place
      if (dragStateRef.current?.id === heldWidgetId) {
        const st = dragStateRef.current;
        dragStateRef.current = null;
        setDraggedWidgetId(null);
        st.el.style.transform = '';
        st.el.style.transition = '';
        st.el.style.willChange = '';
        try {
          st.el.releasePointerCapture?.(heldPointerId);
        } catch {
          // Ignore release errors
        }
      }
      if (heldEl) heldEl.dataset.awJustToggled = String(Date.now());
      h.lastToggleAt = Date.now();
      try {
        navigator.vibrate?.(12);
      } catch {
        // Ignore haptics unsupported
      }
      toggleEditing();
    }, HOLD_TO_EDIT_MS);
  };

  const trackHoldMove = (e) => {
    const h = holdRef.current;
    if (h.pointerId === null || e.pointerId !== h.pointerId) return;
    if (Math.hypot(e.clientX - h.startX, e.clientY - h.startY) > HOLD_MOVE_TOLERANCE_PX) {
      h.wasDragged = true;
      clearHoldTimers();
    }
  };

  const endHoldGesture = (e) => {
    const h = holdRef.current;
    if (h.pointerId === null || e.pointerId !== h.pointerId) return;
    const wasTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    const moved = Math.hypot(e.clientX - h.startX, e.clientY - h.startY);
    if (moved > HOLD_MOVE_TOLERANCE_PX) {
      h.wasDragged = true;
    }
    const el = e.currentTarget;
    clearHoldTimers();

    if (wasTouch && moved <= HOLD_MOVE_TOLERANCE_PX && !isInteractiveWidgetTarget(e.target)) {
      const now = e.timeStamp || 0;
      const dt = now - h.lastTouchTapAt;
      const tapDist = Math.hypot(e.clientX - h.lastTouchTapX, e.clientY - h.lastTouchTapY);
      if (dt > 0 && dt < DOUBLE_TAP_MS && tapDist < 28) {
        clearPendingNav();
        h.lastTouchTapAt = 0;
        h.lastToggleAt = now;
        el.dataset.awJustToggled = String(now);
        try {
          navigator.vibrate?.(12);
        } catch {
          // Ignore haptics unsupported
        }
        toggleEditing();
      } else {
        h.lastTouchTapAt = now;
        h.lastTouchTapX = e.clientX;
        h.lastTouchTapY = e.clientY;
      }
    }
  };

  const handleWidgetDoubleClick = (e) => {
    clearPendingNav();
    if (isInteractiveWidgetTarget(e.target)) return;
    const now = e.timeStamp || 0;
    if (now > 0 && now - holdRef.current.lastToggleAt < 380) return;
    e.preventDefault();
    window.getSelection?.()?.removeAllRanges?.();
    holdRef.current.lastToggleAt = now;
    try {
      navigator.vibrate?.(12);
    } catch {
      // Ignore haptics unsupported
    }
    toggleEditing();
  };

  const handleWidgetClick = (e, widget) => {
    if (isEditing) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (isInteractiveWidgetTarget(e.target)) return;

    const h = holdRef.current;
    if (h.wasDragged) {
      h.wasDragged = false;
      return;
    }

    const nowTs = e.timeStamp || 0;
    if (
      (nowTs > 0 && Math.abs(nowTs - h.lastToggleAt) < 400) ||
      Date.now() - h.lastToggleAt < 400
    ) {
      return;
    }

    if (e.detail >= 2) {
      clearPendingNav();
      return;
    }

    const route = WIDGET_PAGE_ROUTES[widget.type];
    if (!route) return;

    clearPendingNav();
    pendingNavTimerRef.current = window.setTimeout(() => {
      pendingNavTimerRef.current = null;
      navigate(route);
    }, 230);
  };

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth > 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onStart = () => setGlobalDragActive(true);
    const onEnd = () => {
      setGlobalDragActive(false);
      setIsDraggingOver(false);
    };
    window.addEventListener('menty:widget-drag-start', onStart);
    window.addEventListener('menty:widget-drag-end', onEnd);
    return () => {
      window.removeEventListener('menty:widget-drag-start', onStart);
      window.removeEventListener('menty:widget-drag-end', onEnd);
    };
  }, []);

  const isFreeform = target === 'productivity' && isDesktop;
  const isUnifiedOverview = target === 'workspace';
  const rawWidgets = target === 'workspace' ? workspaceWidgets : productivityWidgets;
  const widgets = rawWidgets.filter((w) => w && VALID_WIDGET_TYPES.has(w.type));

  // When mounted on Student Overview, the entire #hubPanelHome acts as the drop workspace
  useEffect(() => {
    if (!isUnifiedOverview) return undefined;
    const panel = document.getElementById('hubPanelHome');
    if (!panel) return undefined;

    const onPanelDragOver = (e) => {
      const types = Array.from(e.dataTransfer?.types || []);
      if (
        types.includes('application/menty-widget') ||
        types.includes('text/plain') ||
        globalDragActive
      ) {
        e.preventDefault();
        panel.classList.add('is-overview-drop-over');
      }
    };

    const onPanelDragLeave = (e) => {
      if (!panel.contains(e.relatedTarget)) {
        panel.classList.remove('is-overview-drop-over');
      }
    };

    const onPanelDrop = (e) => {
      const type =
        e.dataTransfer?.getData('application/menty-widget') ||
        e.dataTransfer?.getData('text/plain');
      panel.classList.remove('is-overview-drop-over');
      if (['project', 'task', 'note', 'calendar', 'forest', 'music', 'priorities', 'copilot'].includes(type)) {
        e.preventDefault();
        setIsDraggingOver(false);
        setGlobalDragActive(false);
        addWidget('workspace', type, type === 'forest' ? 'lg' : 'md');
        window.dispatchEvent(new CustomEvent('menty:widget-dropped', { detail: { type } }));
      }
    };

    const onDropStudentCopilot = () => {
      const homeLink = document.querySelector('.student-main-nav a[data-route="/student"]');
      const homePanel = document.getElementById('hubPanelHome');
      if (homePanel && !homePanel.classList.contains('active') && homeLink) {
        homeLink.click();
      }
      addWidget('workspace', 'copilot', 'md');
    };

    panel.addEventListener('dragover', onPanelDragOver);
    panel.addEventListener('dragleave', onPanelDragLeave);
    panel.addEventListener('drop', onPanelDrop);
    window.addEventListener('menty:student-drop-copilot', onDropStudentCopilot);
    return () => {
      panel.classList.remove('is-overview-drop-over');
      panel.removeEventListener('dragover', onPanelDragOver);
      panel.removeEventListener('dragleave', onPanelDragLeave);
      panel.removeEventListener('drop', onPanelDrop);
      window.removeEventListener('menty:student-drop-copilot', onDropStudentCopilot);
    };
  }, [isUnifiedOverview, globalDragActive, addWidget]);

  const handleDropZone = (e) => {
    e.preventDefault();
    setIsDraggingOver(false);
    setGlobalDragActive(false);
    const type =
      e.dataTransfer.getData('application/menty-widget') ||
      e.dataTransfer.getData('text/plain');
    if (['project', 'task', 'note', 'calendar', 'forest', 'music', 'priorities', 'copilot'].includes(type)) {
      const defSize = type === 'forest' ? 'lg' : 'md';
      if (isFreeform && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const maxX = Math.max(0, rect.width - 420);
        const maxY = Math.max(0, rect.height - 182);
        const dropX = Math.round(Math.max(0, Math.min(maxX, e.clientX - rect.left - 180)));
        const dropY = Math.round(Math.max(0, Math.min(maxY, e.clientY - rect.top - 60)));
        addWidget(target, type, defSize, { x: dropX, y: dropY });
      } else {
        addWidget(target, type, defSize);
      }
    }
  };

  const handleFreeformPointerDown = (e, widget, idx) => {
    if (!isFreeform) return;
    if (e.button !== 0) return;
    if (e.target.closest('button, input, textarea, select, a, .aw-resize-arc, .aw-remove-badge')) return;
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    e.preventDefault();
    const el = e.currentTarget;
    bringWidgetToFront(target, widget.id);
    const canvasRect = canvasEl.getBoundingClientRect();
    const fallbackX = (idx % 2) * 448 + 16;
    const fallbackY = Math.floor(idx / 2) * 208 + 16;
    const startX = typeof widget.x === 'number' ? widget.x : fallbackX;
    const startY = typeof widget.y === 'number' ? widget.y : fallbackY;
    const cardW = el.offsetWidth || 420;
    const cardH = el.offsetHeight || 182;

    dragStateRef.current = {
      id: widget.id,
      pointerId: e.pointerId,
      el,
      startX,
      startY,
      liveX: startX,
      liveY: startY,
      clampedX: startX,
      clampedY: startY,
      cardW,
      cardH,
      maxX: Math.max(0, canvasRect.width - cardW),
      maxY: Math.max(1400, canvasRect.height + 400) - cardH,
      grabOffsetX: e.clientX - (canvasRect.left + startX),
      grabOffsetY: e.clientY - (canvasRect.top + startY)
    };
    el.setPointerCapture?.(e.pointerId);
    el.style.willChange = 'transform';
    el.style.transition = 'none';
    el.style.transform = 'translate3d(0, 0, 0)';
    setDraggedWidgetId(widget.id);
  };

  const handleFreeformPointerMove = (e, widget) => {
    const st = dragStateRef.current;
    if (!st || st.id !== widget.id || !canvasRef.current) return;
    const canvasRect = canvasRef.current.getBoundingClientRect();
    const rawX = e.clientX - canvasRect.left - st.grabOffsetX;
    const rawY = e.clientY - canvasRect.top - st.grabOffsetY;
    const clampedX = Math.max(0, Math.min(st.maxX, rawX));
    const clampedY = Math.max(0, Math.min(st.maxY, rawY));
    st.liveX = clampedX;
    st.liveY = clampedY;
    st.clampedX = clampedX;
    st.clampedY = clampedY;
    const dx = clampedX - st.startX;
    const dy = clampedY - st.startY;
    st.el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const handleFreeformPointerUp = (e, widget) => {
    const st = dragStateRef.current;
    if (!st || st.id !== widget.id) return;
    const el = st.el;
    dragStateRef.current = null;
    setDraggedWidgetId(null);

    const finalX = Math.round(st.clampedX);
    const finalY = Math.round(st.clampedY);
    moveWidget(target, widget.id, finalX, finalY);

    el.style.transform = '';
    el.style.transition = '';
    el.style.willChange = '';

    try {
      el.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore release errors
    }
  };

  return (
    <section
      className={`wm-widget-zone ${isUnifiedOverview ? 'is-unified-overview' : ''} ${isFreeform ? 'is-freeform-zone' : ''} ${!isFreeform && !isUnifiedOverview && isDraggingOver ? 'is-drag-over' : ''} ${!isFreeform && !isUnifiedOverview && globalDragActive ? 'is-drag-ready' : ''} ${draggedWidgetId ? 'is-dragging-any' : ''}`}
      onDragOver={(e) => {
        if (isUnifiedOverview) return;
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => {
        if (!isUnifiedOverview) setIsDraggingOver(false);
      }}
      onDrop={(e) => {
        if (!isUnifiedOverview) handleDropZone(e);
      }}
    >
      {!isFreeform && !isUnifiedOverview && (widgets.length > 0 || globalDragActive) && (
        <div className="wm-widget-zone-head">
          <span className="wm-widget-zone-title">{title}</span>
          {globalDragActive && <span className="wm-widget-drop-hint">Drop widget here</span>}
        </div>
      )}

      {isFreeform && widgets.length > 0 && (
        <div className="aw-canvas-top-tools">
          <AnimatePresence>
            {isEditing && (
              <motion.button
                key="done-btn"
                type="button"
                className="aw-reset-btn is-editing-active"
                onClick={() => {
                  setResizePreview(null);
                  setEditing(false);
                }}
                initial={{ opacity: 0, scale: 0.9, x: 6 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9, x: 6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                title="Exit edit mode"
              >
                <span>Done</span>
              </motion.button>
            )}
          </AnimatePresence>
          <button
            type="button"
            className="aw-reset-btn"
            onClick={() => resetWidgetLayout(target)}
            title="Arrange widgets neatly"
          >
            <LayoutGrid size={12} />
            <span>Reset layout</span>
          </button>
        </div>
      )}

      {widgets.length === 0 && !isUnifiedOverview && (
        <div className="wm-widget-drop-placeholder">
          {isFreeform
            ? 'Open "Create New" below and drag widgets anywhere here'
            : 'Drop Project, Task, Note, or Calendar here'}
        </div>
      )}

      {widgets.length > 0 && (
        <div
          ref={canvasRef}
          className={
            isFreeform
              ? 'aw-freeform-canvas'
              : isUnifiedOverview
                ? 'wm-apple-widget-grid is-unified-overview'
                : 'wm-apple-widget-grid'
          }
        >
          {widgets.map((widget, idx) => {
            const size = widget.size || 'md';
            const fallbackX = (idx % 2) * 448 + 16;
            const fallbackY = Math.floor(idx / 2) * 208 + 16;
            const x = typeof widget.x === 'number' ? widget.x : fallbackX;
            const y = typeof widget.y === 'number' ? widget.y : fallbackY;
            const zIndex = draggedWidgetId === widget.id ? 999 : widget.z || idx + 1;
            const isResizingThis = isEditing && resizePreview?.id === widget.id;

            return (
              <motion.article
                key={widget.id}
                data-hw-dynamic-id={isUnifiedOverview ? widget.id : undefined}
                layout={!isFreeform && !isUnifiedOverview && !isResizingThis}
                transition={SPRING_LAYOUT}
                draggable={!isFreeform && !isUnifiedOverview}
                onPointerDown={(e) => {
                  startHoldGesture(e, widget.id);
                  handleFreeformPointerDown(e, widget, idx);
                }}
                onPointerMove={(e) => {
                  trackHoldMove(e);
                  handleFreeformPointerMove(e, widget);
                }}
                onPointerUp={(e) => {
                  endHoldGesture(e);
                  handleFreeformPointerUp(e, widget);
                }}
                onPointerCancel={(e) => {
                  clearHoldTimers();
                  handleFreeformPointerUp(e, widget);
                }}
                onPointerLeave={() => clearHoldTimers()}
                onClick={(e) => handleWidgetClick(e, widget)}
                onDoubleClick={handleWidgetDoubleClick}
                onDragStart={(e) => {
                  clearHoldTimers();
                  if (isFreeform) return;
                  setDraggedWidgetId(widget.id);
                  if (e.dataTransfer) {
                    e.dataTransfer.setData('application/menty-reorder', widget.id);
                  }
                }}
                onDragOver={(e) => {
                  if (!isFreeform) e.preventDefault();
                }}
                onDrop={(e) => {
                  if (isFreeform) return;
                  e.stopPropagation();
                  const fromId = e.dataTransfer?.getData('application/menty-reorder') || draggedWidgetId;
                  if (fromId && fromId !== widget.id) {
                    reorderWidgets(target, fromId, widget.id);
                  }
                  setDraggedWidgetId(null);
                }}
                onDragEnd={() => {
                  if (!isFreeform) setDraggedWidgetId(null);
                }}
                style={{
                  ...(isFreeform ? { left: `${x}px`, top: `${y}px`, zIndex } : undefined),
                  ...(() => {
                    const activeW = isResizingThis ? resizePreview.width : widget.w;
                    const activeH = isResizingThis ? resizePreview.height : widget.h;
                    if (!Number.isFinite(activeW) || !Number.isFinite(activeH)) return undefined;
                    const spansFull = isResizingThis ? resizePreview.fullSpan : activeW > 560;
                    return {
                      width: `${activeW}px`,
                      height: `${activeH}px`,
                      maxWidth: '100%',
                      justifySelf: 'start',
                      alignSelf: 'start',
                      ...(spansFull && !isFreeform ? { gridColumn: '1 / -1' } : {}),
                      ...(isResizingThis ? { zIndex: 999 } : {})
                    };
                  })()
                }}
                className={`aw-tile aw-tile--${widget.type} size-${isResizingThis ? resizePreview.tier : size} ${isFreeform ? 'is-freeform' : ''} ${isEditing ? 'is-widget-editing' : ''} ${draggedWidgetId === widget.id ? 'is-dragging' : ''}`}
              >
                {/* iOS Control Center Edit-Mode Handles: top-left − & bottom-right curved arc */}
                <AnimatePresence>
                  {isEditing && (
                    <RemoveBadge
                      key="remove"
                      onRemove={() => {
                        const snapshot = widget;
                        removeWidget(target, snapshot.id);
                        showUndoToast('Removed widget from canvas', () => {
                          restoreWidget(target, snapshot);
                        });
                      }}
                      label="Remove widget"
                    />
                  )}
                  {isEditing && (
                    <ResizeArcHandle
                      key="resize"
                      size={size}
                      isFreeform={isFreeform}
                      onPreview={(dims) =>
                        setResizePreview(dims ? { id: widget.id, ...dims } : null)
                      }
                      onCommit={(nextSize) => setWidgetSize(target, widget.id, nextSize)}
                      onCommitDims={({ width, height, tier }) =>
                        setWidgetDimensions(target, widget.id, width, height, tier)
                      }
                      onCycle={(dir) => cycleWidgetSize(target, widget.id, dir)}
                    />
                  )}
                </AnimatePresence>

                {widget.type === 'project' && (
                  <ProjectWidgetTile
                    projects={projects}
                    size={size}
                    onOpenProject={(id) => navigate(`/student/projects/${id}`)}
                    onOpenAll={() => navigate('/student/projects')}
                  />
                )}

                {widget.type === 'task' && (
                  <TaskWidgetTile
                    subjectTasks={subjectTasks}
                    size={size}
                    onToggleSubtask={toggleSubjectSubtask}
                    onAddSubjectTask={addSubjectTask}
                    onOpenAll={() => navigate('/student/tasks')}
                  />
                )}

                {widget.type === 'note' && (
                  <NoteWidgetTile
                    notes={notes}
                    size={size}
                    onOpenNotes={() => navigate('/student/notes')}
                  />
                )}

                {widget.type === 'calendar' && (
                  <CalendarWidgetTile
                    calendarEvents={calendarEvents}
                    size={size}
                    onOpenCalendar={() => navigate('/student/calendar')}
                  />
                )}

                {widget.type === 'forest' && (
                  <div className="aw-tile-clip aw-tile-clip--forest">
                    <ForestFocusGame inline />
                  </div>
                )}

                {widget.type === 'music' && (
                  <div className="aw-tile-clip aw-tile-clip--music">
                    <AppleMusicFocusWidget embedded />
                  </div>
                )}

                {widget.type === 'priorities' && (
                  <div className="aw-tile-clip aw-tile-clip--priorities">
                    <UpcomingPrioritiesWidget onOpenPlanner={() => navigate('/student/productivity')} />
                  </div>
                )}

                {widget.type === 'copilot' && (
                  <div className="aw-tile-clip aw-tile-clip--copilot">
                    <MentyCopilotCard
                      variant="student"
                      withinSelector=".aw-tile--copilot"
                      onLaunch={openAssistantWithPrompt}
                    />
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function WorkspaceWidgetGrid() {
  const [mainMount, setMainMount] = useState(null);

  useEffect(() => {
    const sync = () => {
      const el = document.getElementById('studentMainWidgetsMount');
      setMainMount((prev) => (prev === el ? prev : el));
    };
    sync();
    const id = setInterval(sync, 350);
    return () => clearInterval(id);
  }, []);

  if (!mainMount) return null;

  return createPortal(
    <WidgetGridContent target="workspace" title="Workspace Widgets" />,
    mainMount
  );
}
