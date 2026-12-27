'use client';

/* ==========================================================================
   Student Productivity & Focus — Bklit UI Heatmap Chart (Warm Terracotta)
   12-Week Study Consistency with interactive cell tooltips & legend filter.
   ========================================================================== */

import { createContext, useContext, useMemo, useState } from 'react';
import { useStudentProductivity } from '../../hooks/useStudentProductivity.js';
import './productivity-focus-heatmap.css';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKS = Array.from({ length: 12 }, (_, i) => `W${i + 1}`);

const BUCKETS = [
  { level: 0, label: 'Rest', range: '0 min' },
  { level: 1, label: 'Light', range: '1–30 min' },
  { level: 2, label: 'Steady', range: '31–60 min' },
  { level: 3, label: 'Deep Work', range: '61–90 min' },
  { level: 4, label: 'Peak Focus', range: '90+ min' }
];

function buildFocusHeatmapData(liveDoneTasks = 0) {
  const seed = [
    1, 2, 3, 2, 1, 0, 1,
    2, 3, 2, 4, 2, 1, 0,
    1, 2, 4, 3, 3, 1, 1,
    0, 2, 3, 3, 2, 2, 1,
    2, 3, 4, 2, 3, 1, 0,
    1, 1, 2, 3, 4, 2, 1,
    2, 4, 3, 4, 3, 1, 1,
    3, 2, 2, 3, 2, 0, 1,
    1, 3, 4, 3, 4, 2, 1,
    2, 3, 3, 4, 3, 2, 1,
    2, 4, 3, 2, 4, 1, 2,
    3, 3, 4, 4, 3, 2, 0
  ];
  const cells = [];
  for (let w = 0; w < 12; w += 1) {
    for (let d = 0; d < 7; d += 1) {
      const idx = w * 7 + d;
      let level = seed[idx] ?? 1;
      if (w === 11 && d === 4 && liveDoneTasks > 0) {
        level = Math.min(4, Math.max(level, Math.ceil(liveDoneTasks / 2)));
      }
      const minutes =
        level === 0
          ? 0
          : level === 1
            ? 20 + ((idx * 7) % 10)
            : level === 2
              ? 42 + ((idx * 11) % 16)
              : level === 3
                ? 72 + ((idx * 13) % 18)
                : 98 + ((idx * 9) % 28);
      const tasks = level === 0 ? 0 : Math.max(1, level + (idx % 2 === 0 ? 1 : 0));
      cells.push({
        id: `${w}-${d}`,
        weekIdx: w,
        dayIdx: d,
        week: WEEKS[w],
        day: DAYS[d],
        level,
        minutes,
        tasks
      });
    }
  }
  return cells;
}

const HeatmapCtx = createContext(null);

function HeatmapInteractionProvider({ children }) {
  const [hoveredCell, setHoveredCell] = useState(null);
  const [hoveredLevel, setHoveredLevel] = useState(null);
  const [pinnedLevel, setPinnedLevel] = useState(null);

  const activeLevel = hoveredLevel !== null ? hoveredLevel : pinnedLevel;

  const value = useMemo(
    () => ({
      hoveredCell,
      setHoveredCell,
      hoveredLevel,
      setHoveredLevel,
      pinnedLevel,
      setPinnedLevel,
      activeLevel
    }),
    [hoveredCell, hoveredLevel, pinnedLevel, activeLevel]
  );

  return <HeatmapCtx.Provider value={value}>{children}</HeatmapCtx.Provider>;
}

function HeatmapInteractionBoundary({ children }) {
  const { setHoveredCell, setHoveredLevel } = useContext(HeatmapCtx);
  return (
    <div
      className="pfh-boundary"
      onPointerLeave={() => {
        setHoveredCell(null);
        setHoveredLevel(null);
      }}
    >
      {children}
    </div>
  );
}

