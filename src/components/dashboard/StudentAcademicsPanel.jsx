'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

const COURSE_SESSION_MAP = {
  BCA401: '9:30 AM · Lab 3B',
  BCA402: '11:15 AM · CC-2',
  BCA403: '2:00 PM · LH-104',
  BCA404: '3:30 PM · LH-202'
};

const FALLBACK_SLOTS = [
  '9:30 AM · Lab 3B',
  '11:15 AM · CC-2',
  '2:00 PM · LH-104',
  '3:30 PM · LH-202'
];

const ACADEMICS_TOKEN_STYLE = {
  '--acad-paper': 'var(--background-primary)',
  '--acad-surface': 'var(--card-background)',
  '--acad-surface-alt': 'var(--background-secondary)',
  '--acad-ink': 'var(--text-primary)',
  '--acad-ink-muted': 'var(--text-secondary)',
  '--acad-ink-subtle': 'var(--text-tertiary)',
  '--acad-line': 'var(--border-primary)',
  '--acad-line-strong': 'var(--border-secondary)',
  '--acad-sage': 'var(--status-success)',
  '--acad-terracotta': 'var(--status-danger)',
  '--acad-ochre': 'var(--status-warning)',
  '--acad-font-serif': 'var(--font-serif)',
  '--acad-font-sans': 'var(--font-sans)',
  '--acad-font-mono': 'var(--font-mono)'
};

function computeCourseMetrics(course, idx = 0) {
  const conducted = Number(course.total ?? 24);
  const attended = Number(
    course.present ?? Math.round(conducted * (parseInt(course.attendance, 10) / 100 || 0))
  );
  const missed = Math.max(0, conducted - attended);
  const pct =
    conducted > 0
      ? Math.round((attended / conducted) * 1000) / 10
      : parseInt(course.attendance, 10) || 0;
  const roundedPct = Math.round(pct);
  const isSafe = pct >= 75;
  const neededFor75 = isSafe
    ? 0
    : Math.max(1, Math.ceil((0.75 * conducted - attended) / 0.25));
  const skipsLeft = isSafe
    ? Math.max(0, Math.floor((attended - 0.75 * conducted) / 0.75))
    : 0;
  const nextOnePct =
    conducted + 1 > 0
      ? Math.round(((attended + 1) / (conducted + 1)) * 1000) / 10
      : pct;
  const nextSession =
    course.nextSession ||
    COURSE_SESSION_MAP[course.code] ||
    FALLBACK_SLOTS[idx % FALLBACK_SLOTS.length];

  return {
    ...course,
    conducted,
    attended,
    missed,
    pct,
    roundedPct,
    isSafe,
    tone: isSafe ? 'safe' : pct >= 65 ? 'warn' : 'danger',
    neededFor75,
    skipsLeft,
    nextOnePct,
    nextSession
  };
}

function SegmentedBlockMeter({ attended, missed, simulated = 0, compact = false }) {
  const totalPast = attended + missed;
  const maxPast = compact ? 10 : 16;
  const pastBlocks = Math.min(totalPast, maxPast);
  const filledCount =
    totalPast > 0 ? Math.round((attended / totalPast) * pastBlocks) : 0;
  const maxSim = compact ? 6 : 10;
  const simCount = Math.min(simulated, maxSim);

  return (
    <div
      className={`wm-block-meter ${compact ? 'compact' : ''}`}
      aria-label={`${attended} attended, ${missed} missed${simulated ? `, +${simulated} simulated` : ''}`}
    >
      {pastBlocks === 0 && simCount === 0 ? (
        <span className="wm-block empty" />
      ) : (
        <>
          {Array.from({ length: pastBlocks }).map((_, i) => (
            <span
              key={`p-${i}`}
              className={`wm-block ${i < filledCount ? 'present' : 'missed'}`}
            />
          ))}
          {Array.from({ length: simCount }).map((_, i) => (
            <span key={`s-${i}`} className="wm-block simulated" />
          ))}
          {simulated > simCount && (
            <span className="wm-block-more">+{simulated - simCount}</span>
          )}
        </>
      )}
    </div>
  );
}

