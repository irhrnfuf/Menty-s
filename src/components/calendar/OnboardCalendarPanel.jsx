'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, isDateInRange, isSameDay } from '@astryxdesign/core/Calendar';
import {
  Bell,
  Calendar as CalendarIcon,
  Check,
  Clock,
  Flag,
  ListChecks,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  Video
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.jsx';
import { showUndoToast } from '../../utils/undoToast.js';

function toLocalIso(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(iso, offset) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offset);
  return toLocalIso(dt);
}

function formatReadableDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function getDefaultReminders(role, todayIso) {
  const tomorrow = addDaysIso(todayIso, 1);
  const inTwoDays = addDaysIso(todayIso, 2);
  const inFourDays = addDaysIso(todayIso, 4);

  if (role === 'student') {
    return [
      {
        id: 'rem-s1',
        title: 'Prepare Data Structures Lab file for 10-min mentor sync',
        notes: 'Bring updated Binary Trees lab sheet to Office 302 / Online Sync',
        dueDate: todayIso,
        time: '11:45 AM',
        category: 'Mentoring',
        priority: 'high',
        flagged: true,
        completed: false
      },
      {
        id: 'rem-s2',
        title: 'Submit Form 4B medical condonation proof',
        notes: 'Upload signed clinic certificate in Student Services',
        dueDate: tomorrow,
        time: '02:00 PM',
        category: 'Academics',
        priority: 'medium',
        flagged: true,
        completed: false
      },
      {
        id: 'rem-s3',
        title: 'RSVP for Campus AI Hackathon team check-in',
        notes: 'Auditorium Block B',
        dueDate: inTwoDays,
        time: '04:30 PM',
        category: 'Campus',
        priority: 'low',
        flagged: false,
        completed: false
      },
      {
        id: 'rem-s4',
        title: 'Review Operating Systems quiz notes',
        notes: 'Chapters 4–5 scheduling algorithms',
        dueDate: todayIso,
        time: '06:00 PM',
        category: 'Study',
        priority: 'none',
        flagged: false,
        completed: true
      }
    ];
  }

  if (role === 'dean') {
    return [
      {
        id: 'rem-d1',
        title: 'Sign off Form 4B condonation batch (BCA Sem 4)',
        notes: '3 mentor-endorsed cases pending Dean approval',
        dueDate: todayIso,
        time: '11:00 AM',
        category: 'Compliance',
        priority: 'high',
        flagged: true,
        completed: false
      },
      {
        id: 'rem-d2',
        title: 'Department Heads monthly attendance audit',
        notes: 'Review cohorts below 75% threshold',
        dueDate: tomorrow,
        time: '03:00 PM',
        category: 'Governance',
        priority: 'medium',
        flagged: true,
        completed: false
      },
      {
        id: 'rem-d3',
        title: 'NAAC Accreditation KPI review deck',
        notes: 'Verify mentor intervention SLA metrics',
        dueDate: inFourDays,
        time: '10:30 AM',
        category: 'Accreditation',
        priority: 'medium',
        flagged: false,
        completed: false
      }
    ];
  }

  return [
    {
      id: 'rem-m1',
      title: 'Follow up with Meera Nair on Data Structures Lab attendance',
      notes: '10-min micro-sync scheduled; verify 75% recovery trajectory',
      dueDate: todayIso,
      time: '12:00 PM',
      category: 'Mentoring',
      priority: 'high',
      flagged: true,
      completed: false
    },
    {
      id: 'rem-m2',
      title: 'Endorse Kabir Joshi Form 4B medical condonation',
      notes: 'Forward endorsed dossier to Dean Console',
      dueDate: todayIso,
      time: '03:30 PM',
      category: 'Compliance',
      priority: 'medium',
      flagged: true,
      completed: false
    },
    {
      id: 'rem-m3',
      title: 'Log consultation notes for BCA Sem 4 cohort',
      notes: 'Weekly mentoring SLA check',
      dueDate: tomorrow,
      time: '05:00 PM',
      category: 'Cohort',
      priority: 'low',
      flagged: false,
      completed: false
    }
  ];
}