function HeatmapChart({ data }) {
  const { hoveredCell, setHoveredCell, activeLevel } = useContext(HeatmapCtx);

  const tooltipStyle = hoveredCell
    ? {
        left: `${((hoveredCell.weekIdx + 0.5) / 12) * 100}%`,
        top: `${(hoveredCell.dayIdx / 7) * 100}%`
      }
    : null;

  const tooltipAlign = hoveredCell
    ? hoveredCell.weekIdx <= 1
      ? 'is-left'
      : hoveredCell.weekIdx >= 10
        ? 'is-right'
        : 'is-center'
    : 'is-center';

  const bucketInfo = hoveredCell ? BUCKETS[hoveredCell.level] : null;

  return (
    <div className="pfh-chart-frame">
      <div className="pfh-yaxis" aria-hidden="true">
        {DAYS.map((day) => (
          <span key={day} className="pfh-axis-lbl">
            {day}
          </span>
        ))}
      </div>

      <div className="pfh-plot-col">
        <div className="pfh-grid-wrap">
          <div className="pfh-cells-grid" role="grid" aria-label="12-week focus momentum heatmap">
            {data.map((cell) => {
              const isHovered = hoveredCell?.id === cell.id;
              const isDimmedByLevel = activeLevel !== null && cell.level !== activeLevel;
              const isDimmedByHover = hoveredCell !== null && !isHovered && activeLevel === null;

              return (
                <button
                  key={cell.id}
                  type="button"
                  role="gridcell"
                  className={`pfh-cell is-lvl-${cell.level} ${isHovered ? 'is-hovered' : ''} ${isDimmedByLevel ? 'is-dim-level' : ''} ${isDimmedByHover ? 'is-dim-hover' : ''}`}
                  style={{
                    gridColumn: cell.weekIdx + 1,
                    gridRow: cell.dayIdx + 1
                  }}
                  aria-label={`${cell.day}, ${cell.week}: ${cell.minutes} focus minutes, ${cell.tasks} tasks (${BUCKETS[cell.level].label})`}
                  onPointerEnter={() => setHoveredCell(cell)}
                  onFocus={() => setHoveredCell(cell)}
                  onBlur={() => setHoveredCell((prev) => (prev?.id === cell.id ? null : prev))}
                />
              );
            })}
          </div>

          {hoveredCell && tooltipStyle && (
            <div className={`pfh-tooltip ${tooltipAlign}`} style={tooltipStyle} aria-live="polite">
              <div className="pfh-tt-head">
                <span>
                  {hoveredCell.day} · {hoveredCell.week}
                </span>
                <span className={`pfh-tt-dot is-lvl-${hoveredCell.level}`} />
              </div>
              <div className="pfh-tt-main">
                <strong>{hoveredCell.minutes} min</strong>
                <span>
                  {hoveredCell.tasks} {hoveredCell.tasks === 1 ? 'task' : 'tasks'}
                </span>
              </div>
              <div className="pfh-tt-foot">{bucketInfo?.label}</div>
            </div>
          )}
        </div>

        <div className="pfh-xaxis" aria-hidden="true">
          {WEEKS.map((wk) => (
            <span
              key={wk}
              className={`pfh-axis-lbl ${hoveredCell?.week === wk ? 'is-active' : ''}`}
            >
              {wk}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function HeatmapLegend() {
  const { hoveredLevel, setHoveredLevel, pinnedLevel, setPinnedLevel, activeLevel } =
    useContext(HeatmapCtx);

  return (
    <div className="pfh-legend-row">
      <span className="pfh-legend-hint">
        {pinnedLevel !== null
          ? `Filtering: ${BUCKETS[pinnedLevel].label} (${BUCKETS[pinnedLevel].range}) · Click again to clear`
          : hoveredLevel !== null
            ? `${BUCKETS[hoveredLevel].label} · ${BUCKETS[hoveredLevel].range}`
            : 'Hover or click a swatch to isolate intensity'}
      </span>

      <div className="pfh-legend-swatches" role="group" aria-label="Focus intensity legend">
        <span className="pfh-legend-end">Less</span>
        {BUCKETS.map((b) => {
          const isPinned = pinnedLevel === b.level;
          const isDimmed = activeLevel !== null && activeLevel !== b.level;
          return (
            <button
              key={b.level}
              type="button"
              className={`pfh-legend-swatch is-lvl-${b.level} ${isPinned ? 'is-pinned' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
              aria-label={`Filter by ${b.label} (${b.range})`}
              aria-pressed={isPinned}
              title={`${b.label} (${b.range})`}
              onPointerEnter={() => setHoveredLevel(b.level)}
              onPointerLeave={() => setHoveredLevel(null)}
              onClick={() => setPinnedLevel((prev) => (prev === b.level ? null : b.level))}
            />
          );
        })}
        <span className="pfh-legend-end">More</span>
      </div>
    </div>
  );
}

export default function ProductivityFocusHeatmap() {
  const { subjectTasks } = useStudentProductivity();

  const liveDoneTasks = useMemo(() => {
    let done = 0;
    (subjectTasks || []).forEach((t) => {
      (t.subtasks || []).forEach((s) => {
        if (s.completed) done += 1;
      });
    });
    return done;
  }, [subjectTasks]);

  const data = useMemo(() => buildFocusHeatmapData(liveDoneTasks), [liveDoneTasks]);

  const stats = useMemo(() => {
    const totalMin = data.reduce((acc, c) => acc + c.minutes, 0);
    const activeDays = data.filter((c) => c.level > 0).length;
    const peakDays = data.filter((c) => c.level === 4).length;
    return {
      hours: (totalMin / 60).toFixed(1),
      activeDays,
      peakDays
    };
  }, [data]);

  return (
    <section className="pfh-card" aria-label="12-Week Study Consistency Heatmap">
      <div className="pfh-head">
        <div>
          <span className="pfh-kicker">01 · FOCUS &amp; TASK MOMENTUM</span>
          <h2 className="pfh-title">12-Week Study Consistency</h2>
        </div>

        <div className="pfh-kpi-row">
          <div className="pfh-kpi">
            <strong>{stats.hours}h</strong>
            <span>Focus logged</span>
          </div>
          <div className="pfh-kpi">
            <strong>{stats.activeDays}/84</strong>
            <span>Active days</span>
          </div>
          <div className="pfh-kpi">
            <strong>{stats.peakDays}</strong>
            <span>Peak sessions</span>
          </div>
        </div>
      </div>

      <HeatmapInteractionProvider>
        <HeatmapInteractionBoundary>
          <HeatmapChart data={data} />
          <HeatmapLegend />
        </HeatmapInteractionBoundary>
      </HeatmapInteractionProvider>
    </section>
  );
}
