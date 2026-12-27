'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

/* ── Motion Primitive: SlidingNumber ────────────────────────────────────────
   Crisp tabular-nums digit roll on critically damped spring (bounce: 0). */

function SlidingDigit({ digit }) {
  const num = Number(digit);
  if (Number.isNaN(num)) {
    return <span className="da-digit-static">{digit}</span>;
  }
  return (
    <span className="da-digit-slot" aria-hidden="true">
      <motion.span
        className="da-digit-stack"
        initial={false}
        animate={{ y: `${-num * 10}%` }}
        transition={{ type: 'spring', duration: 0.32, bounce: 0 }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <span key={d} className="da-digit-cell">
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function SlidingNumber({ value, suffix = '' }) {
  const str = String(value);
  return (
    <span className="da-sliding-num" aria-label={`${str}${suffix}`}>
      {str.split('').map((ch, idx) => (
        <SlidingDigit key={`${idx}-${ch === '-' ? 'neg' : 'd'}`} digit={ch} />
      ))}
      {suffix && <span className="da-digit-static">{suffix}</span>}
    </span>
  );
}

/* ── Monotone Cubic Spline (Fritsch-Carlson) ────────────────────────────────
   Smooth editorial curve that passes through every point and never overshoots
   local extrema (e.g. won't artificially dip below 75% or exceed 100%). */

function buildMonotonePath(points) {
  const n = points.length;
  if (n === 0) return '';
  if (n === 1) return `M ${points[0].x} ${points[0].y}`;
  if (n === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;

  const dx = [];
  const dy = [];
  const m = [];
  for (let i = 0; i < n - 1; i += 1) {
    dx[i] = points[i + 1].x - points[i].x;
    dy[i] = points[i + 1].y - points[i].y;
    m[i] = dx[i] !== 0 ? dy[i] / dx[i] : 0;
  }

  const tangents = new Array(n);
  tangents[0] = m[0];
  tangents[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i += 1) {
    if (m[i - 1] * m[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (m[i - 1] + m[i]) / 2;
    }
  }

  // Clamp tangents to preserve monotonicity
  for (let i = 0; i < n - 1; i += 1) {
    if (m[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / m[i];
      const b = tangents[i + 1] / m[i];
      const h = Math.hypot(a, b);
      if (h > 3) {
        const s = 3 / h;
        tangents[i] = s * a * m[i];
        tangents[i + 1] = s * b * m[i];
      }
    }
  }

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const seg = dx[i] / 3;
    const cp1x = points[i].x + seg;
    const cp1y = points[i].y + tangents[i] * seg;
    const cp2x = points[i + 1].x - seg;
    const cp2y = points[i + 1].y - tangents[i + 1] * seg;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${points[i + 1].x.toFixed(2)} ${points[i + 1].y.toFixed(2)}`;
  }
  return d;
}

const CHART_W = 840;
const CHART_H = 236;
const PAD = { top: 34, right: 34, bottom: 36, left: 54 };
const X_INSET = 20;
const MIN_VAL = 55;
const MAX_VAL = 100;
const Y_TICKS = [60, 75, 90, 100];

const TRACK_SPRING = { type: 'spring', duration: 0.26, bounce: 0 };
const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

export default function DeanAttendanceTrajectory({ series, rangeKey, windowStats }) {
  const prefersReduced = useReducedMotion();
  const svgRef = useRef(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [pinnedIdx, setPinnedIdx] = useState(null);

  // Clear hover/pin when switching time windows
  useEffect(() => {
    setHoveredIdx(null);
    setPinnedIdx(null);
  }, [rangeKey]);

  const plotLeft = PAD.left + X_INSET;
  const plotRight = CHART_W - PAD.right - X_INSET;
  const plotWidth = plotRight - plotLeft;
  const plotHeight = CHART_H - PAD.top - PAD.bottom;

  const points = useMemo(() => {
    const len = series.length;
    return series.map((pt, i) => {
      const x = len <= 1 ? plotLeft + plotWidth / 2 : plotLeft + (i / (len - 1)) * plotWidth;
      const y = PAD.top + plotHeight - ((pt.rate - MIN_VAL) / (MAX_VAL - MIN_VAL)) * plotHeight;
      const prevRate = i > 0 ? series[i - 1].rate : pt.rate;
      return {
        ...pt,
        idx: i,
        x,
        y,
        wowDelta: i > 0 ? pt.rate - prevRate : 0,
        prevPeriod: i > 0 ? series[i - 1].period : null,
        aboveBar: pt.rate - 75
      };
    });
  }, [series, plotLeft, plotWidth, plotHeight]);

  const getY = useCallback(
    (v) => PAD.top + plotHeight - ((v - MIN_VAL) / (MAX_VAL - MIN_VAL)) * plotHeight,
    [plotHeight]
  );

  const cutoffY = getY(75);
  const baseY = PAD.top + plotHeight;

  const linePath = useMemo(() => buildMonotonePath(points), [points]);
  const areaPath = useMemo(() => {
    if (!points.length) return '';
    return `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${baseY} L ${points[0].x.toFixed(2)} ${baseY} Z`;
  }, [linePath, points, baseY]);

  // Determine nearest data point from pointer X anywhere across the plot
  const findNearestIdx = useCallback(
    (clientX) => {
      const svg = svgRef.current;
      if (!svg || !points.length) return null;
      const rect = svg.getBoundingClientRect();
      if (!rect.width) return null;
      const svgX = ((clientX - rect.left) / rect.width) * CHART_W;
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < points.length; i += 1) {
        const dist = Math.abs(points[i].x - svgX);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      return best;
    },
    [points]
  );

  const handlePointerMove = useCallback(
    (e) => {
      const idx = findNearestIdx(e.clientX);
      if (idx !== null) {
        setHoveredIdx((prev) => (prev === idx ? prev : idx));
      }
    },
    [findNearestIdx]
  );

  const handlePointerLeave = useCallback(() => {
    setHoveredIdx(null);
  }, []);

  const handlePlotClick = useCallback(
    (e) => {
      const idx = findNearestIdx(e.clientX);
      if (idx === null) return;
      setPinnedIdx((prev) => (prev === idx ? null : idx));
    },
    [findNearestIdx]
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (!points.length) return;
      const current = hoveredIdx ?? pinnedIdx ?? points.length - 1;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setHoveredIdx(Math.min(points.length - 1, current + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setHoveredIdx(Math.max(0, current - 1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setPinnedIdx((prev) => (prev === current ? null : current));
      } else if (e.key === 'Escape') {
        setPinnedIdx(null);
        setHoveredIdx(null);
      }
    },
    [points.length, hoveredIdx, pinnedIdx]
  );

  const activeIdx = hoveredIdx !== null ? hoveredIdx : pinnedIdx;
  const activePt = activeIdx !== null ? points[activeIdx] : null;
  const pinnedPt = pinnedIdx !== null ? points[pinnedIdx] : null;
  const isComparing =
    pinnedPt !== null && hoveredIdx !== null && hoveredIdx !== pinnedIdx && activePt !== null;

  const compareDelta = isComparing ? activePt.rate - pinnedPt.rate : null;

  // Live hero KPI readout scrubs smoothly when hovering or pinning
  const heroRate = activePt ? activePt.rate : windowStats.current;
  const heroDelta = isComparing
    ? compareDelta
    : activePt
      ? activePt.idx > 0
        ? activePt.wowDelta
        : 0
      : windowStats.delta;
  const heroDeltaLabel = isComparing
    ? `${compareDelta >= 0 ? '+' : ''}${compareDelta}% vs ${pinnedPt.period}`
    : activePt
      ? activePt.idx > 0
        ? `${activePt.wowDelta >= 0 ? '+' : ''}${activePt.wowDelta}% vs ${activePt.prevPeriod}`
        : `Baseline · ${activePt.period}`
      : `${windowStats.delta >= 0 ? '+' : ''}${windowStats.delta}% since ${windowStats.startLabel}`;

  // Tooltip edge-aware alignment (flips below when point is in upper half so it never covers header KPIs)
  const tooltipAlignX = activePt
    ? activePt.x < CHART_W * 0.24
      ? 'is-left'
      : activePt.x > CHART_W * 0.76
        ? 'is-right'
        : 'is-center'
    : 'is-center';
  const tooltipBelow = activePt ? activePt.y < 115 : false;

  const compareBand = isComparing
    ? {
        x: Math.min(pinnedPt.x, activePt.x),
        width: Math.abs(activePt.x - pinnedPt.x)
      }
    : null;

  return (
    <section className="da-hero-card" aria-label="Student Engagement Trend">
      <div className="da-hero-head">
        <div className="da-hero-kpi-group">
          <div className="da-kicker-row">
            <span className="da-kicker">01 · COHORT ATTENDANCE TRAJECTORY</span>
            {activePt && (
              <span className="da-kicker-period">
                {activePt.label}
                {pinnedIdx === activePt.idx ? ' · Pinned' : ''}
              </span>
            )}
          </div>
          <div className="da-hero-metric-row">
            <strong className="da-hero-value">
              <SlidingNumber value={heroRate} suffix="%" />
            </strong>
            <span className={`da-hero-delta ${heroDelta < 0 ? 'is-neg' : 'is-pos'}`}>
              {heroDeltaLabel}
            </span>
            <span className="da-hero-avg">
              Window avg <SlidingNumber value={windowStats.avg} suffix="%" />
            </span>
          </div>
        </div>

        <div className="da-hero-legend">
          {pinnedPt ? (
            <button
              type="button"
              className="da-pin-clear"
              onClick={() => setPinnedIdx(null)}
              title="Clear pinned comparison week"
            >
              <span className="da-pin-dot" />
              Pinned {pinnedPt.period} · Clear
            </button>
          ) : (
            <span className="da-scrub-hint">Scrub or click a week to compare</span>
          )}
          <span className="da-leg-item">
            <span className="da-leg-line is-primary" /> Attendance Rate
          </span>
          <span className="da-leg-item">
            <span className="da-leg-line is-dashed" /> 75% Statutory Bar
          </span>
        </div>
      </div>

      <div
        className={`da-chart-stage ${activePt ? 'is-scrubbing' : ''}`}
        tabIndex={0}
        role="application"
        aria-label="Interactive cohort attendance chart. Use Left and Right arrow keys to inspect weeks, Enter to pin for comparison, Escape to clear."
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handlePlotClick}
        onKeyDown={handleKeyDown}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          className="da-svg"
          role="img"
          aria-label="Attendance trend line chart"
        >
          <defs>
            <linearGradient id="daAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--text-primary)" stopOpacity="0.16" />
              <stop offset="82%" stopColor="var(--text-primary)" stopOpacity="0.02" />
              <stop offset="100%" stopColor="var(--text-primary)" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="daCompareGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d8ad60" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#d8ad60" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal reference guides */}
          {Y_TICKS.map((tick) => {
            const y = getY(tick);
            const isCutoff = tick === 75;
            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  y1={y}
                  x2={CHART_W - PAD.right}
                  y2={y}
                  className={isCutoff ? 'da-grid-cutoff' : 'da-grid-line'}
                />
                <text x={PAD.left - 12} y={y + 3.5} textAnchor="end" className="da-axis-text">
                  {tick}%
                </text>
              </g>
            );
          })}

          <text x={CHART_W - PAD.right} y={cutoffY - 6} textAnchor="end" className="da-cutoff-label">
            75% Statutory Minimum
          </text>

          {/* Comparison span band between pinned week & hovered week */}
          <AnimatePresence>
            {compareBand && (
              <motion.rect
                key="compare-band"
                y={PAD.top}
                height={plotHeight}
                rx={4}
                fill="url(#daCompareGrad)"
                initial={{ opacity: 0, x: compareBand.x, width: compareBand.width }}
                animate={{ opacity: 1, x: compareBand.x, width: compareBand.width }}
                exit={{ opacity: 0 }}
                transition={{
                  x: TRACK_SPRING,
                  width: TRACK_SPRING,
                  opacity: { duration: 0.16, ease: 'easeOut' }
                }}
              />
            )}
          </AnimatePresence>

          {/* Animated area gradient + monotone trajectory line (re-draws cleanly on range switch) */}
          <g key={rangeKey}>
            {areaPath && (
              <motion.path
                d={areaPath}
                fill="url(#daAreaGrad)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{
                  duration: prefersReduced ? 0.16 : 0.42,
                  delay: prefersReduced ? 0 : 0.12,
                  ease: 'easeOut'
                }}
              />
            )}

            {linePath && (
              <motion.path
                d={linePath}
                className="da-line-path"
                initial={prefersReduced ? { opacity: 0 } : { pathLength: 0, opacity: 0.35 }}
                animate={prefersReduced ? { opacity: 1 } : { pathLength: 1, opacity: 1 }}
                transition={{
                  pathLength: { duration: 0.62, ease: EASE_OUT_EXPO },
                  opacity: { duration: 0.18, ease: 'easeOut' }
                }}
              />
            )}
          </g>

          {/* Pinned week anchor line */}
          {pinnedPt && (
            <line
              x1={pinnedPt.x}
              y1={PAD.top}
              x2={pinnedPt.x}
              y2={baseY}
              className="da-pinned-guide"
            />
          )}

          {/* Spring-tracked vertical scrub crosshair */}
          <AnimatePresence>
            {activePt && (
              <motion.g
                key="scrub-crosshair"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14, ease: 'easeOut' }}
                style={{ pointerEvents: 'none' }}
              >
                <motion.line
                  y1={PAD.top}
                  y2={baseY}
                  className="da-crosshair-line"
                  initial={false}
                  animate={{ x1: activePt.x, x2: activePt.x }}
                  transition={prefersReduced ? { duration: 0 } : TRACK_SPRING}
                />
                {/* Soft focus halo around active point */}
                <motion.circle
                  r={12}
                  className={`da-focus-halo ${pinnedIdx === activePt.idx ? 'is-pinned' : ''}`}
                  initial={false}
                  animate={{ cx: activePt.x, cy: activePt.y }}
                  transition={prefersReduced ? { duration: 0 } : TRACK_SPRING}
                />
                {/* Crisp inner active dot */}
                <motion.circle
                  r={5.2}
                  className={`da-focus-core ${pinnedIdx === activePt.idx ? 'is-pinned' : ''}`}
                  initial={false}
                  animate={{ cx: activePt.x, cy: activePt.y }}
                  transition={prefersReduced ? { duration: 0 } : TRACK_SPRING}
                />
              </motion.g>
            )}
          </AnimatePresence>

          {/* Week nodes & X-axis labels */}
          {points.map((pt, idx) => {
            const isActive = activeIdx === idx;
            const isPinned = pinnedIdx === idx;
            const isDimmed = activeIdx !== null && !isActive && !isPinned;

            return (
              <motion.g
                key={`${rangeKey}-${pt.period}`}
                className={`da-node ${isActive ? 'is-active' : ''} ${isPinned ? 'is-pinned' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{
                  duration: 0.22,
                  delay: prefersReduced ? 0 : 0.1 + idx * 0.045,
                  ease: 'easeOut'
                }}
              >
                {/* Pinned ochre ring */}
                {isPinned && (
                  <circle cx={pt.x} cy={pt.y} r={8.5} className="da-pinned-ring" />
                )}

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 4.8 : isPinned ? 4.6 : 3.8}
                  className="da-node-dot"
                />

                {/* Static value label: hidden on active node when floating tooltip is visible to avoid double readout */}
                <text
                  x={pt.x}
                  y={pt.y - 12}
                  textAnchor="middle"
                  className={`da-node-val ${isActive ? 'is-hidden' : ''}`}
                >
                  {pt.rate}%
                </text>

                <text
                  x={pt.x}
                  y={CHART_H - 10}
                  textAnchor="middle"
                  className={`da-axis-text da-x-label ${isActive || isPinned ? 'is-active' : ''}`}
                >
                  {pt.period}
                </text>
              </motion.g>
            );
          })}
        </svg>

        {/* Spring-gliding editorial tooltip anchored to active point */}
        <AnimatePresence>
          {activePt && (
            <motion.div
              key="trajectory-tooltip"
              className={`da-tooltip-anchor ${tooltipAlignX} ${tooltipBelow ? 'is-below' : 'is-above'}`}
              initial={{
                left: `${(activePt.x / CHART_W) * 100}%`,
                top: `${(activePt.y / CHART_H) * 100}%`
              }}
              animate={{
                left: `${(activePt.x / CHART_W) * 100}%`,
                top: `${(activePt.y / CHART_H) * 100}%`
              }}
              transition={prefersReduced ? { duration: 0 } : TRACK_SPRING}
              aria-live="polite"
            >
              <motion.div
                className="da-tooltip"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.14, ease: 'easeOut' }}
              >
                <div className="da-tt-top">
                  <span className="da-tt-period">{activePt.label}</span>
                  <span className={`da-tt-badge ${activePt.aboveBar < 0 ? 'is-alert' : ''}`}>
                    {activePt.aboveBar >= 0 ? `+${activePt.aboveBar}% vs bar` : `${activePt.aboveBar}% vs bar`}
                  </span>
                </div>
                <div className="da-tt-main">
                  <strong>{activePt.rate}%</strong>
                  <span className="da-tt-meta">
                    {isComparing
                      ? `${compareDelta >= 0 ? '+' : ''}${compareDelta}% vs ${pinnedPt.period}`
                      : activePt.idx > 0
                        ? `${activePt.wowDelta >= 0 ? '+' : ''}${activePt.wowDelta}% vs ${activePt.prevPeriod}`
                        : `${activePt.studentCount} students`}
                  </span>
                </div>
                <div className="da-tt-foot">
                  <span>{activePt.studentCount} monitored</span>
                  <span>{pinnedIdx === activePt.idx ? 'Click to unpin' : isComparing ? `vs ${pinnedPt.period}` : 'Click to pin'}</span>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
