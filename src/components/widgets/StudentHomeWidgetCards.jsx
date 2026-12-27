'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Check,
  Clock,
  Flame,
  ListChecks,
  Pause,
  Play,
  Plus,
  RotateCcw,
  TreePine
} from 'lucide-react';
import { motion } from 'motion/react';
import { useStudentProductivity } from '../../hooks/useStudentProductivity.js';
import {
  ActivityDotsGrid,
  RingMetric,
  SegmentBar,
  SparkBars,
  ThresholdGauge,
  WidgetHeader
} from './WidgetPrimitives.jsx';

const FALLBACK_COURSES = [
  { id: 'dbms', code: 'BCA402', short: 'DBMS', name: 'Database Management', faculty: 'Prof. Arjun', attendance: 78 },
  { id: 'os', code: 'BCA401', short: 'OS', name: 'Operating Systems', faculty: 'Dr. Kavitha', attendance: 54 },
  { id: 'web', code: 'BCA403', short: 'Web', name: 'Web Technologies', faculty: 'Prof. Rohan', attendance: 68 },
  { id: 'dsa', code: 'BCA404', short: 'DSA', name: 'Data Structures Lab', faculty: 'Dr. Meenakshi', attendance: 82 }
];

const TODAY_CLASSES = [
  { id: 'c1', time: '09:30 AM', title: 'Database Management Systems', room: 'Lab 3B · Main Block', status: 'completed', label: 'Attended' },
  { id: 'c2', time: '11:15 AM', title: 'DSA Lab Practicals', room: 'Computing Center 2', status: 'current', label: 'In Session' },
  { id: 'c3', time: '02:00 PM', title: 'Web Technologies & Cloud', room: 'Lecture Hall 104', status: 'upcoming', label: 'Upcoming' },
  { id: 'c4', time: '03:45 PM', title: 'Faculty Mentor Sync (Prof. Arjun)', room: 'Cabin 204 · Block A', status: 'upcoming', label: 'Upcoming' }
];

function toneForAttendance(pct) {
  if (pct >= 75) return '#55b99b';
  if (pct >= 65) return '#d8ad60';
  return '#d97962';
}

/* --------------------------------------------------------------------------
   1. Upcoming Priorities Widget (Interactive Checklist + Ring + Quick Add)
   -------------------------------------------------------------------------- */
