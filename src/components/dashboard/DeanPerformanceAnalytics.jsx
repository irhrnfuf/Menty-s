'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MotionConfig, motion } from 'motion/react';
import DeanAttendanceTrajectory from './DeanAttendanceTrajectory.jsx';
import DeanCohortTreemap from './DeanCohortTreemap.jsx';
import {
  DepartmentPerformancePanel,
  MentorshipCadencePanel,
  RANGE_OPTIONS,
  RiskMappingPanel,
  useDeanAnalyticsData
} from './deanAnalyticsData.jsx';
import './dean-analytics.css';

/* ── Motion Primitive: AnimatedBackground Segmented Control ─────────────────
   Shared layoutId pill on critically damped spring (bounce: 0). */

function AnimatedSegmentedControl({ options, value, onChange }) {
  return (
    <div className="da-seg-group" role="tablist" aria-label="Analytics time range">
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`da-seg-btn ${active ? 'is-active' : ''}`}
            onClick={() => onChange(opt.id)}
          >
            {active && (
              <motion.span
                layoutId="dean-analytics-range-pill"
                className="da-seg-pill"
                transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
              />
            )}
            <span className="da-seg-label">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function DeanPerformanceAnalytics() {
  const [hostEl, setHostEl] = useState(null);
  const [range, setRange] = useState('semester');
  const { visibleSeries, windowStats, departments, mentorship, riskDist, totalStudents } =
    useDeanAnalyticsData(range);

  useEffect(() => {
    const syncHost = () => {
      const panel = document.getElementById('deanModAnalytics');
      if (!panel) {
        setHostEl(null);
        return;
      }
      panel.classList.add('da-react-active');
      let mount = panel.querySelector('#deanAnalyticsReactMount');
      if (!mount) {
        mount = document.createElement('div');
        mount.id = 'deanAnalyticsReactMount';
        panel.prepend(mount);
      }
      setHostEl((prev) => (prev === mount ? prev : mount));
    };
    syncHost();
    const id = window.setInterval(syncHost, 350);
    return () => window.clearInterval(id);
  }, []);

  if (!hostEl) return null;

  return createPortal(
    <MotionConfig reducedMotion="user">
      <div className="da-shell">
        {/* Top Toolbar: subtitle + AnimatedBackground segmented range control */}
        <div className="da-top-row">
          <p className="da-subtitle">
            Cohort attendance velocity, school-level resolution rates, and active mentorship throughput
          </p>
          <AnimatedSegmentedControl
            options={RANGE_OPTIONS}
            value={range}
            onChange={setRange}
          />
        </div>

        {/* 01: Full-Width Interactive Cohort Attendance Trajectory */}
        <DeanAttendanceTrajectory
          series={visibleSeries}
          rangeKey={range}
          windowStats={windowStats}
        />

        {/* 02: Full-Width Cohort Distribution Treemap (Tonal by School) */}
        <DeanCohortTreemap
          departments={departments}
          riskDist={riskDist}
          totalStudents={totalStudents}
        />

        {/* 03–05: Asymmetric Secondary Row */}
        <div className="da-secondary-grid">
          <DepartmentPerformancePanel departments={departments} />
          <div className="da-right-stack">
            <MentorshipCadencePanel mentorship={mentorship} />
            <RiskMappingPanel riskDist={riskDist} />
          </div>
        </div>
      </div>
    </MotionConfig>,
    hostEl
  );
}
