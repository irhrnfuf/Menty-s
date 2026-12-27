'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import WorldClockCard from './WorldClockCard.jsx';
import AppleMusicFocusWidget from './AppleMusicFocusWidget.jsx';

const DAY_POS_KEY = 'menty_day_card_pos_v1';
const DEAN_DAY_POS_KEY = 'menty_dean_day_card_pos_v1';

function getDayScene(date) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) {
    return { key: 'morning', label: 'Morning', src: '/images/day/morning.jpg' };
  }
  if (hour >= 12 && hour < 17) {
    return { key: 'midday', label: 'Midday', src: '/images/day/midday.jpg' };
  }
  if (hour >= 17 && hour < 21) {
    return { key: 'evening', label: 'Evening', src: '/images/day/evening.jpg' };
  }
  return { key: 'night', label: 'After dark', src: '/images/day/night.jpg' };
}

function formatDateParts(date) {
  const day = String(date.getDate());
  const month = date.toLocaleString('en-US', { month: 'long' }).toUpperCase();
  const year = date.getFullYear();
  return { day, monthYear: `${month} ${year}` };
}

function loadDayOffset(storageKey = DAY_POS_KEY) {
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

function DayBanner({ now, showClock = false, variant = 'mentor' }) {
  const isStudent = variant === 'student' || (showClock && variant === 'mentor');
  const isDean = variant === 'dean';
  const draggable = isStudent || isDean;
  const dayStorageKey = isDean ? DEAN_DAY_POS_KEY : DAY_POS_KEY;

  const scene = getDayScene(now);
  const { day, monthYear } = formatDateParts(now);

  const [offset, setOffset] = useState(() => (draggable ? loadDayOffset(dayStorageKey) : { x: 0, y: 0 }));
  const [isDragging, setIsDragging] = useState(false);
  const cardRef = useRef(null);
  const dragRef = useRef(null);

  const handlePointerDown = (e) => {
    if (!draggable || e.button !== 0) return;
    const el = cardRef.current;
    const row = el?.parentElement;
    if (!el || !row) return;

    e.preventDefault();
    el.setPointerCapture(e.pointerId);

    const rowRect = row.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const baseLeft = elRect.left - offset.x;

    const minX = rowRect.left - baseLeft;
    const maxX = Math.max(minX, rowRect.right - elRect.width - baseLeft);

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
      minX,
      maxX
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const nextX = Math.min(d.maxX, Math.max(d.minX, d.originX + (e.clientX - d.startX)));
    const nextY = Math.min(12, Math.max(-12, d.originY + (e.clientY - d.startY)));
    setOffset({ x: Math.round(nextX), y: Math.round(nextY) });
  };

  const finishDrag = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    setOffset((prev) => {
      const settled = { x: prev.x, y: 0 };
      try {
        localStorage.setItem(dayStorageKey, JSON.stringify(settled));
      } catch {
        // Ignore storage errors
      }
      return settled;
    });
  };

  const handleDoubleClick = () => {
    if (!draggable) return;
    setOffset({ x: 0, y: 0 });
    try {
      localStorage.removeItem(dayStorageKey);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <section
      className={
        isDean
          ? 'orbital-header-row orbital-header-row--dean-pair'
          : isStudent
            ? 'orbital-header-row orbital-header-row--student-pair'
            : 'orbital-header-row orbital-header-row--full'
      }
      aria-label={draggable ? "Today's Day Card and IST Clock" : "Today's Day Card"}
    >
      <article
        ref={cardRef}
        className={`orbital-day-card orbital-day-card--full ${draggable ? 'is-draggable-day' : ''} ${isDragging ? 'is-dragging' : ''}`}
        aria-label={`Today is ${day} ${monthYear} (${scene.label})`}
        title={draggable ? 'Drag to reposition, double-click to reset' : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onDoubleClick={handleDoubleClick}
        style={{
          borderRadius: 'var(--radius-card)',
          borderColor: 'var(--border-primary)',
          ...(draggable ? { transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` } : {})
        }}
      >
        <img
          src={scene.src}
          alt={`${scene.label} landscape`}
          className="orbital-day-card-bg"
          draggable={false}
        />
        <div
          className="orbital-day-plate"
          data-translucent=""
          style={{
            background: 'color-mix(in srgb, var(--card-background) 90%, transparent)',
            border: '1px solid var(--border-primary)',
            borderRadius: 'var(--radius-panel)',
            boxShadow: 'var(--shadow-md)'
          }}
        >
          <span
            className="orbital-day-num tabular-nums"
            style={{
              fontFamily: 'var(--font-serif)',
              fontWeight: 400,
              color: 'var(--text-primary)'
            }}
          >
            {day}
          </span>
          <span
            className="orbital-day-month"
            style={{
              fontFamily: 'var(--font-mono)',
              color: 'var(--text-secondary)'
            }}
          >
            {monthYear}
          </span>
        </div>
      </article>
      {isDean ? <WorldClockCard storageKey="menty_dean_ist_clock_pos_v1" /> : null}
      {isStudent ? <WorldClockCard /> : null}
      {isStudent ? <AppleMusicFocusWidget /> : null}
    </section>
  );
}

export default function OrbitalDayHeaderRow() {
  const [mentorHost, setMentorHost] = useState(null);
  const [studentHost, setStudentHost] = useState(null);
  const [deanHost, setDeanHost] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const syncHosts = () => {
      const m = document.getElementById('mentorOrbitalHeaderMount');
      const s = document.getElementById('studentOrbitalHeaderMount');
      const d = document.getElementById('deanOrbitalHeaderMount');
      setMentorHost((prev) => (prev === m ? prev : m));
      setStudentHost((prev) => (prev === s ? prev : s));
      setDeanHost((prev) => (prev === d ? prev : d));
    };
    syncHosts();
    const id = setInterval(syncHosts, 500);
    return () => clearInterval(id);
  }, []);

  return (
    <>
      {mentorHost ? createPortal(<DayBanner now={now} variant="mentor" />, mentorHost) : null}
      {studentHost ? createPortal(<DayBanner now={now} variant="student" showClock />, studentHost) : null}
      {deanHost ? createPortal(<DayBanner now={now} variant="dean" />, deanHost) : null}
    </>
  );
}
