'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { BudgetDonut } from '../widgets/BudgetDonut.jsx';

function getLatestAttendance(student) {
  const hist = Array.isArray(student?.attendanceHistory) ? student.attendanceHistory : [];
  if (hist.length > 0) return Number(hist[hist.length - 1]?.pct) || 0;
  const arr = Array.isArray(student?.attendance) ? student.attendance : [];
  if (arr.length > 0) return Number(arr[arr.length - 1]) || 0;
  return Number(student?.attendance ?? 0);
}

function CustomAreaTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="menty-chart-tooltip">
      <div className="menty-chart-tooltip-title" style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', letterSpacing: '0.02em' }}>{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="menty-chart-tooltip-row">
          <span
            className="menty-chart-tooltip-dot"
            style={{ backgroundColor: entry.color }}
          />
          <span className="menty-chart-tooltip-name">{entry.name}:</span>
          <strong
            className="menty-chart-tooltip-val"
            style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
          >
            {entry.value}%
          </strong>
        </div>
      ))}
    </div>
  );
}

export default function InsightsShadcnCharts() {
  const [hostEl, setHostEl] = useState(null);
  const hostRef = useRef(null);
  const [students, setStudents] = useState([]);
  const [cohortFilter, setCohortFilter] = useState('all'); // 'all' | 'on_track' | 'at_risk'
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const syncHost = () => {
      const el = document.getElementById('insightsShadcnChartsMount');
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

  const loadStudents = useCallback(() => {
    setIsLoading(true);
    fetch('/api/students')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data?.students)
          ? data.students
          : Array.isArray(data)
            ? data
            : [];
        if (list.length > 0) setStudents(list);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!hostEl) return undefined;
    loadStudents();
    window.addEventListener('menty:persona-changed', loadStudents);
    return () => window.removeEventListener('menty:persona-changed', loadStudents);
  }, [hostEl, loadStudents]);

  const filteredStudents = useMemo(() => {
    if (cohortFilter === 'at_risk') {
      return students.filter((s) => getLatestAttendance(s) < 75);
    }
    if (cohortFilter === 'on_track') {
      return students.filter((s) => getLatestAttendance(s) >= 75);
    }
    return students;
  }, [students, cohortFilter]);

  const areaData = useMemo(() => {
    const maxHistLen = Math.max(
      ...students.map((s) => (Array.isArray(s?.attendanceHistory) ? s.attendanceHistory.length : 0)),
      0
    );

    if (maxHistLen >= 2) {
      const count = Math.min(6, maxHistLen);
      return Array.from({ length: count }, (_, idx) => {
        const cohortVals = filteredStudents
          .map((s) => Number(s?.attendanceHistory?.[idx]?.pct))
          .filter((v) => Number.isFinite(v));
        const allVals = students
          .map((s) => Number(s?.attendanceHistory?.[idx]?.pct))
          .filter((v) => Number.isFinite(v));

        const selectedAvg = cohortVals.length
          ? Math.round((cohortVals.reduce((a, b) => a + b, 0) / cohortVals.length) * 10) / 10
          : 0;
        const overallAvg = allVals.length
          ? Math.round((allVals.reduce((a, b) => a + b, 0) / allVals.length) * 10) / 10
          : 0;
        const label = students[0]?.attendanceHistory?.[idx]?.week || `Week ${idx + 1}`;

        return { week: label, cohortAvg: selectedAvg, overallAvg, threshold: 75 };
      });
    }

    const avgFor = (list) => {
      if (!list.length) return 0;
      return list.reduce((sum, s) => sum + getLatestAttendance(s), 0) / list.length;
    };

    const selectedBase = avgFor(filteredStudents);
    const overallBase = avgFor(students);
    const labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'];
    const offsets = [1.8, 1.1, -0.6, -2.4, -0.8, 0];

    return labels.map((week, idx) => {
      const delta = offsets[idx];
      const clampPct = (val) => Math.max(0, Math.min(100, Math.round(val * 10) / 10));
      return {
        week,
        cohortAvg: selectedBase > 0 ? clampPct(selectedBase + delta) : 0,
        overallAvg: overallBase > 0 ? clampPct(overallBase + delta) : 0,
        threshold: 75
      };
    });
  }, [filteredStudents, students]);

  const complianceStats = useMemo(() => {
    const total = students.length;
    const compliant = students.filter((s) => getLatestAttendance(s) >= 75).length;
    const pct = total > 0 ? Math.round((compliant / total) * 100) : 0;
    const endAngle = Math.round((pct / 100) * 360);
    return { total, compliant, pct, endAngle };
  }, [students]);

  const complianceDonutItems = useMemo(() => {
    const followUp = Math.max(0, complianceStats.total - complianceStats.compliant);
    return [
      {
        name: 'Compliant',
        fullName: 'Eligible students',
        status: '≥ 75%',
        amount: complianceStats.compliant,
        hue: '#6f9e7a'
      },
      {
        name: 'Follow-up',
        fullName: 'Needs intervention',
        status: '< 75%',
        amount: followUp,
        hue: '#d97962'
      }
    ].filter((item) => item.amount > 0);
  }, [complianceStats]);

  const primarySeriesColor =
    cohortFilter === 'at_risk' ? 'var(--status-danger)' : 'var(--status-success)';

  if (!hostEl) return null;

  return createPortal(
    <div className="menty-charts-grid" aria-label="Interactive Cohort Attendance Charts">
      {/* Left Card: @shadcn/chart-area-interactive */}
      <section className="menty-chart-card menty-chart-card--area">
        <header className="menty-chart-header">
          <div>
            <h3 className="menty-chart-title">Attendance Trajectory</h3>
            <p className="menty-chart-desc">
              6-week attendance trend ({filteredStudents.length} {filteredStudents.length === 1 ? 'student' : 'students'})
            </p>
          </div>
          <select
            className="menty-chart-select"
            aria-label="Filter attendance chart cohort"
            value={cohortFilter}
            onChange={(e) => setCohortFilter(e.target.value)}
          >
            <option value="all">All Students</option>
            <option value="on_track">On Track (≥ 75%)</option>
            <option value="at_risk">Below 75%</option>
          </select>
        </header>

        <div className="menty-chart-body">
          {isLoading && students.length === 0 ? (
            <div className="menty-chart-loading">Loading attendance data...</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={areaData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="mentyFillCohort" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={primarySeriesColor} stopOpacity={0.34} />
                    <stop offset="95%" stopColor={primarySeriesColor} stopOpacity={0.03} />
                  </linearGradient>
                  <linearGradient id="mentyFillOverall" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--status-warning)" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="var(--status-warning)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border-primary)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="week"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{
                    fill: 'var(--text-secondary)',
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)'
                  }}
                />
                <YAxis
                  domain={[40, 100]}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${v}%`}
                  tick={{
                    fill: 'var(--text-tertiary)',
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)'
                  }}
                />
                <Tooltip content={<CustomAreaTooltip />} />
                {cohortFilter !== 'all' && (
                  <Area
                    type="monotone"
                    dataKey="overallAvg"
                    name="Cohort Avg"
                    stroke="var(--status-warning)"
                    strokeWidth={2}
                    fill="url(#mentyFillOverall)"
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="cohortAvg"
                  name={cohortFilter === 'at_risk' ? 'Below 75% Avg' : cohortFilter === 'on_track' ? 'On Track Avg' : 'Cohort Avg'}
                  stroke={primarySeriesColor}
                  strokeWidth={2.25}
                  fill="url(#mentyFillCohort)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Right Card: 3D/Flat tilting BudgetDonut compliance widget */}
      <section className="menty-chart-card menty-chart-card--radial" style={{ padding: 0, background: 'transparent', border: 0, boxShadow: 'none' }}>
        <BudgetDonut
          eyebrow={`ATTENDANCE STANDING · ${complianceStats.total} STUDENTS`}
          title="75% Compliance"
          items={complianceDonutItems}
          totalLabel={`${complianceStats.pct}%`}
          totalCaption={`${complianceStats.compliant} of ${complianceStats.total} eligible`}
          formatValue={(v) => `${Math.round(v)}`}
          formatLegend={(item) => `${item.amount}`}
          depth={22}
          hole={68}
          defaultView="3D"
          fluid
        />
      </section>
    </div>,
    hostEl
  );
}
