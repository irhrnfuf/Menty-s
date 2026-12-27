'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Calendar, Folder, LayoutGrid, NotebookPen, SquareCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { clamp, stillness, useSpring } from '../common/ActionNode.jsx';

/* 5 quick orbs fanned out from the Productivity & Focus button itself
   using ActionNode's spring-fan origin physics (one spring per orb,
   first-to-last on open, last-to-first reverse fold on close). */
const ORB_ITEMS = [
  { id: 'project', label: 'Project', icon: Folder, angle: -62, dist: 108, tipPos: 'top' },
  { id: 'task', label: 'Task', icon: SquareCheck, angle: -22, dist: 118, tipPos: 'right' },
  { id: 'note', label: 'Note', icon: NotebookPen, angle: 22, dist: 118, tipPos: 'right' },
  { id: 'calendar', label: 'Calendar', icon: Calendar, angle: 62, dist: 108, tipPos: 'bottom' },
  { id: 'workspace', label: 'Productivity & Focus', icon: LayoutGrid, angle: 0, dist: 184, tipPos: 'right' }
];

const BEAT = 90;
const STAGGER = 55;
const BOUNCE = 20;

export default function ProductivityOrbLauncher() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [lit, setLit] = useState([false, false, false, false, false]);
  /* Origin sits AT the center of the Productivity & Focus button so every orb
     visibly travels straight out of the button it belongs to. */
  const [anchorPos, setAnchorPos] = useState({ x: 116, y: 210 });
  const timersRef = useRef([]);
  const unmountTimerRef = useRef(0);
  const still = stillness();

  useEffect(() => {
    const handleNavClick = (e) => {
      const link = e.target?.closest?.('.student-main-nav a[href="#student-productivity"]');
      if (!link) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = link.getBoundingClientRect();
      setAnchorPos({
        x: Math.min(rect.left + rect.width / 2, window.innerWidth - 260),
        y: Math.max(120, Math.min(rect.top + rect.height / 2, window.innerHeight - 150))
      });
      setOpen((prev) => {
        const next = !prev;
        if (next) setMounted(true);
        return next;
      });
    };

    document.addEventListener('click', handleNavClick, true);
    return () => document.removeEventListener('click', handleNavClick, true);
  }, []);

  /* Per-orb target stagger: open runs 0..4, close runs 4..0 (reverse fold) */
  useEffect(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    window.clearTimeout(unmountTimerRef.current);

    const n = ORB_ITEMS.length;
    const gap = still ? 0 : (clamp(STAGGER, 0, 100) / 100) * BEAT;

    for (let i = 0; i < n; i += 1) {
      const place = open ? i : n - 1 - i;
      const delay = gap * place;
      const apply = () =>
        setLit((prev) => {
          if (prev[i] === open) return prev;
          const next = [...prev];
          next[i] = open;
          return next;
        });
      if (delay <= 0) apply();
      else timersRef.current.push(window.setTimeout(apply, delay));
    }

    if (!open && mounted) {
      const settleMs = still ? 0 : gap * (n - 1) + 280;
      unmountTimerRef.current = window.setTimeout(() => {
        setMounted(false);
      }, settleMs);
    }

    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      window.clearTimeout(unmountTimerRef.current);
    };
  }, [open, mounted, still]);

  /* Five springs, always constructed (hooks cannot be conditional). */
  const p0 = useSpring(lit[0] ? 100 : 0, BOUNCE, still);
  const p1 = useSpring(lit[1] ? 100 : 0, BOUNCE, still);
  const p2 = useSpring(lit[2] ? 100 : 0, BOUNCE, still);
  const p3 = useSpring(lit[3] ? 100 : 0, BOUNCE, still);
  const p4 = useSpring(lit[4] ? 100 : 0, BOUNCE, still);
  const progress = [p0, p1, p2, p3, p4];

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const openProductivityTab = () => {
    setOpen(false);
    navigate('/student/productivity');
    if (typeof window.__mentySwitchStudentTab === 'function') {
      window.__mentySwitchStudentTab('productivity');
    } else {
      document.getElementById('hubTabProductivity')?.click();
    }
  };

  const handleOrbClick = (orbId) => {
    setOpen(false);
    if (orbId === 'project') {
      navigate('/student/projects');
      return;
    }
    if (orbId === 'task') {
      navigate('/student/tasks');
      return;
    }
    if (orbId === 'note') {
      navigate('/student/notes');
      return;
    }
    if (orbId === 'calendar') {
      navigate('/student/calendar');
      return;
    }
    openProductivityTab();
  };

  return createPortal(
    <>
      {/* Keep the exact existing blur focus scrim untouched */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="orb-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="wm-orb-scrim"
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      {mounted && (
        <div
          className="wm-orb-cluster"
          style={{ left: anchorPos.x, top: anchorPos.y }}
          role="menu"
          aria-label="Productivity quick orbs"
        >
          {ORB_ITEMS.map((orb, idx) => {
            const Icon = orb.icon;
            const rad = (orb.angle * Math.PI) / 180;
            const tx = Math.round(Math.cos(rad) * orb.dist);
            const ty = Math.round(Math.sin(rad) * orb.dist);
            const isWorkspace = orb.id === 'workspace';
            /* u is allowed past 1.0 so the spring's overshoot carries each orb
               slightly past its resting arc position and settles cleanly. */
            const u = clamp(progress[idx] / 100, 0, 1.4);
            const pop = 0.82 + 0.18 * Math.min(u, 1);

            return (
              <button
                key={orb.id}
                type="button"
                role="menuitem"
                tabIndex={open ? 0 : -1}
                draggable={!isWorkspace}
                onDragStart={(e) => {
                  if (isWorkspace) return;
                  e.dataTransfer.setData('application/menty-widget', orb.id);
                  e.dataTransfer.setData('text/plain', orb.id);
                  e.dataTransfer.effectAllowed = 'copy';
                  window.dispatchEvent(new CustomEvent('menty:widget-drag-start', { detail: { type: orb.id } }));
                }}
                onDragEnd={() => {
                  window.dispatchEvent(new CustomEvent('menty:widget-drag-end'));
                  setOpen(false);
                }}
                onClick={() => handleOrbClick(orb.id)}
                className={`wm-pinterest-orb is-fan-spring ${isWorkspace ? 'is-workspace' : ''}`}
                style={{
                  translate: `${(tx * u).toFixed(1)}px ${(ty * u).toFixed(1)}px`,
                  '--pop': pop.toFixed(3),
                  opacity: clamp(u * 2.2, 0, 1),
                  pointerEvents: open ? 'auto' : 'none'
                }}
                aria-label={orb.label}
              >
                <Icon size={20} strokeWidth={1.8} />
                <span className={`wm-orb-tooltip tip-${orb.tipPos}`}>{orb.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </>,
    document.body
  );
}
