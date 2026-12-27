'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import './by-subject-motion.css';

function useIsCompactViewport(breakpoint = 640) {
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= breakpoint : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => setIsCompact(window.innerWidth <= breakpoint);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [breakpoint]);

  return isCompact;
}

function formatYAxisLabel(value, maxChars) {
  const raw = String(value || '');
  return raw.length > maxChars ? `${raw.slice(0, maxChars - 1)}…` : raw;
}

function renderPctLabel(props) {
  const { x = 0, y = 0, width = 0, height = 0, value = '' } = props;
  return (
    <text
      x={x + width + 10}
      y={y + height / 2}
      dominantBaseline="central"
      fill="var(--text-primary)"
      fontSize={12}
      fontWeight={600}
      fontFamily="var(--font-mono)"
      style={{ pointerEvents: 'none', fontVariantNumeric: 'tabular-nums' }}
    >
      {value}
    </text>
  );
}

function CustomSubjectTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="menty-chart-tooltip">
      <div className="menty-chart-tooltip-title">
        {item.code ? `${item.code} · ${item.title}` : item.title}
      </div>
      <div className="menty-chart-tooltip-row">
        <span className="menty-chart-tooltip-dot" style={{ backgroundColor: item.barColor }} />
        <span>Attendance:</span>
        <strong
          className="menty-chart-tooltip-val"
          style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
        >
          {item.attendancePct}%
        </strong>
      </div>
      <div className="menty-chart-tooltip-row">
        <span>Logged classes:</span>
        <strong
          className="menty-chart-tooltip-val"
          style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
        >
          {item.totalLogs}
        </strong>
      </div>
      <div className="menty-chart-tooltip-row">
        <span>Students &lt; 65%:</span>
        <strong
          className="menty-chart-tooltip-val"
          style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
        >
          {item.below65Count}
        </strong>
      </div>
    </div>
  );
}

function getStatusMeta(pct) {
  if (pct >= 75) {
    return { label: 'On Track', tone: 'good', color: 'var(--status-success)' };
  }
  if (pct >= 65) {
    return { label: 'Watch', tone: 'warn', color: 'var(--status-warning)' };
  }
  return { label: 'Below 75%', tone: 'danger', color: 'var(--status-danger)' };
}