function getDefaultRoleEvents(role, todayIso) {
  const tomorrow = addDaysIso(todayIso, 1);
  const inThreeDays = addDaysIso(todayIso, 3);

  if (role === 'student') {
    return [
      {
        id: 'evt-s1',
        date: todayIso,
        startTime: '10:00 AM',
        endTime: '12:00 PM',
        duration: '2 hrs',
        title: 'Data Structures Practical Lab',
        location: 'CS Lab 2 · Block A',
        accent: 'var(--accent-primary)',
        kind: 'class'
      },
      {
        id: 'evt-s2',
        date: tomorrow,
        startTime: '01:30 PM',
        endTime: '02:30 PM',
        duration: '1 hr',
        title: 'Operating Systems Lecture',
        location: 'Room 204',
        accent: 'var(--status-warning)',
        kind: 'class'
      },
      {
        id: 'evt-s3',
        date: inThreeDays,
        startTime: '04:00 PM',
        endTime: '05:00 PM',
        duration: '1 hr',
        title: 'Coding Club Peer Study Group',
        location: 'Innovation Hub',
        accent: 'var(--status-success)',
        kind: 'campus'
      }
    ];
  }

  if (role === 'dean') {
    return [
      {
        id: 'evt-d1',
        date: todayIso,
        startTime: '10:30 AM',
        endTime: '11:30 AM',
        duration: '1 hr',
        title: 'Academic Council Attendance Review',
        location: 'Senate Room 101',
        accent: 'var(--accent-primary)',
        kind: 'governance'
      },
      {
        id: 'evt-d2',
        date: tomorrow,
        startTime: '02:00 PM',
        endTime: '03:00 PM',
        duration: '1 hr',
        title: 'Faculty Mentor SLA Calibration',
        location: 'Conference Hall B',
        accent: 'var(--status-warning)',
        kind: 'governance'
      },
      {
        id: 'evt-d3',
        date: inThreeDays,
        startTime: '11:00 AM',
        endTime: '12:00 PM',
        duration: '1 hr',
        title: 'Department Accreditation Audit',
        location: 'Dean Office',
        accent: 'var(--status-success)',
        kind: 'compliance'
      }
    ];
  }

  return [
    {
      id: 'evt-m1',
      date: todayIso,
      startTime: '09:30 AM',
      endTime: '10:30 AM',
      duration: '1 hr',
      title: 'BCA Sem 4 Morning Lecture',
      location: 'Lecture Hall 3',
      accent: 'var(--accent-primary)',
      kind: 'class'
    },
    {
      id: 'evt-m2',
      date: tomorrow,
      startTime: '02:00 PM',
      endTime: '04:00 PM',
      duration: '2 hrs',
      title: 'Faculty Consultation Hours',
      location: 'Office 302',
      accent: 'var(--status-success)',
      kind: 'office'
    }
  ];
}

