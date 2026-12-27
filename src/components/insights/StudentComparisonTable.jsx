'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Table,
  pixel,
  proportional,
  useTableGroupedRows,
  useTableStickyColumns
} from '@astryxdesign/core/Table';
import { Selector } from '@astryxdesign/core/Selector';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Switch } from '@astryxdesign/core/Switch';
import { Button } from '@astryxdesign/core/Button';
import { Heading, Text } from '@astryxdesign/core/Text';
import AddStudentSearchBar from './AddStudentSearchBar.jsx';

const GROUP_ORDER = ['Attendance & Standing', 'Coursework & Labs', 'Engagement & Mentoring'];

function getLatestAttendance(student) {
  const hist = Array.isArray(student?.attendanceHistory) ? student.attendanceHistory : [];
  if (hist.length > 0) return Number(hist[hist.length - 1]?.pct) || 0;
  return Number(student?.attendance ?? 75);
}

function getAttendanceTrendDelta(student) {
  const hist = Array.isArray(student?.attendanceHistory) ? student.attendanceHistory : [];
  if (hist.length < 2) return 0;
  return (Number(hist[hist.length - 1]?.pct) || 0) - (Number(hist[0]?.pct) || 0);
}

function getMissedCount(student) {
  const list = Array.isArray(student?.assignments) ? student.assignments : [];
  return list.filter((a) => a.status === 'missed').length;
}

function getCompletedCount(student) {
  const list = Array.isArray(student?.assignments) ? student.assignments : [];
  return list.filter((a) => a.status === 'submitted' || a.status === 'completed').length;
}

const TABULAR_MONO_STYLE = {
  fontFamily: 'var(--font-mono)',
  fontVariantNumeric: 'tabular-nums'
};

const METRIC_ROWS = [
  {
    id: 'overall-attendance',
    group: 'Attendance & Standing',
    label: 'Overall Attendance',
    better: 'higher',
    numericValue: (s) => getLatestAttendance(s),
    render: (s, isBest) => {
      const pct = getLatestAttendance(s);
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
          <span
            style={{
              ...TABULAR_MONO_STYLE,
              fontWeight: isBest ? 700 : 500,
              color: isBest ? 'var(--status-success)' : 'inherit'
            }}
          >
            {pct}%
          </span>
          <ProgressBar value={pct} max={100} size="sm" />
        </div>
      );
    }
  },
  {
    id: 'shortfall-75',
    group: 'Attendance & Standing',
    label: 'Shortfall to 75%',
    better: 'lower',
    numericValue: (s) => Math.max(0, 75 - getLatestAttendance(s)),
    render: (s, isBest) => {
      const gap = Math.max(0, 75 - getLatestAttendance(s));
      return (
        <span
          style={{
            ...TABULAR_MONO_STYLE,
            fontWeight: isBest ? 700 : 500,
            color: gap === 0 ? 'var(--status-success)' : 'var(--status-danger)'
          }}
        >
          {gap === 0 ? '0% (Compliant)' : `-${gap}%`}
        </span>
      );
    }
  },
  {
    id: 'trend-delta',
    group: 'Attendance & Standing',
    label: '6-Week Trend',
    better: 'higher',
    numericValue: (s) => getAttendanceTrendDelta(s),
    render: (s, isBest) => {
      const delta = getAttendanceTrendDelta(s);
      const sign = delta > 0 ? '+' : '';
      return (
        <span
          style={{
            ...TABULAR_MONO_STYLE,
            fontWeight: isBest ? 700 : 500,
            color: delta >= 0 ? 'var(--status-success)' : 'var(--status-warning)'
          }}
        >
          {sign}{delta}%
        </span>
      );
    }
  },
  {
    id: 'standing-status',
    group: 'Attendance & Standing',
    label: 'Mentoring Status',
    render: (s) => {
      const st = s?.status === 'followed_up' ? 'Followed Up' : s?.status === 'needs_attention' ? 'Needs Attention' : 'On Track';
      return <span>{st}</span>;
    }
  },
  {
    id: 'missed-labs',
    group: 'Coursework & Labs',
    label: 'Missed Labs / Files',
    better: 'lower',
    numericValue: (s) => getMissedCount(s),
    render: (s, isBest) => {
      const missed = getMissedCount(s);
      return (
        <span
          style={{
            ...TABULAR_MONO_STYLE,
            fontWeight: isBest ? 700 : 500,
            color: isBest ? 'var(--status-success)' : 'inherit'
          }}
        >
          {missed}
        </span>
      );
    }
  },
  {
    id: 'completed-tasks',
    group: 'Coursework & Labs',
    label: 'Submitted Assignments',
    better: 'higher',
    numericValue: (s) => getCompletedCount(s),
    render: (s, isBest) => {
      const done = getCompletedCount(s);
      return (
        <span
          style={{
            ...TABULAR_MONO_STYLE,
            fontWeight: isBest ? 700 : 500,
            color: isBest ? 'var(--status-success)' : 'inherit'
          }}
        >
          {done}
        </span>
      );
    }
  },
  {
    id: 'course-program',
    group: 'Coursework & Labs',
    label: 'Course & Semester',
    render: (s) => <span>{s?.course || 'BCA · Semester 4'}</span>
  },
  {
    id: 'priority-tier',
    group: 'Engagement & Mentoring',
    label: 'Priority Tier',
    render: (s) => {
      const prio = String(s?.priority || (s?.status === 'needs_attention' ? 'high' : 'normal')).toUpperCase();
      return (
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', letterSpacing: '0.06em' }}>
          {prio}
        </span>
      );
    }
  },
  {
    id: 'class-status',
    group: 'Engagement & Mentoring',
    label: 'Live Class Status',
    render: (s) => (
      <span>{s?.currentClass?.inSession ? `In Class (${s.currentClass.name || 'Lecture'})` : 'Class-Free'}</span>
    )
  },
  {
    id: 'primary-reason',
    group: 'Engagement & Mentoring',
    label: 'Primary Indicator',
    render: (s) => <span style={{ fontSize: '12px' }}>{s?.reason || 'Regular standing'}</span>
  }
];

