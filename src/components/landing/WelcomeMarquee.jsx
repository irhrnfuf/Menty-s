import { useEffect, useRef, useState } from 'react';

const WARM_MESSAGES = [
  'Glad you’re here — take a look around.',
  'Your calm academic desk is right this way.',
  'Attendance, advising, and focus — all in one quiet place.',
  'Students, mentors, and deans, finally on the same page.',
  'Ready whenever you are — open the workspace anytime.'
];

/* Interactive Eye-Tracker Bot piece travelling inline with WELCOME in the marquee.
 * Single shared rAF + pointermove loop hoisted to WelcomeMarquee (zero per-tile
 * layout thrash), paused automatically when scrolled out of view.
 */
function EyeTrackerBotTile({ className = '', messageIndexRef, registerEye, isDuplicate }) {
  const tileRef = useRef(null);
  const eyesRef = useRef(null);
  const blinkRef = useRef(null);
  const dismissTimerRef = useRef(null);
  const [message, setMessage] = useState(null);
  const [popKey, setPopKey] = useState(0);

  useEffect(() => {
    const unregister = registerEye({
      getTile: () => tileRef.current,
      getEyes: () => eyesRef.current,
      getBlink: () => blinkRef.current
    });
    return () => {
      unregister();
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, [registerEye]);

  function handleClick() {
    const idx = messageIndexRef.current % WARM_MESSAGES.length;
    messageIndexRef.current += 1;
    setMessage(WARM_MESSAGES[idx]);
    setPopKey((k) => k + 1);

    const el = blinkRef.current;
    if (el) {
      el.classList.add('is-blinking');
      setTimeout(() => el.classList.remove('is-blinking'), 150);
    }

    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    dismissTimerRef.current = setTimeout(() => {
      setMessage(null);
    }, 3800);
  }

  return (
    <span className={`ml-eye-wrap ${className}`.trim()}>
      <button
        ref={tileRef}
        type="button"
        className="ml-eye-tile"
        aria-label={isDuplicate ? undefined : 'Say hello to Menty'}
        tabIndex={isDuplicate ? -1 : 0}
        onClick={handleClick}
      >
        <svg viewBox="0 0 100 100" className="ml-eye-svg" aria-hidden="true">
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
        <span key={popKey} className="ml-eye-pill" role="status" aria-live="polite">
          {message}
        </span>
      )}
    </span>
  );
}

/* Better Off-inspired full-bleed WELCOME marquee with the Eye-Tracker Bot
 * trailing the word at the exact same height, direction, and velocity.
 */
export default function WelcomeMarquee() {
  const items = [0, 1, 2, 3];
  const shellRef = useRef(null);
  const messageIndexRef = useRef(0);
  const registryRef = useRef(new Set());

  const registerEye = useRef((entry) => {
    const state = {
      ...entry,
      targetX: 0,
      targetY: 0,
      currX: 0,
      currY: 0
    };
    registryRef.current.add(state);
    return () => registryRef.current.delete(state);
  }).current;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !shellRef.current) return undefined;

    let inView = true;
    let rafId = null;
    let blinkTimer = null;
    const maxX = 11;
    const maxY = 9;

    const startLoop = () => {
      if (rafId !== null || !inView) return;
      rafId = requestAnimationFrame(tick);
    };

    const tick = () => {
      rafId = null;
      if (!inView) return;
      let needsMore = false;

      registryRef.current.forEach((s) => {
        s.currX += (s.targetX - s.currX) * 0.16;
        s.currY += (s.targetY - s.currY) * 0.16;
        const eyes = s.getEyes();
        if (eyes) {
          eyes.style.transform = `translate3d(${s.currX.toFixed(2)}px, ${s.currY.toFixed(2)}px, 0)`;
        }
        if (Math.abs(s.targetX - s.currX) > 0.05 || Math.abs(s.targetY - s.currY) > 0.05) {
          needsMore = true;
        }
      });

      if (needsMore) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e) => {
      if (!inView) return;
      const vw = window.innerWidth;
      registryRef.current.forEach((s) => {
        const tile = s.getTile();
        if (!tile) return;
        const rect = tile.getBoundingClientRect();
        // Skip tiles currently off-screen horizontally
        if (rect.right < -60 || rect.left > vw + 60) return;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const factor = Math.min(1, dist / 360);
        const angle = Math.atan2(dy, dx);
        s.targetX = Math.cos(angle) * maxX * factor;
        s.targetY = Math.sin(angle) * maxY * factor;
      });
      startLoop();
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
    observer.observe(shellRef.current);

    const scheduleBlink = () => {
      const delay = 2800 + Math.random() * 2600;
      blinkTimer = setTimeout(() => {
        if (inView) {
          registryRef.current.forEach((s) => {
            const el = s.getBlink();
            if (el) {
              el.classList.add('is-blinking');
              setTimeout(() => el.classList.remove('is-blinking'), 150);
            }
          });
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
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <div className="ml-marquee-shell" ref={shellRef} aria-label="Welcome to Menty">
      <div className="ml-marquee-mask">
        <div className="ml-marquee-rise ml-hero-marquee">
          <div className="ml-marquee-track">
            {[0, 1].map((dup) => (
              <div className="ml-marquee-group" key={dup} aria-hidden={dup === 1}>
                {items.map((idx) => (
                  <div className="ml-marquee-unit" key={`${dup}-${idx}`}>
                    <span className="ml-marquee-word">WELCOME</span>
                    <EyeTrackerBotTile
                      messageIndexRef={messageIndexRef}
                      registerEye={registerEye}
                      isDuplicate={dup === 1 || idx > 0}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
