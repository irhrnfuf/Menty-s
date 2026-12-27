'use client';

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Breadcrumbs, BreadcrumbItem } from '@astryxdesign/core/Breadcrumbs';
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Plus,
  Target,
  Trash2,
  X
} from 'lucide-react';
import ThemeToggleButton from '../../components/common/ThemeToggleButton.jsx';
import { useStudentProductivity } from '../../hooks/useStudentProductivity.js';

const CALENDAR_TABS = ['All events', 'Exams', 'Labs', 'Deadlines', 'Study'];

const CATEGORY_CLASS = {
  Exams: 'ev-coral',
  Labs: 'ev-mint',
  Deadlines: 'ev-amber',
  Study: 'ev-indigo'
};

export default function StudentCalendarPage() {
  const navigate = useNavigate();
  const { calendarEvents, addCalendarEvent, deleteCalendarEvent } = useStudentProductivity();

  const [cursor, setCursor] = useState(() => new Date(2026, 11, 1));
  const [activeTab, setActiveTab] = useState('All events');
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-19');
  const [time, setTime] = useState('10:00 AM');
  const [category, setCategory] = useState('Deadlines');

  const year = cursor.getFullYear();
  const monthIdx = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const startOffset = (new Date(year, monthIdx, 1).getDay() + 6) % 7;

  const prefix = `${year}-${String(monthIdx + 1).padStart(2, '0')}-`;
  const visibleEvents = calendarEvents.filter((ev) => {
    if (activeTab !== 'All events' && ev.category !== activeTab) return false;
    return String(ev.date || '').startsWith(prefix);
  });

  const cells = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    addCalendarEvent({ title: title.trim(), date, time, category });
    setTitle('');
    setAdding(false);
  };

  return (
    <div className="st-page-shell">
      <header className="st-page-topbar">
        <div className="st-page-nav-left">
          <button type="button" className="agx-back-btn" onClick={() => navigate('/student/productivity')}>
            <ArrowLeft size={14} />
            <span>Back to Productivity Page</span>
          </button>
          <Breadcrumbs>
            <BreadcrumbItem
              href="/student/productivity"
              onClick={(e) => {
                e.preventDefault();
                navigate('/student/productivity');
              }}
              startIcon={<Target size={14} strokeWidth={1.8} />}
            >
              Productivity
            </BreadcrumbItem>
            <BreadcrumbItem
              isCurrent
              startIcon={<Calendar size={14} strokeWidth={1.8} />}
            >
              Calendar
            </BreadcrumbItem>
          </Breadcrumbs>
        </div>

        <div className="st-page-actions">
          <button type="button" className="agx-primary-btn" onClick={() => setAdding(true)}>
            <Plus size={15} />
            <span>Add event</span>
          </button>
          <ThemeToggleButton />
        </div>
      </header>

      <div className="scal-full-wrap">
        <div className="scal-full-head">
          <div>
            <h1>Calendar</h1>
            <div className="st-view-tabs" role="tablist">
              {CALENDAR_TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === t}
                  className={`st-view-tab ${activeTab === t ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="scal-month-bar">
            <div className="scal-date-badge">
              <span>DEC</span>
              <strong>19</strong>
            </div>
            <div>
              <strong className="scal-month-title">{monthLabel}</strong>
              <span className="scal-month-sub">Academic &amp; Study Schedule</span>
            </div>
            <div className="scal-nav-group">
              <button
                type="button"
                className="agx-secondary-btn"
                onClick={() => setCursor(new Date(year, monthIdx - 1, 1))}
                aria-label="Previous month"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                className="agx-secondary-btn"
                onClick={() => setCursor(new Date(2026, 11, 1))}
              >
                Today
              </button>
              <button
                type="button"
                className="agx-secondary-btn"
                onClick={() => setCursor(new Date(year, monthIdx + 1, 1))}
                aria-label="Next month"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>

        {adding && (
          <form className="agx-create-card" onSubmit={handleAdd}>
            <div className="agx-create-head">
              <h3>Schedule Student Event</h3>
              <button type="button" className="agx-icon-btn" onClick={() => setAdding(false)} aria-label="Close">
                <X size={15} />
              </button>
            </div>
            <div className="agx-form-grid">
              <input
                type="text"
                placeholder="Event title (e.g. DBMS Lab Viva)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
              <input type="text" value={time} onChange={(e) => setTime(e.target.value)} placeholder="10:00 AM" />
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Deadlines">Deadlines</option>
                <option value="Exams">Exams</option>
                <option value="Labs">Labs</option>
                <option value="Study">Study</option>
              </select>
            </div>
            <div className="agx-form-actions">
              <button type="button" className="agx-secondary-btn" onClick={() => setAdding(false)}>Cancel</button>
              <button type="submit" className="agx-primary-btn">Save Event</button>
            </div>
          </form>
        )}

        {/* Full Month Grid */}
        <div className="scal-board">
          <div className="scal-board-days">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="scal-board-dayhead">{d}</div>
            ))}
          </div>

          <div className="scal-board-grid">
            {cells.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} className="scal-board-cell is-muted" />;
              const dateStr = `${prefix}${String(day).padStart(2, '0')}`;
              const dayEvents = visibleEvents.filter((ev) => ev.date === dateStr);
              const isToday = dateStr === '2026-12-19';

              return (
                <div
                  key={dateStr}
                  className={`scal-board-cell ${isToday ? 'is-today' : ''}`}
                  onClick={() => {
                    setDate(dateStr);
                    setAdding(true);
                  }}
                >
                  <span className="scal-cell-num">{day}</span>
                  <div className="scal-cell-events">
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className={`scal-ev-pill ${CATEGORY_CLASS[ev.category] || 'ev-mint'}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="scal-ev-title">{ev.title}</span>
                        <span className="scal-ev-time">{ev.time}</span>
                        <button
                          type="button"
                          className="scal-ev-del"
                          onClick={() => deleteCalendarEvent(ev.id)}
                          aria-label={`Delete ${ev.title}`}
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
