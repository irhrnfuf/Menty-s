'use client';

import { motion } from 'motion/react';

/**
 * Reusable Apple-inspired Widget Primitives
 * Extracted from tactile dark-instrument & minimalist widget patterns.
 * Zero purple accents; uses semantic CSS vars + Menty palette.
 */

export function WidgetHeader({ eyebrow, icon, right }) {
  return (
    <div className="mw-head">
      <h2 className="mw-eyebrow">
        {icon}
        <span>{eyebrow}</span>
      </h2>
      {right && <div className="mw-head-right">{right}</div>}
    </div>
  );
}

/** Segmented vertical tick-strip bar (inspired by Espresso / Battery 63% widgets) */
export function SegmentBar({
  value = 0,
  max = 100,
  segments = 24,
  color = '#55b99b',
  height = 24,
  label
}) {
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const filledCount = Math.round(ratio * segments);

  return (
    <div
      className="mw-seg-bar"
      style={{ height: `${height}px` }}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label || 'Progress'}
    >
      {Array.from({ length: segments }).map((_, i) => {
        const active = i < filledCount;
        return (
          <span
            key={i}
            className={`mw-seg-tick ${active ? 'is-active' : ''}`}
            style={active ? { background: color } : undefined}
          />
        );
      })}
    </div>
  );
}

/** Interactive vertical bar histogram with optional threshold line */
export function SparkBars({
  items = [],
  threshold,
  activeIndex,
  onSelectIndex,
  max = 100
}) {
  return (
    <div className="mw-spark-wrap">
      {typeof threshold === 'number' && (
        <div
          className="mw-spark-threshold"
          style={{ bottom: `${Math.max(10, Math.min(92, (threshold / max) * 100))}%` }}
          title={`${threshold}% threshold`}
        >
          <span>{threshold}%</span>
        </div>
      )}
      <div className="mw-spark-bars">
        {items.map((item, idx) => {
          const pct = Math.max(6, Math.min(100, (item.value / max) * 100));
          const isSelected = activeIndex === idx;
          return (
            <button
              key={item.id || item.label || idx}
              type="button"
              className={`mw-spark-col ${isSelected ? 'is-selected' : ''}`}
              onClick={() => onSelectIndex?.(idx)}
              title={`${item.label}: ${item.value}%`}
              aria-label={`${item.label}: ${item.value}%`}
            >
              <div className="mw-spark-track">
                <motion.div
                  initial={{ scaleY: 0.25, opacity: 0.5 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1], delay: idx * 0.03 }}
                  className="mw-spark-fill"
                  style={{
                    height: `${pct}%`,
                    background: item.color || '#55b99b',
                    transformOrigin: 'bottom'
                  }}
                />
              </div>
              <span className="mw-spark-label">{item.shortLabel || item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Horizontal gauge with glowing marker pin (inspired by BPM 136 / Golden Hour widgets) */
export function ThresholdGauge({ value = 0, max = 100, threshold = 75, color = '#55b99b' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const threshPct = Math.max(0, Math.min(100, (threshold / max) * 100));

  return (
    <div className="mw-gauge">
      <div className="mw-gauge-track">
        <div className="mw-gauge-fill" style={{ width: `${pct}%`, background: color }} />
        <span className="mw-gauge-thresh" style={{ left: `${threshPct}%` }} title={`${threshold}% target`} />
        <span className="mw-gauge-pin" style={{ left: `${pct}%`, borderColor: color }} />
      </div>
    </div>
  );
}

/** Dot-matrix intensity grid (inspired by 6-month activity & pollen forecast widgets) */
export function ActivityDotsGrid({ rows = [] }) {
  return (
    <div className="mw-matrix">
      {rows.map((row) => (
        <div key={row.id || row.label} className="mw-matrix-row">
          <span className="mw-matrix-label">{row.label}</span>
          <div className="mw-matrix-dots">
            {row.dots.map((dot, idx) => (
              <span
                key={idx}
                className="mw-matrix-dot"
                style={{
                  background: dot.active ? dot.color || '#55b99b' : undefined,
                  opacity: dot.active ? dot.intensity ?? 1 : 0.16
                }}
                title={dot.title || ''}
              />
            ))}
          </div>
          {row.metric !== undefined && (
            <span className="mw-matrix-metric" style={{ color: row.metricColor }}>
              {row.metric}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** Smooth circular progress ring (inspired by Apple Activity & Battery rings) */
export function RingMetric({ value = 0, max = 100, size = 46, stroke = 4.5, color = '#55b99b', children }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const offset = circ - pct * circ;

  return (
    <div className="mw-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={false}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      {children && <div className="mw-ring-center">{children}</div>}
    </div>
  );
}


/**
 * 1×1 / 2×1 / 1×2 / 2×2 Grid Proportion System
 * Pairs with Menty's SM / MD / LG widget sizing tokens (zero purple).
 */
export const WIDGET_GRID_PROPORTIONS = {
  '1x1': { token: 'sm', colSpan: 1, rowSpan: 1, width: 176, height: 176 },
  '2x1': { token: 'md', colSpan: 2, rowSpan: 1, width: 372, height: 176 },
  '1x2': { token: 'tall', colSpan: 1, rowSpan: 2, width: 120, height: 248 },
  '2x2': { token: 'lg', colSpan: 2, rowSpan: 2, width: 372, height: 372 }
};

/**
 * Interactive 1×2 Liquid Glass Vertical Fill Slider
 * Pointer Events 1:1 tracking (setPointerCapture), keyboard accessible,
 * zero purple accents (defaults to Menty Mint / Amber / Coral / Off-White).
 */
export function VerticalFillSlider({
  value = 60,
  min = 0,
  max = 100,
  step = 1,
  color = '#f1f0ed',
  icon,
  label = 'Level',
  formatValue = (v) => `${Math.round(v)}%`,
  onChange
}) {
  const safeMax = max > min ? max : min + 1;
  const pct = Math.max(0, Math.min(100, ((value - min) / (safeMax - min)) * 100));

  const updateFromClientY = (el, clientY) => {
    const rect = el.getBoundingClientRect();
    if (!rect.height) return;
    const rawRatio = 1 - (clientY - rect.top) / rect.height;
    const clamped = Math.max(0, Math.min(1, rawRatio));
    const nextRaw = min + clamped * (safeMax - min);
    const snapped = Math.round(nextRaw / step) * step;
    const finalVal = Math.max(min, Math.min(safeMax, snapped));
    onChange?.(finalVal);
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.currentTarget.dataset.dragging = 'true';
    updateFromClientY(e.currentTarget, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (e.currentTarget.dataset.dragging !== 'true') return;
    e.stopPropagation();
    updateFromClientY(e.currentTarget, e.clientY);
  };

  const handlePointerUp = (e) => {
    e.currentTarget.dataset.dragging = 'false';
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore release errors
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange?.(Math.min(safeMax, value + step));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange?.(Math.max(min, value - step));
    }
  };

  return (
    <div className="mw-vslider-wrap">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={safeMax}
        aria-valuenow={Math.round(value)}
        className="mw-vslider"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
      >
        <div
          className="mw-vslider-fill"
          style={{ height: `${pct}%`, background: color }}
        />
        <div className="mw-vslider-glyph" aria-hidden="true">
          {icon}
        </div>
        <span className="mw-vslider-value">{formatValue(value)}</span>
      </div>
      {label && <span className="mw-vslider-label">{label}</span>}
    </div>
  );
}
