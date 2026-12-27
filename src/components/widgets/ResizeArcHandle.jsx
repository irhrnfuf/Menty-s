'use client';

import { useRef, useState } from 'react';
import { Minus } from 'lucide-react';
import { motion } from 'motion/react';
import { flipAnimateFromRect, pickSnappedSize, rubberBand } from './resizePhysics.js';

const SIZE_ORDER = ['sm', 'md', 'lg'];
const HANDLE_SPRING = { type: 'spring', stiffness: 520, damping: 28, mass: 0.7 };

/**
 * Circular frosted-glass top-left remove badge (−) — iOS Control Center style.
 */
export function RemoveBadge({ onRemove, label = 'Remove widget' }) {
  return (
    <motion.button
      type="button"
      className="aw-remove-badge"
      initial={{ opacity: 0, scale: 0.45 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.45 }}
      transition={HANDLE_SPRING}
      whileHover={{ scale: 1.12 }}
      whileTap={{ scale: 0.88 }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onRemove?.();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={label}
      title={label}
    >
      <Minus size={12} strokeWidth={3} />
    </motion.button>
  );
}

/**
 * iOS Control Center Liquid Glass curved corner resize handle.
 * Matches live-snap physics:
 *  - Tracks pointer 1:1 with elastic rubber-band resistance
 *  - Commits size LIVE as you cross SM / MD / LG thresholds so neighbors reflow immediately
 *  - Frosted glass crescent thickens & brightens while actively dragged
 *  - Clean FLIP spring settle on threshold snap and release (no floating text pills)
 */
export function ResizeArcHandle({
  size = 'md',
  isFreeform = false,
  onPreview,
  onCommit,
  onCommitDims,
  onCycle,
  label = 'Drag corner to resize widget'
}) {
  const dragRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const article = e.currentTarget.closest('.aw-tile, .hw-card');
    if (!article) return;
    const rect = article.getBoundingClientRect();
    const host = article.closest('#hubPanelHome, .wm-apple-widget-grid, .wm-widget-zone');
    const hostRect = host?.getBoundingClientRect();
    const maxW = Math.max(480, Math.round((hostRect?.width || window.innerWidth - 120) - 8));

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startW: rect.width,
      startH: rect.height,
      nextW: Math.round(rect.width),
      nextH: Math.round(rect.height),
      maxW,
      lastTier: size
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    article.classList.add('is-arc-resizing');
  };

  const handlePointerMove = (e) => {
    const st = dragRef.current;
    if (!st) return;
    e.stopPropagation();
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    const minW = isFreeform ? 180 : 220;
    const minH = 156;
    const maxH = 760;
    const nextW = Math.round(Math.max(minW, Math.min(st.maxW, st.startW + dx)));
    const nextH = Math.round(Math.max(minH, Math.min(maxH, st.startH + dy)));
    const nextTier = pickSnappedSize(nextW, nextH, isFreeform);

    st.nextW = nextW;
    st.nextH = nextH;
    st.lastTier = nextTier;

    const pull = Math.max(-0.06, Math.min(0.14, (dx + dy) * 0.0005));
    e.currentTarget.style.setProperty('--arc-pull', String(pull.toFixed(3)));

    onPreview?.({ width: nextW, height: nextH, tier: nextTier, fullSpan: nextW > st.maxW * 0.56 });
  };

  const finishDrag = (e) => {
    const st = dragRef.current;
    if (!st) return;
    e.stopPropagation();
    const article = e.currentTarget.closest('.aw-tile, .hw-card');
    article?.classList.remove('is-arc-resizing');
    e.currentTarget.style.removeProperty('--arc-pull');

    const finalW = st.nextW;
    const finalH = st.nextH;
    const finalTier = st.lastTier;

    dragRef.current = null;
    setIsDragging(false);
    onPreview?.(null);

    if (onCommitDims) {
      onCommitDims({ width: finalW, height: finalH, tier: finalTier });
    } else if (onCommit) {
      onCommit(finalTier);
    }

    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore release errors
    }
  };

  const handleKeyDown = (e) => {
    const idx = SIZE_ORDER.indexOf(size);
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (onCommit) onCommit(SIZE_ORDER[Math.min(SIZE_ORDER.length - 1, idx + 1)]);
      else onCycle?.(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (onCommit) onCommit(SIZE_ORDER[Math.max(0, idx - 1)]);
      else onCycle?.(-1);
    }
  };

  return (
    <motion.button
      type="button"
      className={`aw-resize-arc ${isDragging ? 'is-active-drag' : ''}`}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.5 }}
      transition={HANDLE_SPRING}
      aria-label={`${label} (current size ${size.toUpperCase()})`}
      title={`Drag to resize (${size.toUpperCase()})`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onKeyDown={handleKeyDown}
    >
      <svg viewBox="0 0 46 46" width="42" height="42" aria-hidden="true">
        {/* Outer soft specular rim */}
        <path
          d="M 38 14 A 24 24 0 0 1 14 38"
          fill="none"
          stroke="currentColor"
          strokeWidth={isDragging ? '12.5' : '10.5'}
          strokeLinecap="round"
        />
        {/* Inner bright glass highlight line */}
        <path
          d="M 36.5 16 A 22 22 0 0 1 16 36.5"
          fill="none"
          stroke="rgba(255, 255, 255, 0.55)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </motion.button>
  );
}
