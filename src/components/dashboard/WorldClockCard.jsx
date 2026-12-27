'use client';

import { useEffect, useRef, useState } from 'react';
import './world-clock-card.css';

const IST_TIMEZONE = 'Asia/Kolkata';
const POS_STORAGE_KEY = 'menty_ist_clock_pos_v1';

function getIstTimeParts(date) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: IST_TIMEZONE,
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false
    }).formatToParts(date);

    const read = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
    return {
      hours: read('hour') % 12,
      minutes: read('minute'),
      seconds: read('second')
    };
  } catch {
    return {
      hours: date.getHours() % 12,
      minutes: date.getMinutes(),
      seconds: date.getSeconds()
    };
  }
}

function formatIstReadable(date) {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: IST_TIMEZONE,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(date);
  } catch {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
}

function loadSavedOffset(storageKey = POS_STORAGE_KEY) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { x: 0, y: 0 };
    const parsed = JSON.parse(raw);
    return {
      x: Number.isFinite(parsed?.x) ? parsed.x : 0,
      y: Number.isFinite(parsed?.y) ? parsed.y : 0
    };
  } catch {
    return { x: 0, y: 0 };
  }
}

// 24 ticks: 12 longer hour marks + 12 shorter half-hour marks
const TICKS = Array.from({ length: 24 }, (_, idx) => {
  const angleDeg = idx * 15;
  const isHour = idx % 2 === 0;
  return {
    idx,
    angleDeg,
    y1: 14,
    y2: isHour ? 27 : 21,
    width: isHour ? 4.4 : 4
  };
});

export default function WorldClockCard({ storageKey = POS_STORAGE_KEY } = {}) {
  const [now, setNow] = useState(() => new Date());
  const [offset, setOffset] = useState(() => loadSavedOffset(storageKey));
  const [isDragging, setIsDragging] = useState(false);

  const cardRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    const el = cardRef.current;
    const row = el?.parentElement;
    if (!el || !row) return;

    e.preventDefault();
    el.setPointerCapture(e.pointerId);

    const rowRect = row.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    // Base origin (where the widget sits when offset = 0,0)
    const baseLeft = elRect.left - offset.x;
    const baseTop = elRect.top - offset.y;

    const minX = rowRect.left - baseLeft;
    const maxX = Math.max(minX, rowRect.right - elRect.width - baseLeft);
    const minY = -12;
    const maxY = 12;

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
      minX,
      maxX,
      minY,
      maxY
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;

    const nextX = Math.min(d.maxX, Math.max(d.minX, d.originX + (e.clientX - d.startX)));
    const nextY = Math.min(d.maxY, Math.max(d.minY, d.originY + (e.clientY - d.startY)));
    setOffset({ x: Math.round(nextX), y: Math.round(nextY) });
  };

  const finishDrag = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);

    // Gently snap Y back to 0 so the row stays aligned while preserving horizontal placement
    setOffset((prev) => {
      const settled = { x: prev.x, y: 0 };
      try {
        localStorage.setItem(storageKey, JSON.stringify(settled));
      } catch {
        // Ignore storage quota errors
      }
      return settled;
    });
  };

  const handleDoubleClick = () => {
    setOffset({ x: 0, y: 0 });
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === '0' || e.key === 'Backspace' || e.key === 'Escape') {
      e.preventDefault();
      handleDoubleClick();
      return;
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const step = e.shiftKey ? 40 : 16;
    const delta = e.key === 'ArrowRight' ? step : -step;
    const el = cardRef.current;
    const row = el?.parentElement;
    setOffset((prev) => {
      let nextX = prev.x + delta;
      if (el && row) {
        const rowRect = row.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const baseLeft = elRect.left - prev.x;
        const minX = rowRect.left - baseLeft;
        const maxX = Math.max(minX, rowRect.right - elRect.width - baseLeft);
        nextX = Math.round(Math.min(maxX, Math.max(minX, nextX)));
      }
      const settled = { x: nextX, y: 0 };
      try {
        localStorage.setItem(storageKey, JSON.stringify(settled));
      } catch {
        // Ignore storage quota errors
      }
      return settled;
    });
  };

  const { hours, minutes, seconds } = getIstTimeParts(now);
  const minuteDeg = minutes * 6 + seconds * 0.1;
  const hourDeg = hours * 30 + minutes * 0.5;
  const readable = formatIstReadable(now);

  return (
    <div
      ref={cardRef}
      role="region"
      tabIndex={0}
      className={`wc-card ${isDragging ? 'is-dragging' : ''}`}
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      aria-label={`India Standard Time (IST): ${readable}. Drag or use Left/Right arrows to reposition, double-click or press 0 to reset.`}
      title={`IST · ${readable} — drag or use arrow keys to move, double-click or press 0 to reset`}
    >
      <svg className="wc-svg" viewBox="0 0 200 200" aria-hidden="true">
        {/* Matte circular dial */}
        <circle cx="100" cy="100" r="96" className="wc-dial" />

        {/* 24 rounded tick marks */}
        {TICKS.map((t) => (
          <line
            key={t.idx}
            x1="100"
            y1={t.y1}
            x2="100"
            y2={t.y2}
            strokeWidth={t.width}
            className="wc-tick"
            transform={`rotate(${t.angleDeg} 100 100)`}
          />
        ))}

        {/* Strictly IST */}
        <text x="100" y="75" className="wc-city">
          IST
        </text>

        {/* Hour hand */}
        <line
          x1="100"
          y1="100"
          x2="100"
          y2="52"
          strokeWidth="8.5"
          className="wc-hand"
          transform={`rotate(${hourDeg} 100 100)`}
        />

        {/* Minute hand */}
        <line
          x1="100"
          y1="100"
          x2="100"
          y2="34"
          strokeWidth="7.5"
          className="wc-hand"
          transform={`rotate(${minuteDeg} 100 100)`}
        />

        {/* Hollow center pivot ring */}
        <circle cx="100" cy="100" r="7.5" strokeWidth="4.2" className="wc-pivot" />
      </svg>
    </div>
  );
}
