import { useEffect, useRef } from 'react';

/* Interactive Eye-Tracker Bot piece travelling inline with WELCOME in the marquee.
 * Same height, baseline, direction, and motion as the headline; eyes smoothly
 * follow the pointer when hovered (or anywhere nearby) with occasional blinks.
 */
function EyeTrackerBotTile({ className = '' }) {
  const tileRef = useRef(null);
  const eyesRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let rafId = null;
    let blinkTimer = null;
    let targetX = 0;
    let targetY = 0;
    let currX = 0;
    let currY = 0;
    let isHovered = false;

    const maxX = 11;
    const maxY = 9;

    const onPointerMove = (e) => {
      const tile = tileRef.current;
      if (!tile) return;
      const rect = tile.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      // More responsive when directly hovered or close to the tile
      const range = isHovered ? Math.max(rect.width * 0.45, 70) : 420;
      const factor = Math.min(1, dist / range);
      const angle = Math.atan2(dy, dx);
      targetX = Math.cos(angle) * maxX * factor;
      targetY = Math.sin(angle) * maxY * factor;
    };

    const onEnter = () => {
      isHovered = true;
    };
    const onLeave = () => {
      isHovered = false;
      targetX = 0;
      targetY = 0;
    };

    const tile = tileRef.current;
    tile?.addEventListener('pointerenter', onEnter);
    tile?.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const tick = () => {
      currX += (targetX - currX) * 0.14;
      currY += (targetY - currY) * 0.14;
      if (eyesRef.current) {
        eyesRef.current.style.transform = `translate3d(${currX.toFixed(2)}px, ${currY.toFixed(2)}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2800;
      blinkTimer = setTimeout(() => {
        const el = eyesRef.current;
        if (el) {
          el.classList.add('is-blinking');
          setTimeout(() => {
            el.classList.remove('is-blinking');
            scheduleBlink();
          }, 150);
        } else {
          scheduleBlink();
        }
      }, delay);
    };
    scheduleBlink();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (blinkTimer) clearTimeout(blinkTimer);
      tile?.removeEventListener('pointerenter', onEnter);
      tile?.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <span
      ref={tileRef}
      className={`ml-eye-tile ${className}`.trim()}
      role="img"
      aria-label="Menty interactive eye tracker"
    >
      <svg viewBox="0 0 100 100" className="ml-eye-svg" aria-hidden="true">
        <path
          d="M28 4 H72 A24 24 0 0 1 96 28 V72 A24 24 0 0 1 72 96 H28 A24 24 0 0 1 4 72 V28 A24 24 0 0 1 28 4 Z"
          fill="#1c1917"
        />
        <g ref={eyesRef} className="ml-eye-pupils">
          <rect x="31" y="36" width="12.5" height="26" rx="6.25" fill="#f7f5f0" />
          <rect x="56.5" y="36" width="12.5" height="26" rx="6.25" fill="#f7f5f0" />
        </g>
      </svg>
    </span>
  );
}

/* Better Off-inspired full-bleed WELCOME marquee with the Eye-Tracker Bot
 * trailing the word at the exact same height, direction, and velocity.
 */
export default function WelcomeMarquee() {
  const items = [0, 1, 2, 3];

  return (
    <div className="ml-marquee-shell" aria-label="Welcome to Menty">
      <div className="ml-marquee-mask">
        <div className="ml-marquee-rise ml-hero-marquee">
          <div className="ml-marquee-track">
            {[0, 1].map((dup) => (
              <div className="ml-marquee-group" key={dup} aria-hidden={dup === 1}>
                {items.map((idx) => (
                  <div className="ml-marquee-unit" key={`${dup}-${idx}`}>
                    <span className="ml-marquee-word">WELCOME</span>
                    <EyeTrackerBotTile />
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