function readStoredMeetings() {
  try {
    const raw = localStorage.getItem('menty_meetings');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function OnboardCalendarPanel() {
  const { user } = useAuth();
  const [hostEl, setHostEl] = useState(null);
  const [pinnedMounts, setPinnedMounts] = useState({ mentor: null, dean: null, student: null });
  const calendarRef = useRef(null);
  const todayIso = useMemo(() => toLocalIso(new Date()), []);

  const activeRole = useMemo(() => {
    const r = String(user?.role || '').toLowerCase();
    if (r.includes('dean')) return 'dean';
    if (r.includes('student')) return 'student';
    if (typeof window !== 'undefined') {
      if (window.location.pathname.startsWith('/student')) return 'student';
      if (window.location.pathname.startsWith('/dean')) return 'dean';
    }
    return 'mentor';
  }, [user]);

  const storageKey = `menty_reminders_v1_${activeRole}`;

  const [dateRange, setDateRange] = useState({ start: todayIso, end: todayIso });
  const [focusDate, setFocusDate] = useState(todayIso);
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'timeline' | 'reminders'
  const [smartList, setSmartList] = useState('today'); // 'today' | 'scheduled' | 'all' | 'flagged'
  const [showCompleted, setShowCompleted] = useState(true);
  const [meetings, setMeetings] = useState(() => readStoredMeetings());
  const [reminders, setReminders] = useState([]);
  const [isAddingReminder, setIsAddingReminder] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('12:00 PM');
  const [newPriority, setNewPriority] = useState('medium');
  const [newCategory, setNewCategory] = useState('Mentoring');
  const [newFlagged, setNewFlagged] = useState(false);

  useEffect(() => {
    const mount = document.getElementById('calendarView');
    if (mount) {
      mount.innerHTML = '<div id="reactCalendarMount" style="width:100%;"></div>';
      setHostEl(document.getElementById('reactCalendarMount'));
    }

    const refreshPinnedMounts = () => {
      setPinnedMounts({
        mentor: document.getElementById('mentorModCalendarMount'),
        dean: document.getElementById('deanModCalendarMount'),
        student: document.getElementById('studentModCalendarMount')
      });
    };

    refreshPinnedMounts();
    window.addEventListener('menty:calendar-pinned-updated', refreshPinnedMounts);
    return () => window.removeEventListener('menty:calendar-pinned-updated', refreshPinnedMounts);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setReminders(parsed);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setReminders(getDefaultReminders(activeRole, todayIso));
  }, [storageKey, activeRole, todayIso]);

  useEffect(() => {
    if (reminders.length === 0) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(reminders));
    } catch {
      // ignore storage errors
    }
  }, [reminders, storageKey]);

  useEffect(() => {
    const refreshMeetings = () => {
      setMeetings(readStoredMeetings());
      fetch('/api/meetings')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.meetings)) {
            setMeetings(data.meetings);
          }
        })
        .catch(() => {});
    };

    refreshMeetings();
    window.addEventListener('menty:calendar-updated', refreshMeetings);
    window.addEventListener('menty:persona-changed', refreshMeetings);
    return () => {
      window.removeEventListener('menty:calendar-updated', refreshMeetings);
      window.removeEventListener('menty:persona-changed', refreshMeetings);
    };
  }, [activeRole]);

  const calendarEvents = useMemo(() => {
    const baseEvents = getDefaultRoleEvents(activeRole, todayIso);
    const meetingEvents = meetings.map((m) => ({
      id: m.id || `meet-${m.name}-${m.time}`,
      date: m.date || todayIso,
      startTime: `${m.time || '12:00'} ${m.period || 'PM'}`.trim(),
      endTime: m.duration || '10 min',
      duration: '10 min',
      title: `10-Min Mentoring Sync · ${m.name || 'Student'}`,
      subtitle: m.type || 'Mentoring Check-in',
      location: m.mode === 'in-person' ? 'Faculty Office 302' : 'Online Quick Sync',
      accent: 'var(--status-success)',
      kind: 'mentoring',
      isOnline: m.mode !== 'in-person'
    }));
    return [...meetingEvents, ...baseEvents];
  }, [activeRole, meetings, todayIso]);

  const filteredEvents = useMemo(() => {
    const start = dateRange?.start || todayIso;
    const end = dateRange?.end || start;
    return calendarEvents.filter((evt) => {
      if (!evt.date) return false;
      if (start === end) return isSameDay(evt.date, start);
      return isDateInRange(evt.date, { start, end });
    });
  }, [calendarEvents, dateRange, todayIso]);

  const smartCounts = useMemo(() => {
    const active = reminders.filter((r) => !r.completed);
    return {
      today: active.filter((r) => r.dueDate === todayIso).length,
      scheduled: active.filter((r) => Boolean(r.dueDate)).length,
      all: active.length,
      flagged: active.filter((r) => r.flagged).length
    };
  }, [reminders, todayIso]);

  const visibleReminders = useMemo(() => {
    const start = dateRange?.start || todayIso;
    const end = dateRange?.end || start;
    const isRangeActive = start !== end;

    return reminders.filter((r) => {
      if (!showCompleted && r.completed) return false;
      if (smartList === 'today') {
        if (isRangeActive) return r.dueDate && isDateInRange(r.dueDate, { start, end });
        return r.dueDate === start;
      }
      if (smartList === 'scheduled') {
        return Boolean(r.dueDate);
      }
      if (smartList === 'flagged') {
        return Boolean(r.flagged);
      }
      return true;
    });
  }, [reminders, smartList, showCompleted, dateRange, todayIso]);

  function handleJumpToday() {
    setDateRange({ start: todayIso, end: todayIso });
    setFocusDate(todayIso);
    calendarRef.current?.navigateTo(todayIso);
  }

  function applyQuickRange(daysCount) {
    const end = addDaysIso(todayIso, daysCount);
    setDateRange({ start: todayIso, end });
    setFocusDate(todayIso);
    calendarRef.current?.navigateTo(todayIso);
  }

  function handleToggleReminder(id) {
    setReminders((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  }

  function handleToggleFlag(id) {
    setReminders((prev) =>
      prev.map((item) => (item.id === id ? { ...item, flagged: !item.flagged } : item))
    );
  }

  function handleDeleteReminder(id) {
    let removed = null;
    setReminders((prev) => {
      removed = prev.find((item) => item.id === id) || null;
      return prev.filter((item) => item.id !== id);
    });
    if (removed) {
      const snapshot = removed;
      showUndoToast(`Deleted reminder "${snapshot.title}"`, () => {
        setReminders((prev) => (prev.some((i) => i.id === snapshot.id) ? prev : [snapshot, ...prev]));
      });
    }
  }

  function handleCreateReminder(e) {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean) return;
    const targetDate = dateRange?.start || todayIso;
    const item = {
      id: `rem-${Date.now()}`,
      title: clean,
      notes: '',
      dueDate: targetDate,
      time: newTime,
      category: newCategory,
      priority: newPriority,
      flagged: newFlagged,
      completed: false
    };
    setReminders((prev) => [item, ...prev]);
    setNewTitle('');
    setIsAddingReminder(false);
  }

  if (!hostEl) return null;

  const rangeStart = dateRange?.start || todayIso;
  const rangeEnd = dateRange?.end || rangeStart;
  const isSingleDay = rangeStart === rangeEnd;
  const rangeLabel = isSingleDay
    ? formatReadableDate(rangeStart)
    : `${formatReadableDate(rangeStart)} — ${formatReadableDate(rangeEnd)}`;

  const roleBadgeLabel =
    activeRole === 'dean' ? 'Dean Governance Calendar' : activeRole === 'student' ? 'Student Schedule & Reminders' : 'Mentor Schedule & Reminders';

  const pinnedMiniCard = (
    <div className="ios-cal-pinned-mini" style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', gap: '16px', alignItems: 'start' }}>
      <div>
        <Calendar
          mode="range"
          numberOfMonths={1}
          value={dateRange}
          onChange={(nextRange) => {
            if (nextRange && nextRange.start) {
              setDateRange({ start: nextRange.start, end: nextRange.end || nextRange.start });
            }
          }}
          weekStartsOn="sun"
        />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <strong style={{ fontSize: '13.5px' }}>{rangeLabel} · {filteredEvents.length} event{filteredEvents.length === 1 ? '' : 's'}</strong>
          <button
            type="button"
            className="ios-cal-pill-btn primary"
            onClick={handleJumpToday}
          >
            Today
          </button>
        </div>
        <div className="ios-smart-lists" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          <button
            type="button"
            className={`ios-smart-tile ${smartList === 'today' ? 'active blue' : ''}`}
            onClick={() => setSmartList('today')}
          >
            <span className="ios-smart-icon blue"><CalendarIcon size={14} /></span>
            <strong style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{smartCounts.today}</strong>
            <small>Today</small>
          </button>
          <button
            type="button"
            className={`ios-smart-tile ${smartList === 'scheduled' ? 'active coral' : ''}`}
            onClick={() => setSmartList('scheduled')}
          >
            <span className="ios-smart-icon coral"><Bell size={14} /></span>
            <strong style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{smartCounts.scheduled}</strong>
            <small>Scheduled</small>
          </button>
          <button
            type="button"
            className={`ios-smart-tile ${smartList === 'all' ? 'active slate' : ''}`}
            onClick={() => setSmartList('all')}
          >
            <span className="ios-smart-icon slate"><ListChecks size={14} /></span>
            <strong style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{smartCounts.all}</strong>
            <small>All</small>
          </button>
          <button
            type="button"
            className={`ios-smart-tile ${smartList === 'flagged' ? 'active orange' : ''}`}
            onClick={() => setSmartList('flagged')}
          >
            <span className="ios-smart-icon orange"><Flag size={14} /></span>
            <strong style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{smartCounts.flagged}</strong>
            <small>Flagged</small>
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {filteredEvents.slice(0, 3).map((evt) => (
            <div key={evt.id} className="ios-timeline-item" style={{ padding: '8px 10px' }}>
              <div className="ios-timeline-time" style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
                <strong>{evt.startTime}</strong>
                <span>{evt.duration}</span>
              </div>
              <div className="ios-timeline-accent" style={{ backgroundColor: evt.accent || 'var(--accent-primary)' }} />
              <div className="ios-timeline-body">
                <h4 style={{ fontSize: '12.5px' }}>{evt.title}</h4>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {hostEl && createPortal(
    <div className="ios-cal-shell">
      {/* iOS Calendar Top Toolbar */}
      <header className="ios-cal-topbar">
        <div className="ios-cal-title-group">
          <div className="ios-cal-icon-badge">
            <CalendarIcon size={18} />
          </div>
          <div>
            <div className="ios-cal-eyebrow">{roleBadgeLabel}</div>
            <h2 className="ios-cal-heading">{rangeLabel}</h2>
          </div>
        </div>

        <div className="ios-cal-controls">
          <div className="ios-cal-presets">
            <button type="button" className="ios-cal-pill-btn primary" onClick={handleJumpToday}>
              Today
            </button>
            <button type="button" className="ios-cal-pill-btn" onClick={() => applyQuickRange(6)}>
              7 Days
            </button>
            <button type="button" className="ios-cal-pill-btn" onClick={() => applyQuickRange(13)}>
              2 Weeks
            </button>
          </div>

          <div className="ios-segmented-control" role="tablist" aria-label="Calendar view mode">
            <button
              type="button"
              className={viewMode === 'split' ? 'active' : ''}
              onClick={() => setViewMode('split')}
            >
              Split
            </button>
            <button
              type="button"
              className={viewMode === 'timeline' ? 'active' : ''}
              onClick={() => setViewMode('timeline')}
            >
              Timeline
            </button>
            <button
              type="button"
              className={viewMode === 'reminders' ? 'active' : ''}
              onClick={() => setViewMode('reminders')}
            >
              Reminders
            </button>
          </div>

          <button
            type="button"
            className="ios-cal-add-btn"
            onClick={() => setIsAddingReminder((v) => !v)}
          >
            <Plus size={15} />
            <span>New Reminder</span>
          </button>
        </div>
      </header>

      {/* Hybrid Two-Month Range Picker Card */}
      <section className="ios-cal-picker-card" aria-label="Two-month range calendar">
        <div className="ios-cal-picker-meta">
          <span>
            <span className="menty-eyemark" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor" />
                <rect x="7.2" y="8" width="3.4" height="8" rx="1.7" fill="var(--background-primary, #171717)" />
                <rect x="13.4" y="8" width="3.4" height="8" rx="1.7" fill="var(--background-primary, #171717)" />
              </svg>
            </span>{' '}
            Select a single day or drag/click a range across both months
          </span>
          <span className="ios-cal-range-chip" style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
            {isSingleDay ? 'Single Day View' : 'Range Filter Active'} · {filteredEvents.length} event{filteredEvents.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className="ios-cal-widget-wrap">
          <Calendar
            mode="range"
            numberOfMonths={2}
            value={dateRange}
            onChange={(nextRange) => {
              if (nextRange && nextRange.start) {
                setDateRange({
                  start: nextRange.start,
                  end: nextRange.end || nextRange.start
                });
              }
            }}
            focusDate={focusDate}
            onFocusDateChange={setFocusDate}
            handleRef={calendarRef}
            weekStartsOn="sun"
            hasOutsideDays
          />
        </div>
      </section>

      {/* iPhone Reminders + iPhone Calendar Timeline Split Grid */}
      <div className={`ios-cal-content-grid mode-${viewMode}`}>
        {/* Day / Range Timeline */}
        {(viewMode === 'split' || viewMode === 'timeline') && (
          <section className="ios-timeline-card" aria-label="Calendar timeline">
            <div className="ios-section-head">
              <div>
                <h3>Schedule &amp; 10-Min Mentoring Syncs</h3>
                <p>{rangeLabel}</p>
              </div>
              <span className="ios-count-badge" style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
                {filteredEvents.length}
              </span>
            </div>

            {filteredEvents.length === 0 ? (
              <div className="ios-empty-state">
                <CalendarIcon size={24} />
                <p>No scheduled sessions or events in this date selection.</p>
              </div>
            ) : (
              <div className="ios-timeline-list">
                {filteredEvents.map((evt) => (
                  <article key={evt.id} className="ios-timeline-item">
                    <div className="ios-timeline-time" style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
                      <strong>{evt.startTime}</strong>
                      <span>{evt.duration}</span>
                    </div>
                    <div
                      className="ios-timeline-accent"
                      style={{ backgroundColor: evt.accent || 'var(--accent-primary)' }}
                    />
                    <div className="ios-timeline-body">
                      <div className="ios-timeline-title-row">
                        <h4>{evt.title}</h4>
                        {evt.kind === 'mentoring' && (
                          <span className="ios-sync-pill">10 min sync</span>
                        )}
                      </div>
                      {evt.subtitle && <p className="ios-timeline-sub">{evt.subtitle}</p>}
                      <div className="ios-timeline-meta">
                        <span>
                          {evt.isOnline ? <Video size={12} /> : <MapPin size={12} />}
                          {evt.location}
                        </span>
                        <span>
                          <Clock size={12} />
                          {formatReadableDate(evt.date)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* iPhone Reminders Panel */}
        {(viewMode === 'split' || viewMode === 'reminders') && (
          <section className="ios-reminders-card" aria-label="iPhone-style Reminders">
            <div className="ios-smart-lists">
              <button
                type="button"
                className={`ios-smart-tile ${smartList === 'today' ? 'active blue' : ''}`}
                onClick={() => setSmartList('today')}
              >
                <span className="ios-smart-icon blue"><CalendarIcon size={14} /></span>
                <strong style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{smartCounts.today}</strong>
                <small>Today</small>
              </button>
              <button
                type="button"
                className={`ios-smart-tile ${smartList === 'scheduled' ? 'active coral' : ''}`}
                onClick={() => setSmartList('scheduled')}
              >
                <span className="ios-smart-icon coral"><Bell size={14} /></span>
                <strong style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{smartCounts.scheduled}</strong>
                <small>Scheduled</small>
              </button>
              <button
                type="button"
                className={`ios-smart-tile ${smartList === 'all' ? 'active slate' : ''}`}
                onClick={() => setSmartList('all')}
              >
                <span className="ios-smart-icon slate"><ListChecks size={14} /></span>
                <strong style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{smartCounts.all}</strong>
                <small>All</small>
              </button>
              <button
                type="button"
                className={`ios-smart-tile ${smartList === 'flagged' ? 'active orange' : ''}`}
                onClick={() => setSmartList('flagged')}
              >
                <span className="ios-smart-icon orange"><Flag size={14} /></span>
                <strong style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{smartCounts.flagged}</strong>
                <small>Flagged</small>
              </button>
            </div>

            {isAddingReminder && (
              <form className="ios-reminder-composer" onSubmit={handleCreateReminder}>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={`New reminder for ${formatReadableDate(rangeStart)}...`}
                  autoFocus
                  required
                />
                <div className="ios-reminder-composer-row">
                  <input
                    type="text"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="Time (e.g. 12:00 PM)"
                  />
                  <select value={newPriority} onChange={(e) => setNewPriority(e.target.value)}>
                    <option value="none">Priority: None</option>
                    <option value="low">! Low</option>
                    <option value="medium">!! Medium</option>
                    <option value="high">!!! High</option>
                  </select>
                  <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                    <option value="Mentoring">Mentoring</option>
                    <option value="Academics">Academics</option>
                    <option value="Compliance">Compliance</option>
                    <option value="Campus">Campus</option>
                  </select>
                  <button
                    type="button"
                    className={`ios-flag-toggle ${newFlagged ? 'active' : ''}`}
                    onClick={() => setNewFlagged((f) => !f)}
                    title="Flag reminder"
                  >
                    <Flag size={13} />
                  </button>
                  <button type="submit" className="ios-save-rem-btn">Add</button>
                </div>
              </form>
            )}

            <div className="ios-reminders-header">
              <span className="ios-reminders-title">
                {smartList.charAt(0).toUpperCase() + smartList.slice(1)} Reminders
              </span>
              <button
                type="button"
                className="ios-toggle-completed-btn"
                onClick={() => setShowCompleted((s) => !s)}
              >
                {showCompleted ? 'Hide Completed' : 'Show Completed'}
              </button>
            </div>

            <div className="ios-reminders-list">
              {visibleReminders.length === 0 ? (
                <div className="ios-empty-state">
                  <ListChecks size={22} />
                  <p>No reminders in this list.</p>
                </div>
              ) : (
                visibleReminders.map((rem) => {
                  const priorityMarks =
                    rem.priority === 'high' ? '!!!' : rem.priority === 'medium' ? '!!' : rem.priority === 'low' ? '!' : '';
                  return (
                    <div
                      key={rem.id}
                      className={`ios-reminder-row ${rem.completed ? 'completed' : ''}`}
                    >
                      <button
                        type="button"
                        className={`ios-reminder-circle ${rem.completed ? 'checked' : ''}`}
                        onClick={() => handleToggleReminder(rem.id)}
                        aria-label={rem.completed ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {rem.completed && <Check size={12} strokeWidth={3} />}
                      </button>

                      <div className="ios-reminder-main">
                        <div className="ios-reminder-title-line">
                          {priorityMarks && <span className="ios-priority-bang">{priorityMarks}</span>}
                          <span className="ios-reminder-text">{rem.title}</span>
                        </div>
                        {rem.notes && <p className="ios-reminder-notes">{rem.notes}</p>}
                        <div className="ios-reminder-tags">
                          {rem.dueDate && (
                            <span
                              className="ios-rem-pill date"
                              style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
                            >
                              {formatReadableDate(rem.dueDate)}{rem.time ? ` · ${rem.time}` : ''}
                            </span>
                          )}
                          {rem.category && <span className="ios-rem-pill cat">{rem.category}</span>}
                        </div>
                      </div>

                      <div className="ios-reminder-actions">
                        <button
                          type="button"
                          className={`ios-flag-btn ${rem.flagged ? 'flagged' : ''}`}
                          onClick={() => handleToggleFlag(rem.id)}
                          aria-label="Toggle flag"
                        >
                          <Flag size={13} />
                        </button>
                        <button
                          type="button"
                          className="ios-del-btn"
                          onClick={() => handleDeleteReminder(rem.id)}
                          aria-label="Delete reminder"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}
      </div>
    </div>,
    hostEl
      )}
      {pinnedMounts.mentor && createPortal(pinnedMiniCard, pinnedMounts.mentor)}
      {pinnedMounts.dean && createPortal(pinnedMiniCard, pinnedMounts.dean)}
      {pinnedMounts.student && createPortal(pinnedMiniCard, pinnedMounts.student)}
    </>
  );
}