export default function StudentAcademicsPanel() {
  const [hostEl, setHostEl] = useState(null);
  const [rawCourses, setRawCourses] = useState(() =>
    typeof window !== 'undefined' && Array.isArray(window.__mentyStudentCourses)
      ? window.__mentyStudentCourses
      : []
  );
  const [selectedCode, setSelectedCode] = useState('');
  const [futureClasses, setFutureClasses] = useState(6);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'below75' | 'safe'
  const [sortMode, setSortMode] = useState('lowest'); // 'lowest' | 'highest' | 'code'
  const [expandedCode, setExpandedCode] = useState('');

  useEffect(() => {
    const syncHost = () => {
      const el = document.getElementById('studentAcademicsMount');
      setHostEl((prev) => (prev === el ? prev : el));
    };
    syncHost();
    const id = setInterval(syncHost, 400);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onCoursesUpdated = (e) => {
      const list = e?.detail?.courses;
      if (Array.isArray(list)) {
        setRawCourses(list);
      }
    };
    if (Array.isArray(window.__mentyStudentCourses) && rawCourses.length === 0) {
      setRawCourses(window.__mentyStudentCourses);
    }
    window.addEventListener('menty:student-courses-updated', onCoursesUpdated);
    return () => window.removeEventListener('menty:student-courses-updated', onCoursesUpdated);
  }, [rawCourses.length]);

  const courses = useMemo(
    () => rawCourses.map((c, idx) => computeCourseMetrics(c, idx)),
    [rawCourses]
  );

  useEffect(() => {
    if (courses.length > 0 && !courses.some((c) => c.code === selectedCode)) {
      const firstUrgent = courses.find((c) => !c.isSafe) || courses[0];
      setSelectedCode(firstUrgent.code);
      setExpandedCode(firstUrgent.code);
    }
  }, [courses, selectedCode]);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.code === selectedCode) || courses[0] || null,
    [courses, selectedCode]
  );

  const filteredCourses = useMemo(() => {
    let list = [...courses];
    if (filterMode === 'below75') {
      list = list.filter((c) => !c.isSafe);
    } else if (filterMode === 'safe') {
      list = list.filter((c) => c.isSafe);
    }

    if (sortMode === 'lowest') {
      list.sort((a, b) => a.pct - b.pct);
    } else if (sortMode === 'highest') {
      list.sort((a, b) => b.pct - a.pct);
    } else {
      list.sort((a, b) => String(a.code || '').localeCompare(String(b.code || '')));
    }
    return list;
  }, [courses, filterMode, sortMode]);

  if (!hostEl) return null;

  const sliderMax = 20;
  const sliderMin = 1;
  const sliderPct = ((futureClasses - sliderMin) / (sliderMax - sliderMin)) * 100;

  let projectedPct = 0;
  let crosses75 = false;
  let targetMarkerPct = null;
  if (selectedCourse) {
    const denom = selectedCourse.conducted + futureClasses;
    projectedPct =
      denom > 0
        ? Math.round(((selectedCourse.attended + futureClasses) / denom) * 1000) / 10
        : 0;
    crosses75 = projectedPct >= 75;
    if (selectedCourse.neededFor75 >= sliderMin && selectedCourse.neededFor75 <= sliderMax) {
      targetMarkerPct =
        ((selectedCourse.neededFor75 - sliderMin) / (sliderMax - sliderMin)) * 100;
    }
  }

  const below75Count = courses.filter((c) => !c.isSafe).length;
  const safeCount = courses.filter((c) => c.isSafe).length;

  return createPortal(
    <div className="wm-academics-shell" style={ACADEMICS_TOKEN_STYLE}>
      {/* Editorial Header */}
      <header className="wm-acad-header">
        <div>
          <span className="wm-eyebrow">ACADEMIC STANDING · SEMESTER 4</span>
          <h2 className="wm-acad-title">Courses &amp; Academic Standing</h2>
        </div>

        <div className="wm-inline-summary tabular-nums" aria-label="Course standing summary">
          <span><strong>{courses.length}</strong> Enrolled</span>
          <span className="wm-sep" aria-hidden="true">/</span>
          <span className={below75Count > 0 ? 'tone-danger' : ''}>
            <strong>{below75Count}</strong> Below 75%
          </span>
          <span className="wm-sep" aria-hidden="true">/</span>
          <span className="tone-safe">
            <strong>{safeCount}</strong> Eligible
          </span>
        </div>
      </header>

      {/* Filter & Sort Toolbar above the 2-Column Grid so Workbench aligns flush with Course Cards */}
      <div className="wm-toolbar">
        <div className="wm-tabs-underline" role="group" aria-label="Filter courses">
          <button
            type="button"
            className={`wm-tab-link ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => setFilterMode('all')}
          >
            All <span className="wm-tab-num tabular-nums">{courses.length}</span>
          </button>
          <button
            type="button"
            className={`wm-tab-link ${filterMode === 'below75' ? 'active' : ''}`}
            onClick={() => setFilterMode('below75')}
          >
            Below 75% <span className="wm-tab-num tabular-nums">{below75Count}</span>
          </button>
          <button
            type="button"
            className={`wm-tab-link ${filterMode === 'safe' ? 'active' : ''}`}
            onClick={() => setFilterMode('safe')}
          >
            Eligible <span className="wm-tab-num tabular-nums">{safeCount}</span>
          </button>
        </div>

        <select
          className="wm-sort-select"
          aria-label="Sort courses"
          value={sortMode}
          onChange={(e) => setSortMode(e.target.value)}
        >
          <option value="lowest">Lowest Attendance</option>
          <option value="highest">Highest Attendance</option>
          <option value="code">Course Code</option>
        </select>
      </div>

      {/* Asymmetric 2-Column Editorial Grid */}
      <div className="wm-editorial-grid">
        {/* Left Column: Course Ledger + Split-Accordion */}
        <div className="wm-ledger-col">
          <div className="wm-accordion-stack" id="studentCoursesList">
            {filteredCourses.length === 0 ? (
              <div className="wm-empty-state">No courses match this filter.</div>
            ) : (
              filteredCourses.map((c) => {
                const isSelected = selectedCourse?.code === c.code;
                const isExpanded = expandedCode === c.code;

                return (
                  <article
                    key={c.code}
                    className={`wm-accordion-item ${isExpanded ? 'is-open' : ''} ${isSelected ? 'is-simulating' : ''}`}
                  >
                    <div
                      className="wm-accordion-trigger"
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onClick={() => {
                        setSelectedCode(c.code);
                        setExpandedCode(isExpanded ? '' : c.code);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedCode(c.code);
                          setExpandedCode(isExpanded ? '' : c.code);
                        }
                      }}
                    >
                      <div className="wm-row-identity">
                        <span className="wm-code-tag">{c.code}</span>
                        <div className="wm-title-group">
                          <h3>{c.name}</h3>
                          <p>{c.faculty} · {c.nextSession}</p>
                        </div>
                      </div>

                      <div className="wm-row-progress">
                        <div className="wm-progress-meta">
                          <span className={`wm-status-inline tone-${c.tone}`}>
                            {c.isSafe
                              ? `${c.skipsLeft} skip${c.skipsLeft === 1 ? '' : 's'} left`
                              : `${c.neededFor75} more for 75%`}
                          </span>
                          <strong className="wm-pct-num tabular-nums">
                            {c.roundedPct}%
                            {isSelected && (
                              <em className="wm-pct-proj"> → {projectedPct.toFixed(1)}%</em>
                            )}
                          </strong>
                        </div>
                        <SegmentedBlockMeter
                          attended={c.attended}
                          missed={c.missed}
                          simulated={isSelected ? futureClasses : 0}
                          compact
                        />
                      </div>

                      <div className="wm-row-controls" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`wm-sim-toggle ${isSelected ? 'active' : ''}`}
                          onClick={() => {
                            setSelectedCode(c.code);
                            setExpandedCode(c.code);
                          }}
                        >
                          {isSelected ? 'Active' : 'Simulate'}
                        </button>
                        <button
                          type="button"
                          className="wm-expand-icon"
                          aria-label={isExpanded ? 'Collapse course details' : 'Expand course details'}
                          onClick={() => setExpandedCode(isExpanded ? '' : c.code)}
                        >
                          {isExpanded ? '−' : '+'}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="wm-accordion-body">
                        <div className="wm-breakdown-grid">
                          <div className="wm-bd-cell">
                            <span>ATTENDED</span>
                            <strong>{c.attended} / {c.conducted}</strong>
                          </div>
                          <div className="wm-bd-cell">
                            <span>MISSED</span>
                            <strong>{c.missed}</strong>
                          </div>
                          <div className="wm-bd-cell">
                            <span>AFTER +1 CLASS</span>
                            <strong>{c.nextOnePct.toFixed(1)}%</strong>
                          </div>
                          <div className="wm-bd-cell">
                            <span>CREDITS</span>
                            <strong>{c.credits} CR</strong>
                          </div>
                        </div>

                        <div className="wm-quick-toggles">
                          <span className="wm-qt-label">Simulate:</span>
                          {[1, 3, 5, 10].map((n) => (
                            <button
                              key={n}
                              type="button"
                              className={`wm-qt-btn ${isSelected && futureClasses === n ? 'active' : ''}`}
                              onClick={() => {
                                setSelectedCode(c.code);
                                setFutureClasses(n);
                              }}
                            >
                              +{n}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Sticky Archival Remediation Workbench */}
        <aside className="wm-workbench-col" aria-label="Interactive Attendance Forecaster">
          <div className="wm-workbench-card">
            <div className="wm-wb-head">
              <span className="wm-eyebrow">REMEDIATION WORKBENCH</span>
              <select
                id="acadSimCourseSelect"
                className="wm-wb-select"
                aria-label="Select course to simulate"
                value={selectedCourse?.code || ''}
                onChange={(e) => {
                  setSelectedCode(e.target.value);
                  setExpandedCode(e.target.value);
                }}
              >
                {courses.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
              <h3 className="wm-wb-course-title">
                {selectedCourse ? selectedCourse.name : 'Select a course'}
              </h3>
            </div>

            <div className="wm-wb-outcome">
              <div className="wm-wb-outcome-nums">
                <strong className="wm-wb-serif-pct tabular-nums">{projectedPct.toFixed(1)}%</strong>
                <span className="wm-wb-from tabular-nums">
                  from {(selectedCourse?.pct ?? 0).toFixed(0)}% ({selectedCourse ? `${selectedCourse.attended}/${selectedCourse.conducted}` : '0/0'} → {selectedCourse ? `${selectedCourse.attended + futureClasses}/${selectedCourse.conducted + futureClasses}` : '0/0'})
                </span>
              </div>
              <div className="wm-wb-verdict-row">
                <p className={`wm-wb-verdict ${crosses75 ? 'safe' : 'warn'}`}>
                  {crosses75
                    ? 'Clears 75% exam eligibility'
                    : `Needs ${Math.max(0, (selectedCourse?.neededFor75 || 0) - futureClasses)} more after +${futureClasses}`}
                </p>
                {selectedCourse && !selectedCourse.isSafe && futureClasses < selectedCourse.neededFor75 && (
                  <button
                    type="button"
                    className="wm-snap75-btn"
                    onClick={() => setFutureClasses(Math.min(sliderMax, selectedCourse.neededFor75))}
                  >
                    Snap to 75% (+{selectedCourse.neededFor75})
                  </button>
                )}
              </div>
            </div>

            <div className="wm-wb-controls">
              <div className="wm-wb-slider-head">
                <span>Consecutive classes</span>
                <div className="wm-stepper-group">
                  <button
                    type="button"
                    className="wm-stepper-btn"
                    aria-label="Decrease simulated classes"
                    onClick={() => setFutureClasses((v) => Math.max(sliderMin, v - 1))}
                  >
                    −
                  </button>
                  <span className="wm-stepper-val tabular-nums">+{futureClasses}</span>
                  <button
                    type="button"
                    className="wm-stepper-btn"
                    aria-label="Increase simulated classes"
                    onClick={() => setFutureClasses((v) => Math.min(sliderMax, v + 1))}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="wm-slider-wrap">
                <input
                  id="acadSimSlider"
                  type="range"
                  min={sliderMin}
                  max={sliderMax}
                  step={1}
                  value={futureClasses}
                  onChange={(e) => setFutureClasses(Number(e.target.value))}
                  className="wm-range-input"
                  style={{
                    background: `linear-gradient(90deg, var(--acad-ink) ${sliderPct}%, var(--acad-line) ${sliderPct}%)`
                  }}
                  aria-label="Number of upcoming classes to attend"
                />
                {targetMarkerPct !== null && (
                  <button
                    type="button"
                    className="wm-slider-target"
                    style={{ left: `${targetMarkerPct}%` }}
                    title={`Jump to ${selectedCourse.neededFor75} consecutive classes for 75%`}
                    onClick={() => setFutureClasses(Math.min(sliderMax, selectedCourse.neededFor75))}
                  >
                    <span>75% (+{selectedCourse.neededFor75})</span>
                  </button>
                )}
              </div>
            </div>

            <div className="wm-wb-matrix-section">
              <span className="wm-eyebrow">SESSION BLOCKS</span>
              <SegmentedBlockMeter
                attended={selectedCourse?.attended || 0}
                missed={selectedCourse?.missed || 0}
                simulated={futureClasses}
              />
              <div className="wm-wb-legend">
                <span><i className="wm-legend-sq present" /> Attended</span>
                <span><i className="wm-legend-sq missed" /> Missed</span>
                <span><i className="wm-legend-sq simulated" /> Simulated</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>,
    hostEl
  );
}