export default function BySubjectBarChart() {
  const [hostEl, setHostEl] = useState(null);
  const hostRef = useRef(null);
  const [subjects, setSubjects] = useState([]);
  const [viewMode, setViewMode] = useState('chart'); // 'chart' | 'list'
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'below75' | 'labs'
  const [sortMode, setSortMode] = useState('lowest'); // 'lowest' | 'highest' | 'code'
  const [expandedId, setExpandedId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const isCompact = useIsCompactViewport(640);

  useEffect(() => {
    const syncHost = () => {
      const el = document.getElementById('insightsBySubjectMount');
      if (el && el !== hostRef.current) {
        hostRef.current = el;
        setHostEl(el);
      } else if (hostRef.current && !hostRef.current.isConnected) {
        hostRef.current = el || null;
        setHostEl(el || null);
      }
    };
    syncHost();
    const id = setInterval(syncHost, 500);
    return () => clearInterval(id);
  }, []);

  const loadSubjects = useCallback(() => {
    setIsLoading(true);
    setLoadError('');
    fetch('/api/insights/subjects?semester=all')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        const list = Array.isArray(data?.subjects) ? data.subjects : [];
        setSubjects(list);
      })
      .catch(() => {
        setLoadError('Unable to load live subject attendance.');
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!hostEl) return undefined;
    loadSubjects();
    window.addEventListener('menty:persona-changed', loadSubjects);
    return () => window.removeEventListener('menty:persona-changed', loadSubjects);
  }, [hostEl, loadSubjects]);

  const chartData = useMemo(() => {
    let list = [...subjects];
    if (filterMode === 'below75') {
      list = list.filter((s) => Number(s.attendancePct) < 75);
    } else if (filterMode === 'labs') {
      list = list.filter((s) => Boolean(s.isLab));
    }

    if (sortMode === 'lowest') {
      list.sort((a, b) => Number(a.attendancePct) - Number(b.attendancePct));
    } else if (sortMode === 'highest') {
      list.sort((a, b) => Number(b.attendancePct) - Number(a.attendancePct));
    } else {
      list.sort((a, b) => String(a.code || '').localeCompare(String(b.code || '')));
    }

    return list.map((s, idx) => {
      const pct = Number(s.attendancePct) || 0;
      const status = getStatusMeta(pct);
      const displayLabel = s.code ? `${s.code} · ${s.title}` : s.title;
      return {
        ...s,
        rowKey: s.id || s.code || `subj-${idx}`,
        attendancePct: pct,
        pctLabel: `${pct}%`,
        displayLabel,
        barColor: status.color,
        statusLabel: status.label,
        statusTone: status.tone
      };
    });
  }, [subjects, filterMode, sortMode]);

  if (!hostEl) return null;

  const chartHeight = Math.max(220, chartData.length * 42 + 24);
  const yAxisWidth = isCompact ? 132 : 240;
  const maxYChars = isCompact ? 17 : 32;

  return createPortal(
    <section className="menty-chart-card menty-subject-full-card" aria-label="Attendance by Subject">
      <header className="menty-chart-header menty-subject-header">
        <div>
          <h3 className="menty-chart-title">By Subject</h3>
          <p className="menty-chart-desc">
            Live breakdown from class attendance logs ({chartData.length} {chartData.length === 1 ? 'subject' : 'subjects'})
          </p>
        </div>

        <div className="menty-subject-controls">
          <div className="menty-subject-tabs" role="tablist" aria-label="Subject view mode">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'chart'}
              className={`menty-subject-tab ${viewMode === 'chart' ? 'active' : ''}`}
              onClick={() => setViewMode('chart')}
            >
              Chart
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              className={`menty-subject-tab ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              Progress List
            </button>
          </div>

          <div className="roster-filter-pills" role="group" aria-label="Filter subjects">
            <button
              type="button"
              className={`roster-chip ${filterMode === 'all' ? 'active' : ''}`}
              onClick={() => setFilterMode('all')}
            >
              All ({subjects.length})
            </button>
            <button
              type="button"
              className={`roster-chip ${filterMode === 'below75' ? 'active' : ''}`}
              onClick={() => setFilterMode('below75')}
            >
              Below 75% ({subjects.filter((s) => Number(s.attendancePct) < 75).length})
            </button>
            <button
              type="button"
              className={`roster-chip ${filterMode === 'labs' ? 'active' : ''}`}
              onClick={() => setFilterMode('labs')}
            >
              Labs ({subjects.filter((s) => Boolean(s.isLab)).length})
            </button>
          </div>

          <select
            className="menty-chart-select"
            aria-label="Sort subjects"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value)}
          >
            <option value="lowest">Lowest First</option>
            <option value="highest">Highest First</option>
            <option value="code">Course Code</option>
          </select>
        </div>
      </header>

      <div className="menty-subject-chart-body">
        {loadError ? (
          <div className="menty-chart-loading" style={{ gap: '12px' }}>
            <span>{loadError}</span>
            <button type="button" className="menty-chart-select" onClick={loadSubjects}>
              Retry
            </button>
          </div>
        ) : isLoading && subjects.length === 0 ? (
          <div className="menty-chart-loading">Loading live subject attendance...</div>
        ) : chartData.length === 0 ? (
          <div className="menty-chart-loading">No subjects match this filter.</div>
        ) : viewMode === 'chart' ? (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart
              accessibilityLayer
              data={chartData}
              layout="vertical"
              margin={{ top: 6, right: 48, left: 4, bottom: 6 }}
              barCategoryGap={10}
            >
              <CartesianGrid horizontal={false} stroke="var(--border-subtle)" />
              <YAxis
                dataKey="displayLabel"
                type="category"
                width={yAxisWidth}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--text-secondary)', fontSize: 12.5, fontWeight: 500 }}
                tickFormatter={(val) => formatYAxisLabel(val, maxYChars)}
              />
              <XAxis dataKey="attendancePct" type="number" domain={[0, 100]} hide />
              <ReferenceLine
                x={75}
                stroke="var(--status-danger)"
                strokeDasharray="4 4"
                strokeOpacity={0.7}
              />
              <Tooltip cursor={false} content={<CustomSubjectTooltip />} />
              <Bar
                dataKey="attendancePct"
                radius={6}
                maxBarSize={28}
                minPointSize={4}
                isAnimationActive
                animationDuration={450}
                background={{ fill: 'var(--border-subtle)', fillOpacity: 0.35, radius: 6 }}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.rowKey} fill={entry.barColor} />
                ))}
                <LabelList dataKey="pctLabel" content={renderPctLabel} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="menty-subject-list" role="list">
            {chartData.map((item) => {
              const isExpanded = expandedId === item.rowKey;
              const delta = item.attendancePct - 75;
              const deltaText =
                item.totalLogs === 0
                  ? 'No classes logged yet'
                  : delta >= 0
                    ? `+${delta}% above 75% threshold`
                    : `${Math.abs(delta)}% below 75% threshold`;

              return (
                <div
                  key={item.rowKey}
                  className={`menty-subject-list-item ${isExpanded ? 'is-expanded' : ''}`}
                  role="listitem"
                >
                  <button
                    type="button"
                    className="menty-subject-list-trigger"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedId(isExpanded ? null : item.rowKey)}
                  >
                    <div className="menty-subject-list-meta">
                      {item.code && (
                        <span
                          className="menty-subject-code-pill"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {item.code}
                        </span>
                      )}
                      <span className="menty-subject-list-title">{item.title}</span>
                      {item.isLab && <span className="menty-subject-lab-tag">Lab</span>}
                    </div>

                    <div className="menty-subject-list-right">
                      <div className="menty-subject-progress-track" aria-hidden="true">
                        <div
                          className="menty-subject-progress-fill"
                          style={{
                            width: `${Math.max(0, Math.min(100, item.attendancePct))}%`,
                            backgroundColor: item.barColor
                          }}
                        />
                      </div>
                      <span
                        className="menty-subject-pct"
                        style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
                      >
                        {item.pctLabel}
                      </span>
                      <span className={`menty-subject-status-badge tone-${item.statusTone}`}>
                        {item.statusLabel}
                      </span>
                      <span className="menty-subject-chevron" aria-hidden="true">
                        {isExpanded ? '▾' : '▸'}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="menty-subject-breakdown">
                      <div className="menty-subject-breakdown-stat">
                        <span className="menty-subject-breakdown-label">Logged Classes</span>
                        <strong
                          className="menty-subject-breakdown-value"
                          style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
                        >
                          {item.totalLogs}
                        </strong>
                      </div>
                      <div className="menty-subject-breakdown-stat">
                        <span className="menty-subject-breakdown-label">Students &lt; 65%</span>
                        <strong
                          className="menty-subject-breakdown-value"
                          style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
                        >
                          {item.below65Count}
                        </strong>
                      </div>
                      <div className="menty-subject-breakdown-stat">
                        <span className="menty-subject-breakdown-label">Semester</span>
                        <strong
                          className="menty-subject-breakdown-value"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {item.semester ? `Sem ${item.semester}` : 'All'}
                        </strong>
                      </div>
                      <div className="menty-subject-breakdown-stat">
                        <span className="menty-subject-breakdown-label">Target Status</span>
                        <strong className="menty-subject-breakdown-value">{deltaText}</strong>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>,
    hostEl
  );
}
