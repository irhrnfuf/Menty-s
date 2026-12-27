'use client';

import { useMemo } from 'react';
import { Check, CheckCheck } from 'lucide-react';
import { useStudentProductivity } from '../../hooks/useStudentProductivity.js';
import { BudgetDonut } from './BudgetDonut.jsx';

const DEFAULT_RINGS = [
  { id: 'dbms', short: 'DBMS', name: 'Database Management', pct: 78 },
  { id: 'os', short: 'OS', name: 'Operating Systems', pct: 54 },
  { id: 'web', short: 'Web', name: 'Web Technologies', pct: 68 },
  { id: 'dsa', short: 'DSA', name: 'Data Structures Lab', pct: 82 }
];

const SLICE_PALETTE = {
  dbms: '#5e8296', // Editorial slate
  os: '#d97962',   // Terracotta (below threshold)
  web: '#d8ad60',  // Signature ochre (watch)
  dsa: '#6f9e7a'   // Warm botanical sage (safe)
};

function ringColor(pct, id) {
  if (id && SLICE_PALETTE[id]) return SLICE_PALETTE[id];
  if (pct >= 75) return '#6f9e7a';
  if (pct >= 65) return '#d8ad60';
  return '#d97962';
}

function ringStatus(pct) {
  if (pct >= 75) return 'Safe';
  if (pct >= 65) return 'Watch';
  return 'At risk';
}

/**
 * 2×2 High-Density Checkmarks Tile
 * Inspired by Doist's "Large / Todoist Checkmarks" widget.
 * Styled in Menty Mint (#55B99B) with deep high-contrast ink.
 */
export function TodayCheckmarksWidget({ onOpenTasks, maxVisible = 7 }) {
  const { subjectTasks, toggleSubjectSubtask } = useStudentProductivity();

  const items = useMemo(() => {
    const out = [];
    subjectTasks.forEach((task) => {
      (task.subtasks || []).forEach((s) => {
        out.push({
          taskId: task.id,
          stepId: s.id,
          title: s.title,
          completed: Boolean(s.completed)
        });
      });
    });
    return out;
  }, [subjectTasks]);

  const remaining = items.filter((i) => !i.completed).length;
  const visible = items.slice(0, maxVisible);
  const extraCount = Math.max(0, items.length - visible.length);

  return (
    <div className="dw-today-tile">
      <div className="dw-today-head">
        <div>
          <h2 className="dw-today-title">Today</h2>
          <span className="dw-today-date">21 December · {remaining} left</span>
        </div>
        <span className="dw-today-icon" aria-hidden="true">
          <CheckCheck size={17} strokeWidth={2.2} />
        </span>
      </div>

      <div className="dw-today-list">
        {visible.map((item) => (
          <button
            key={`${item.taskId}-${item.stepId}`}
            type="button"
            className={`dw-today-row ${item.completed ? 'is-done' : ''}`}
            onClick={() => toggleSubjectSubtask(item.taskId, item.stepId)}
          >
            <span className="dw-today-check">
              {item.completed && <Check size={10} strokeWidth={3} />}
            </span>
            <span className="dw-today-text">{item.title}</span>
          </button>
        ))}
      </div>

      <button type="button" className="dw-today-more" onClick={onOpenTasks}>
        {extraCount > 0 ? `${extraCount} more` : 'Open Tasks'}
      </button>
    </div>
  );
}

/**
 * Attendance Rings Widget powered by Bencho's 3D/Flat tilting BudgetDonut ring.
 * Warm editorial palette (zero purple, zero mint) with status metadata paired with color.
 */
export function AttendanceRingsWidget({ courses }) {
  const list = courses && courses.length >= 4 ? courses.slice(0, 4) : DEFAULT_RINGS;
  const avg = Math.round(
    list.reduce((sum, c) => sum + Number(c.pct ?? c.attendance ?? 0), 0) / Math.max(1, list.length)
  );

  const donutItems = list.map((c) => {
    const pct = Number(c.pct ?? c.attendance ?? 0);
    return {
      name: c.short,
      fullName: c.name,
      status: ringStatus(pct),
      amount: pct,
      hue: ringColor(pct, c.id)
    };
  });

  return (
    <BudgetDonut
      eyebrow="ATTENDANCE · 4 COURSES"
      title="Course Breakdown"
      items={donutItems}
      totalLabel={`${avg}%`}
      totalCaption="4-course avg"
      formatValue={(v) => `${Math.round(v)}%`}
      formatLegend={(item) => `${Math.round(item.amount)}%`}
      depth={22}
      hole={68}
      defaultView="3D"
      fluid
    />
  );
}