export default function StudentComparisonTable() {
  const [hostEl, setHostEl] = useState(null);
  const hostRef = useRef(null);

  const [students, setStudents] = useState([]);
  const [slots, setSlots] = useState([]);
  const [isHighlightOn, setIsHighlightOn] = useState(true);
  const [collapsedGroups, setCollapsedGroups] = useState(() => new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const syncHost = () => {
      const el = document.getElementById('insightsComparisonTableMount');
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
    setLoadError('');
    fetch('/api/students')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        const list = Array.isArray(data?.students) ? data.students : Array.isArray(data) ? data : [];
        if (list.length > 0) {
          setStudents(list);
          setSlots((prev) => prev.filter((id) => list.some((s) => s.id === id)));
        }
      })
      .catch(() => {
        setLoadError('Unable to load cohort comparison data right now.');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!hostEl) return undefined;
    loadStudents();
    window.addEventListener('menty:persona-changed', loadStudents);
    return () => window.removeEventListener('menty:persona-changed', loadStudents);
  }, [hostEl, loadStudents]);

  const toggleGroup = useCallback((groupKey) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupKey)) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  }, []);

  const selectSlot = useCallback((index, nextStudentId) => {
    setSlots((prev) => prev.map((id, idx) => (idx === index ? nextStudentId : id)));
  }, []);

  const removeSlot = useCallback((index) => {
    setSlots((prev) => prev.filter((_, idx) => idx !== index));
  }, []);

  const visibleStudents = useMemo(
    () => slots.map((id) => students.find((s) => s.id === id)).filter(Boolean),
    [slots, students]
  );

  // Scope best-in-row highlights strictly to the currently selected students
  const bestByRow = useMemo(() => {
    const map = {};
    if (visibleStudents.length === 0) return map;
    for (const row of METRIC_ROWS) {
      if (!row.better || typeof row.numericValue !== 'function') continue;
      const vals = visibleStudents.map((s) => row.numericValue(s));
      const extreme = row.better === 'higher' ? Math.max(...vals) : Math.min(...vals);
      map[row.id] = new Set(
        visibleStudents.filter((s) => row.numericValue(s) === extreme).map((s) => s.id)
      );
    }
    return map;
  }, [visibleStudents]);

  const nextAvailableStudent = useMemo(
    () => students.find((s) => !slots.includes(s.id)) || null,
    [students, slots]
  );

  const columns = useMemo(() => {
    const metricCol = {
      key: 'metric',
      header: 'Metric / Criterion',
      width: pixel(210),
      renderCell: (row) => <span style={{ fontWeight: 600 }}>{row.label}</span>
    };

    const studentCols = slots.map((studentId, index) => {
      const student = students.find((s) => s.id === studentId);
      const options = students.map((s) => ({
        value: s.id,
        label: s.rollNo ? `${s.name} (${s.rollNo})` : s.name,
        isDisabled: slots.includes(s.id) && s.id !== studentId
      }));

      return {
        key: `slot-${index}`,
        width: proportional(1, { minWidth: 195 }),
        header: (
          <div style={{ width: '100%' }}>
            <Selector
              options={options}
              hasClear
              value={studentId}
              onChange={(next) => (next == null ? removeSlot(index) : selectSlot(index, next))}
              aria-label={`Select student ${index + 1}`}
            />
          </div>
        ),
        renderCell: (row) => {
          if (!student) return <span>—</span>;
          const isBest = isHighlightOn && Boolean(bestByRow[row.id]?.has(student.id));
          return row.render(student, isBest);
        }
      };
    });

    return [metricCol, ...studentCols];
  }, [slots, students, isHighlightOn, bestByRow, selectSlot, removeSlot]);

  const grouped = useTableGroupedRows({
    data: METRIC_ROWS,
    groupBy: (row) => row.group,
    groupOrder: GROUP_ORDER,
    collapsedGroups,
    onToggleGroup: toggleGroup,
    getRowKey: (row) => row.id,
    renderGroupHeader: (groupKey) => (
      <Heading level={3} accessibilityLevel={2}>
        {groupKey}
      </Heading>
    )
  });

  const sticky = useTableStickyColumns({ startKeys: ['metric'] });

  if (!hostEl || students.length === 0) return null;

  return createPortal(
    <div className="insights-panel" style={{ marginTop: '20px' }}>
      <div className="insights-panel-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 className="panel-title">Compare Students Side-by-Side</h3>
          <p className="panel-sub">Select 2–4 mentees to benchmark attendance, coursework, and risk indicators.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <Switch
            label="Highlight best"
            size="sm"
            value={isHighlightOn}
            onChange={setIsHighlightOn}
          />
          <AddStudentSearchBar
            availableStudents={students.filter((s) => !slots.includes(s.id))}
            disabled={slots.length >= 4 || !nextAvailableStudent}
            onSelectStudent={(id) => {
              if (id && slots.length < 4 && !slots.includes(id)) {
                setSlots((prev) => [...prev, id]);
              }
            }}
          />
        </div>
      </div>

      {loadError ? (
        <div
          role="alert"
          style={{
            padding: '16px 18px',
            borderRadius: '12px',
            border: '1px solid var(--status-danger)',
            background: 'var(--status-danger-background)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          <Text color="primary">{loadError}</Text>
          <Button label="Retry" variant="secondary" onClick={loadStudents} />
        </div>
      ) : isLoading && students.length === 0 ? (
        <div style={{ padding: '24px 20px', textAlign: 'center' }}>
          <Text color="secondary">Loading cohort comparison data...</Text>
        </div>
      ) : slots.length === 0 ? (
        <div
          style={{
            padding: '28px 20px',
            borderRadius: 'var(--radius-card, 12px)',
            border: '1px dashed var(--border-secondary)',
            background: 'var(--background-secondary)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <Text color="secondary">
            No students added yet. Choose a student below or click <strong>Add student</strong> to start comparing.
          </Text>
          <div style={{ width: '280px', maxWidth: '100%' }}>
            <Selector
              options={students.map((s) => ({
                value: s.id,
                label: s.rollNo ? `${s.name} (${s.rollNo})` : s.name
              }))}
              placeholder="Pick a student to add..."
              value={null}
              onChange={(next) => {
                if (next) setSlots([next]);
              }}
              aria-label="Add first student to compare"
            />
          </div>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <Table
            data={grouped.data}
            columns={columns}
            idKey={grouped.idKey}
            density="spacious"
            dividers="grid"
            plugins={{ grouped: grouped.plugin, sticky }}
          />
        </div>
      )}
    </div>,
    hostEl
  );
}
