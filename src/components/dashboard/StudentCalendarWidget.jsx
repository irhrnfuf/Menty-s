'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStudentProductivity } from '../../hooks/useStudentProductivity.js';

const SPRING = { type: 'spring', stiffness: 420, damping: 28, mass: 0.6 };

const CATEGORY_TONES = {
  Exams: '#d97962',
  Labs: '#55b99b',
  Deadlines: '#d8ad60',
  Study: '#7c96e6'
};

export default function StudentCalendarWidget({ compact = false, onExpand }) {
  const { calendarEvents, addCalendarEvent } = useStudentProductivity();
  const [cursor, setCursor] = useState(() => new Date(2026, 11, 1));
  const [selectedDay, setSelectedDay] = useState(19);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Deadlines');

  const year = cursor.getFullYear();
  const monthIdx = cursor.getMonth();
  const monthName = cursor.toLocaleDateString(undefined, { month: 'long' });
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const startOffset = (new Date(year, monthIdx, 1).getDay() + 6) % 7;

  const prefix = `${year}-${String(monthIdx + 1).padStart(2, '0')}-`;
  const monthEvents = calendarEvents.filter((ev) => String(ev.date || '').startsWith(prefix));

  const cells = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  const selectedDateStr = `${prefix}${String(selectedDay).padStart(2, '0')}`;
  const selectedEvents = monthEvents.filter((ev) => ev.date === selectedDateStr);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addCalendarEvent({
      title: newTitle.trim(),
      date: selectedDateStr,
      time: '10:00 AM',
      category: newCategory
    });
    setNewTitle('');
    setIsAdding(false);
  };

  return (
    <div className={`wm-scal-card ${compact ? 'is-compact' : ''}`}>
      <div className="wm-scal-head">
        <div className="wm-scal-title-group">
          <strong>{monthName}, {year}</strong>
          <button
            type="button"
            className="wm-scal-today"
            onClick={() => {
              setCursor(new Date(2026, 11, 1));
              setSelectedDay(19);
            }}
          >
            Today
          </button>
          <button
            type="button"
            className="wm-scal-nav"
            onClick={() => setCursor(new Date(year, monthIdx - 1, 1))}
            aria-label="Previous month"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className="wm-scal-nav"
            onClick={() => setCursor(new Date(year, monthIdx + 1, 1))}
            aria-label="Next month"
          >
            <ChevronRight size={14} />
          </button>
        </div>

        <div className="wm-scal-actions">
          <button
            type="button"
            className="wm-scal-add-pill"
            onClick={() => setIsAdding((v) => !v)}
            title="Add student deadline or event"
            aria-label="Add event"
          >
            <Plus size={14} />
          </button>
          {onExpand && (
            <button
              type="button"
              className="wm-scal-expand"
              onClick={onExpand}
              title="Open full calendar scheduler"
              aria-label="Open full calendar scheduler"
            >
              <Maximize2 size={12} />
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.form
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            onSubmit={handleQuickAdd}
            className="wm-scal-quick-form"
          >
            <input
              type="text"
              placeholder={`Event on ${monthName} ${selectedDay}...`}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              autoFocus
            />
            <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
              <option value="Deadlines">Deadline</option>
              <option value="Exams">Exam</option>
              <option value="Labs">Lab</option>
              <option value="Study">Study</option>
            </select>
            <button type="submit">Add</button>
            <button type="button" onClick={() => setIsAdding(false)} aria-label="Cancel">
              <X size={12} />
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="wm-scal-weekdays">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>

      <div className="wm-scal-grid">
        {cells.map((day, idx) => {
          if (!day) return <span key={`empty-${idx}`} className="wm-scal-empty" />;
          const dateStr = `${prefix}${String(day).padStart(2, '0')}`;
          const dayEvs = monthEvents.filter((ev) => ev.date === dateStr);
          const isSelected = selectedDay === day;

          return (
            <motion.button
              key={dateStr}
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={SPRING}
              onClick={() => setSelectedDay(day)}
              className={`wm-scal-day ${isSelected ? 'is-selected' : ''}`}
            >
              <span>{day}</span>
              {dayEvs.length > 0 && (
                <span className="wm-scal-dots">
                  {dayEvs.slice(0, 3).map((ev) => (
                    <i
                      key={ev.id}
                      style={{ background: CATEGORY_TONES[ev.category] || '#55b99b' }}
                    />
                  ))}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="wm-scal-footer">
        <div className="wm-scal-legend">
          <span><i style={{ background: '#d97962' }} /> EXAMS</span>
          <span><i style={{ background: '#55b99b' }} /> LABS</span>
          <span><i style={{ background: '#d8ad60' }} /> DEADLINES</span>
        </div>
        <span className="wm-scal-count">
          {selectedEvents.length > 0
            ? `${selectedEvents.length} on ${monthName.slice(0, 3)} ${selectedDay}`
            : `${monthEvents.length} this month`}
        </span>
      </div>
    </div>
  );
}