export function UpcomingPrioritiesWidget({ onOpenPlanner }) {
  const { subjectTasks, toggleSubjectSubtask, addSubjectTask } = useStudentProductivity();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');

  const flatSteps = useMemo(() => {
    const out = [];
    subjectTasks.forEach((task) => {
      (task.subtasks || []).forEach((s) => {
        out.push({
          taskId: task.id,
          stepId: s.id,
          title: s.title,
          subject: (task.subject || 'General').split('(')[0].trim(),
          completed: Boolean(s.completed)
        });
      });
    });
    // Show open tasks first so the stack matches the "open" count above,
    // while keeping newest added tasks stacked at the top.
    const open = out.filter((s) => !s.completed);
    const completed = out.filter((s) => s.completed);
    return [...open, ...completed];
  }, [subjectTasks]);

  const total = flatSteps.length;
  const done = flatSteps.filter((s) => s.completed).length;
  const openCount = Math.max(0, total - done);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    addSubjectTask({
      subject: 'Today',
      title: title.trim(),
      priority: 'High',
      steps: [title.trim()]
    });
    setTitle('');
    setAdding(false);
  };

  return (
    <div className="mw-body">
      <WidgetHeader
        eyebrow="UPCOMING PRIORITIES"
        icon={<ListChecks size={13} />}
        right={
          <div className="mw-head-actions">
            <button
              type="button"
              className="mw-chip-btn"
              onClick={() => setAdding((v) => !v)}
              aria-label="Quick add priority"
            >
              <Plus size={12} /> {adding ? 'Close' : 'Add'}
            </button>
            <button type="button" className="mw-link-btn" onClick={onOpenPlanner}>
              Planner <ArrowUpRight size={12} />
            </button>
          </div>
        }
      />

      <div className="mw-prio-hero">
        <div className="mw-prio-stat">
          <strong>{openCount}</strong>
          <span>
            {total === 0 ? 'open · No tasks yet' : `open · ${done}/${total} done`}
          </span>
        </div>
        <RingMetric value={done} max={Math.max(1, total)} size={46} stroke={4.5} color="#55b99b">
          <span className="mw-ring-num">{pct}%</span>
        </RingMetric>
      </div>

      <SegmentBar
        value={total > 0 ? done : 0}
        max={Math.max(1, total)}
        segments={24}
        color="#55b99b"
        height={12}
        label="Priority progress"
      />

      {adding && (
        <form className="mw-quick-add" onSubmit={handleAdd}>
          <input
            type="text"
            placeholder="Add a priority task..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
          <button type="submit" className="mw-chip-btn is-solid">Save</button>
        </form>
      )}

      <div className="mw-check-stack">
        {flatSteps.map((step) => (
          <button
            key={`${step.taskId}-${step.stepId}`}
            type="button"
            className={`mw-check-item ${step.completed ? 'is-done' : ''}`}
            onClick={() => toggleSubjectSubtask(step.taskId, step.stepId)}
          >
            <span className="mw-check-dot">
              {step.completed && <Check size={10} strokeWidth={3} />}
            </span>
            <span className="mw-check-text">{step.title}</span>
            <span className="mw-check-tag">{step.subject}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   2. Course Attendance Widget (Bars / Matrix / List interactive switcher)
   -------------------------------------------------------------------------- */
export function CourseAttendanceWidget({ courses: propCourses, onOpenAcademics }) {
  const [mode, setMode] = useState('bars');
  const [selectedIdx, setSelectedIdx] = useState(1);

  const courses = propCourses && propCourses.length > 0 ? propCourses : FALLBACK_COURSES;
  const activeCourse = courses[selectedIdx] || courses[0];
  const avg = Math.round(courses.reduce((sum, c) => sum + c.attendance, 0) / Math.max(1, courses.length));

  const sparkItems = courses.map((c) => ({
    id: c.id || c.code,
    label: c.name,
    shortLabel: c.short || c.code,
    value: c.attendance,
    color: toneForAttendance(c.attendance)
  }));

  const matrixRows = courses.map((c) => {
    const color = toneForAttendance(c.attendance);
    const filled = Math.round((c.attendance / 100) * 8);
    return {
      id: c.id || c.code,
      label: c.short || c.code,
      metric: `${c.attendance}%`,
      metricColor: color,
      dots: Array.from({ length: 8 }).map((_, i) => ({
        active: i < filled,
        color,
        intensity: 0.65 + (i / 8) * 0.35,
        title: `${c.name}: week ${i + 1}`
      }))
    };
  });

  return (
    <div className="mw-body">
      <WidgetHeader
        eyebrow="COURSE ATTENDANCE"
        icon={<BarChart3 size={13} />}
        right={
          <div className="mw-head-actions">
            <div className="mw-segmented" role="tablist" aria-label="Attendance view">
              {['bars', 'matrix', 'list'].map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  className={mode === m ? 'is-active' : ''}
                  onClick={() => setMode(m)}
                >
                  {m[0].toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </div>
        }
      />

      <div className="mw-att-summary">
        <div className="mw-att-hero">
          <strong style={{ color: toneForAttendance(avg) }}>{avg}%</strong>
          <span>4-course avg</span>
        </div>
        {activeCourse && (
          <div className="mw-att-focus">
            <strong>{activeCourse.name}</strong>
            <span>{activeCourse.code} · {activeCourse.attendance}%</span>
          </div>
        )}
      </div>

      {mode === 'bars' && (
        <>
          <SparkBars
            items={sparkItems}
            threshold={75}
            activeIndex={selectedIdx}
            onSelectIndex={setSelectedIdx}
          />
          {activeCourse && (
            <ThresholdGauge
              value={activeCourse.attendance}
              threshold={75}
              color={toneForAttendance(activeCourse.attendance)}
            />
          )}
        </>
      )}

      {mode === 'matrix' && <ActivityDotsGrid rows={matrixRows} />}

      {mode === 'list' && (
        <div className="mw-course-list">
          {courses.map((c, idx) => (
            <button
              key={c.id || c.code}
              type="button"
              className={`mw-course-item ${selectedIdx === idx ? 'is-selected' : ''}`}
              onClick={() => setSelectedIdx(idx)}
            >
              <div className="mw-course-meta">
                <strong>{c.short || c.code}</strong>
                <span>{c.name}</span>
              </div>
              <div className="mw-course-seg">
                <SegmentBar
                  value={c.attendance}
                  segments={12}
                  height={10}
                  color={toneForAttendance(c.attendance)}
                  label={c.name}
                />
              </div>
              <span className="mw-course-pct" style={{ color: toneForAttendance(c.attendance) }}>
                {c.attendance}%
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="mw-foot">
        <span className="mw-foot-hint">Safe threshold: 75%</span>
        <button type="button" className="mw-link-btn" onClick={onOpenAcademics}>
          All courses <ArrowUpRight size={12} />
        </button>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   3. Focus Pulse Timer Widget (Espresso-style tick strip + Forest toggle)
   -------------------------------------------------------------------------- */
const FOCUS_PRESETS = [15, 25, 45];

export function FocusPulseWidget({ onOpenForest }) {
  const [minutesPreset, setMinutesPreset] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const totalSecs = minutesPreset * 60;
  const elapsedPct = Math.round(((totalSecs - secondsLeft) / Math.max(1, totalSecs)) * 100);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const selectPreset = (mins) => {
    setRunning(false);
    setMinutesPreset(mins);
    setSecondsLeft(mins * 60);
  };

  return (
    <div className="mw-body mw-focus-instrument">
      <WidgetHeader
        eyebrow="FOCUS PULSE"
        icon={<Flame size={13} />}
        right={
          <div className="mw-head-actions">
            {onOpenForest && (
              <button type="button" className="mw-chip-btn" onClick={onOpenForest}>
                <TreePine size={12} /> Forest
              </button>
            )}
          </div>
        }
      />

      <div className="mw-timer-top">
        <div className="mw-timer-readout">
          <strong>{mm}:{ss}</strong>
          <span>{running ? 'Deep focus active' : secondsLeft === 0 ? 'Session complete' : `${minutesPreset}m block ready`}</span>
        </div>

        <div className="mw-timer-controls">
          <button
            type="button"
            className="mw-icon-round"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(minutesPreset * 60);
            }}
            aria-label="Reset timer"
            title="Reset timer"
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            className={`mw-icon-round is-primary ${running ? 'is-running' : ''}`}
            onClick={() => setRunning((r) => !r)}
            aria-label={running ? 'Pause focus timer' : 'Start focus timer'}
            title={running ? 'Pause' : 'Start'}
          >
            {running ? <Pause size={15} /> : <Play size={15} />}
          </button>
        </div>
      </div>

      {/* Espresso-style segmented vertical tick strip */}
      <SegmentBar
        value={elapsedPct}
        max={100}
        segments={28}
        color={running ? '#d8ad60' : '#55b99b'}
        height={32}
        label="Focus session progress"
      />

      <div className="mw-preset-row">
        {FOCUS_PRESETS.map((mins) => (
          <button
            key={mins}
            type="button"
            className={`mw-preset-pill ${minutesPreset === mins ? 'is-active' : ''}`}
            onClick={() => selectPreset(mins)}
          >
            {mins}m
          </button>
        ))}
        <span className="mw-preset-pct">{elapsedPct}%</span>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   4. Today's Classes Widget (Live Status + Flight-Path Day Timeline)
   -------------------------------------------------------------------------- */
export function TodayClassesWidget({ onOpenCalendar }) {
  const [selectedId, setSelectedId] = useState('c2');
  const active = TODAY_CLASSES.find((c) => c.id === selectedId) || TODAY_CLASSES[1];
  const progressPct = 42; // Between 09:30 and 15:45

  return (
    <div className="mw-body">
      <WidgetHeader
        eyebrow="TODAY'S CLASSES"
        icon={<Clock size={13} />}
        right={
          <span className="mw-live-pill">
            <i className="mw-live-dot" /> 4 sessions
          </span>
        }
      />

      {/* Flight-path / Golden-hour style day timeline */}
      <div className="mw-day-track">
        <div className="mw-day-track-labels">
          <span>09:30</span>
          <strong>{active.time}</strong>
          <span>16:30</span>
        </div>
        <div className="mw-day-rail">
          <div className="mw-day-fill" style={{ width: `${progressPct}%` }} />
          {TODAY_CLASSES.map((c, idx) => {
            const left = (idx / (TODAY_CLASSES.length - 1)) * 100;
            const dotColor =
              c.status === 'current' ? '#d97962' : c.status === 'completed' ? '#55b99b' : '#d8ad60';
            return (
              <motion.button
                key={c.id}
                type="button"
                whileTap={{ scale: 0.9 }}
                className={`mw-day-node ${selectedId === c.id ? 'is-active' : ''}`}
                style={{ left: `${left}%`, borderColor: dotColor }}
                onClick={() => setSelectedId(c.id)}
                title={`${c.time} · ${c.title}`}
                aria-label={`${c.time} ${c.title}`}
              />
            );
          })}
        </div>
      </div>

      <div className="mw-sched-list">
        {TODAY_CLASSES.map((item) => {
          const tone =
            item.status === 'current' ? 'coral' : item.status === 'completed' ? 'mint' : 'amber';
          return (
            <button
              key={item.id}
              type="button"
              className={`mw-sched-row ${selectedId === item.id ? 'is-selected' : ''}`}
              onClick={() => setSelectedId(item.id)}
            >
              <span className="mw-sched-time">{item.time}</span>
              <div className="mw-sched-info">
                <strong>{item.title}</strong>
                <span>{item.room}</span>
              </div>
              <span className={`mw-status-pill is-${tone}`}>{item.label}</span>
            </button>
          );
        })}
      </div>

      {onOpenCalendar && (
        <div className="mw-foot">
          <span className="mw-foot-hint">
            <BookOpen size={11} /> {active.room}
          </span>
          <button type="button" className="mw-link-btn" onClick={onOpenCalendar}>
            Calendar <ArrowUpRight size={12} />
          </button>
        </div>
      )}
    </div>
  );
}
