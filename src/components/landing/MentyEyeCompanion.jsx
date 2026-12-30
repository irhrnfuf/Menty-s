import { useEffect, useRef, useState } from 'react';

const WARM_MESSAGES = [
  'Glad you’re here — follow Meera’s case across all three desks.',
  'Attendance, advising, and Form 4B seals — all in one quiet place.',
  'Click any desk below to inspect the live interface.',
  'Ready whenever you are — open the workspace anytime.'
];

/* Quiet interactive Eye-Tracker Bot companion for Menty's hero.
 * Single rAF loop gated by IntersectionObserver, sleeps when settled,
 * blinks naturally, and pops a warm inviting pill directly below on click.
 */
export default function MentyEyeCompanion() {
  const tileRef = useRef(null);
  const eyesRef = useRef(null);
  const blinkRef = useRef(null);
  const dismissTimerRef = useRef(null);
  const msgIdxRef = useRef(0);
  const [message, setMessage] = useState(null);
  const [popKey, setPopKey] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !tileRef.current) return undefined;

    let inView = true;
    let rafId = null;
    let blinkTimer = null;
    let targetX = 0;
    let targetY = 0;
    let currX = 0;
    let currY = 0;
    const maxX = 10;
    const maxY = 8;

    const tick = () => {
      rafId = null;
      if (!inView) return;
      currX += (targetX - currX) * 0.16;
      currY += (targetY - currY) * 0.16;
      if (eyesRef.current) {
        eyesRef.current.style.transform = `translate3d(${currX.toFixed(2)}px, ${currY.toFixed(2)}px, 0)`;
      }
      if (Math.abs(targetX - currX) > 0.05 || Math.abs(targetY - currY) > 0.05) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e) => {
      if (!inView || !tileRef.current) return;
      const rect = tileRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const factor = Math.min(1, dist / 320);
      const angle = Math.atan2(dy, dx);
      targetX = Math.cos(angle) * maxX * factor;
      targetY = Math.sin(angle) * maxY * factor;
      if (rafId === null) rafId = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (!inView && rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(tileRef.current);

    const scheduleBlink = () => {
      const delay = 3000 + Math.random() * 2800;
      blinkTimer = setTimeout(() => {
        if (inView && blinkRef.current) {
          blinkRef.current.classList.add('is-blinking');
          setTimeout(() => blinkRef.current?.classList.remove('is-blinking'), 150);
        }
        scheduleBlink();
      }, delay);
    };
    scheduleBlink();

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (blinkTimer) clearTimeout(blinkTimer);
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  function handleClick() {
    const idx = msgIdxRef.current % WARM_MESSAGES.length;
    msgIdxRef.current += 1;
    setMessage(WARM_MESSAGES[idx]);
    setPopKey((k) => k + 1);

    if (blinkRef.current) {
      blinkRef.current.classList.add('is-blinking');
      setTimeout(() => blinkRef.current?.classList.remove('is-blinking'), 150);
    }

    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    dismissTimerRef.current = setTimeout(() => setMessage(null), 4000);
  }

  return (
    <span className="ml-companion-wrap">
      <button
        ref={tileRef}
        type="button"
        className="ml-companion-btn"
        aria-label="Say hello to Menty"
        onClick={handleClick}
      >
        <svg viewBox="0 0 100 100" className="ml-companion-svg" aria-hidden="true">
          <path
            d="M28 4 H72 A24 24 0 0 1 96 28 V72 A24 24 0 0 1 72 96 H28 A24 24 0 0 1 4 72 V28 A24 24 0 0 1 28 4 Z"
            fill="#1c1917"
          />
          <g ref={eyesRef} className="ml-eye-pupils">
            <g ref={blinkRef} className="ml-eye-blink">
              <rect x="31" y="36" width="12.5" height="26" rx="6.25" fill="#f7f5f0" />
              <rect x="56.5" y="36" width="12.5" height="26" rx="6.25" fill="#f7f5f0" />
            </g>
          </g>
        </svg>
      </button>
      {message && (
        <span key={popKey} className="ml-companion-pill" role="status" aria-live="polite">
          {message}
        </span>
      )}
    </span>
  );
}
