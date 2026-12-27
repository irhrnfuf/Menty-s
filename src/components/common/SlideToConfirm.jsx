import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import './slide-to-confirm.css';

/* ══ Slide to confirm ═════════════════════════════════════
   MIT licensed — bencho.dev/licence

   A handle you push across a track. It follows the finger
   exactly, and past the mark it takes over and finishes the
   journey itself.

   THE HANDLE BECOMES THE ANSWER. On commit it does not hand
   over to a tick somewhere else — it unfurls leftward and
   fills the track it was crossing, and the arrow it was
   carrying becomes a check. One object changing shape, which
   is the case a morph is actually for, and the reason this
   needs no second element to say "done".

   The right edge does not move while that happens: the width
   grows by exactly what the offset loses. So the handle
   arrives, plants itself, and opens out behind it. */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const SPAN = 280;
const H = 56;
/* the inset the handle keeps from the track, all four sides */
const PAD = 4;
/* the handle is a circle in a 56 track, so it is sized by the
   HEIGHT and the width knob does not touch it. Widening the
   track buys travel, not a longer handle — the thing you push
   stays the thing you push. */
const GRIP = H - PAD * 2;
/* the shortest track worth drawing. Below this the centred
   label starts to sit under the resting handle, which is the
   one collision this layout has. */
const MIN = 220;
const MAX = 380;

/* a pill, and the top of the Corner knob */
const CORNER = H / 2;
const SPEED = 50;

/* ── how far the swell is, and it is TINY ──────────────────
   The dot sits four pixels inside the track, so the ring round
   it is the whole budget for a hover. 3% of 48 is 1.4, which
   is 0.7 a side and leaves 3.3 — the liquid toggle's note is
   the long version of this arithmetic. */
const SWELL = 1.03;

/* how long the finished state stands before it resets. It has
   to reset: the wall keeps one instance of a block for the
   session, so a slide that stayed confirmed would show every
   later visitor a component with nothing to do — the fault the
   Notify demo had. */
const HOLD = 1500;

export function SlideToConfirm({
  /* the track's corner, px. The handle's is this less the
     inset, which is the concentric rule every nested pair on
     this bench follows. */
  corner = CORNER,
  /* how quickly it takes over once you let go, 0..100 */
  speed = SPEED,
  /* the track's length, px. Everything that reads as distance
     in this component — the mark, the label's fade, the
     arrow's — is a fraction of the travel rather than a fixed
     number of pixels, so all of it follows this. */
  width = SPAN,
  label = 'Slide to confirm',
  confirmedLabel = 'Confirmed',
  onConfirm,
  disabled = false,
  ready = false,
  stayConfirmed = false,
  fullWidth = false
} = {}) {
  const [done, setDone] = useState(false);
  const [held, setHeld] = useState(false);
  const [hot, setHot] = useState(false);
  const wrapRef = useRef(null);
  const [measuredWidth, setMeasuredWidth] = useState(width);
  const track = useRef(null);
  /* the live grab. A ref rather than state for the reason every
     drag on this bench uses one: it changes on every frame of a
     gesture, which is exactly the value that must not render. */
  const grip = useRef(null);
  const beat = useRef(0);

  const x = useMotionValue(0);
  /* ── where the handle planted itself ─────────────────────
     Zero except while it is unfurling, and then it is the
     offset the handle had when it committed. The width is
     `GRIP + (anchor - x)`, so PAD + x + width comes to
     PAD + GRIP + anchor — a number with no x in it. The right
     edge is therefore stationary BY ARITHMETIC rather than by
     two animations agreeing.

     It was two: `x` on one spring and `width` on another with
     the same numbers, which is not the same thing at all. They
     start a frame apart and drift, and the right edge measured
     6.8px of wobble across the morph. One value read twice
     cannot do that. */
  const anchor = useMotionValue(0);
  /* ── the settle ──────────────────────────────────────────
     The unfurl ends with the handle exactly filling the track
     and nothing else happening, which reads as the animation
     stopping rather than as the thing landing. A dip of about
     three per cent and back gives it somewhere to arrive.

     On the TRACK, so the whole block gives at once — the
     handle is the track by then, and scaling the two
     separately would be two objects where there is one. It is
     the palette's beat, and the same trade: a scale drags the
     corner radius with it, which at 2.6% is under a pixel on a
     28px corner and nobody reads a pulse as a change of shape.

     Its own clock rather than the spring's. The spring is
     nearly there for most of its run, so a dip read off it
     would spike in the first two frames and be flat for the
     rest — the note the player's bounce carries. And the peak
     sits late, at 0.62, so the block gathers as it lands
     instead of pulsing before it. */
  const pulse = useMotionValue(1);
  /* the arrow's own fade, so it can leave on the COMMIT rather
     than on x — see where it is read */
  const shown = useMotionValue(1);

  /* ── the width is READ EVERY RENDER, not captured ────────
     Every derived value below is built with an inline closure,
     and useTransform re-runs those during the render that
     changes them — so moving this knob re-derives the mark,
     the fade and the wash on the same frame the number
     changes. Nothing here has to be told the width moved. */
  useEffect(() => {
    if (!fullWidth || !wrapRef.current) return;
    const el = wrapRef.current;
    const update = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setMeasuredWidth(next);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fullWidth]);

  const span = fullWidth
    ? Math.max(MIN, Math.round(measuredWidth || width))
    : clamp(Math.round(width), MIN, MAX);
  const TRAVEL = span - PAD * 2 - GRIP;

  const r = clamp(corner, 0, CORNER);
  /* ── the handle's corner is DERIVED ──────────────────────
     `r - PAD`, floored at zero: the radius of a thing inside
     another, less the gap between them, is what keeps the two
     curves parallel. At r = 0 both are square together rather
     than a square track holding a rounded handle. */
  const gripR = Math.max(0, r - PAD);
  /* ── the end IS the commit, and there is no knob ─────────
     There was a Commit dial, 40..100, and it had no meaning to
     set: a slide-to-confirm that fires at 60% is one you can
     trigger by knocking the handle, which is the single thing
     the gesture exists to prevent. The only honest answer is
     the end of the track, so the end is what it is. */
  const mark = TRAVEL;

  /* ── SPEED, and deliberately not Bounce ──────────────────
     There was a Bounce knob and it had to go, for the reason
     the liquid toggle's did: this shape has a hard wall at
     both ends. On commit the handle exactly fills the track,
     so there is nowhere for an overshoot to go — and because
     the right edge is pinned by the arithmetic above, the
     overshoot came out of the LEFT edge instead. Measured at
     Bounce 50: the handle shot 42px out of its own track.

     A dial whose every setting above zero breaks the component
     is not a dial. Speed is the real question here — how fast
     it takes over once you let go — and the damping is derived
     to sit exactly on critical, so nothing overshoots at any
     setting of it.

     zeta = c / (2 * sqrt(k * m)), so c at zeta 1 is
     2 * sqrt(k * m). Written that way the knob can move the
     stiffness freely and the spring stays honest. */
  const stiff = 260 + (clamp(speed, 0, 100) / 100) * 640;
  /* the COMMIT stays exactly on critical. It has a wall at the
     far end and the settle is what gives it a landing. */
  const spring = {
    type: 'spring',
    stiffness: stiff,
    damping: 2 * Math.sqrt(stiff * 0.9),
    mass: 0.9
  };
  /* ── the RETURN is not ───────────────────────────────────
     0.62 of critical, so it arrives with something left over
     rather than stopping dead. The overshoot never shows as
     movement — `seen` clamps the position at the wall — it
     shows as the squash above, which is the same energy
     spent somewhere it fits. */
  const home = { ...spring, damping: 2 * Math.sqrt(stiff * 0.9) * 0.62 };

  /* ── THE DRAG IS FOLLOWED ON THE WINDOW ────────────────── */
  const loose = useRef(null);
  const live = useRef({ move: () => {}, up: () => {} });

  useEffect(
    () => () => {
      window.clearTimeout(beat.current);
      loose.current?.();
    },
    []
  );

  const watch = () => {
    loose.current?.();
    const onMove = (e) => live.current.move(e);
    const onUp = (e) => {
      live.current.up(e);
      loose.current?.();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    loose.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      loose.current = null;
    };
  };

  /* ── everything else is read off x ─────────────────────── */
  const seen = useTransform(x, (v) => clamp(v, 0, TRAVEL));
  const wide = useTransform([seen, anchor], ([v, a]) => GRIP + clamp(a - v, 0, TRAVEL));

  /* ── the overshoot becomes a SQUASH ────────────────────── */
  const over = useTransform(x, (v) => Math.max(0, -v));
  const squash = useTransform(over, (o) => 1 - Math.min(0.08, o / 110));
  const wash = useTransform(seen, (v) => v + GRIP);
  const say = useTransform(seen, [0, TRAVEL * 0.55], [1, 0]);
  /* ── AND IT ANSWERS THE COMMIT, not just x ─────────────── */
  const arrow = useTransform([seen, shown], ([v, on]) =>
    on * clamp(1 - (v - TRAVEL * 0.55) / (TRAVEL * 0.4), 0, 1)
  );

  const sx = useTransform(squash, (q) => q * (hot && !held && !done ? SWELL : 1));
  const sy = useTransform(squash, (q) => (1 / q) * (hot && !held && !done ? SWELL : 1));

  const local = (clientX) => {
    const box = track.current?.getBoundingClientRect();
    if (!box) return 0;
    const k = box.width / span;
    return (clientX - box.left) / (k || 1);
  };

  const resetTrack = () => {
    setDone(false);
    animate(shown, 1, { duration: 0.22, delay: 0.12 });
    animate(anchor, 0, { type: 'spring', stiffness: 380, damping: 34, mass: 0.9 });
  };

  const finish = async () => {
    anchor.set(x.get());
    animate(shown, 0, { duration: 0.16 });
    animate(x, 0, spring);
    animate(pulse, [1, 0.974, 1], {
      duration: 0.42,
      times: [0, 0.62, 1],
      ease: [0.33, 0.55, 0.2, 1],
      delay: 0.1
    });

    if (onConfirm) {
      const ok = await onConfirm();
      if (ok === false) {
        resetTrack();
        return;
      }
      setDone(true);
      if (stayConfirmed) return;
    } else {
      setDone(true);
    }

    beat.current = window.setTimeout(resetTrack, HOLD);
  };

  const down = (e) => {
    if (done || disabled) return;
    e.stopPropagation();
    grip.current = { id: e.pointerId, grab: null, moved: false };
    setHeld(true);
    try {
      track.current?.setPointerCapture(e.pointerId);
    } catch {
      /* not live */
    }
    watch();
  };

  const move = (e) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const at = local(e.clientX);
    if (g.grab === null) {
      g.grab = at - x.get();
      return;
    }
    const next = clamp(at - g.grab, 0, TRAVEL);
    if (Math.abs(next - x.get()) > 0.5) g.moved = true;
    x.set(next);
  };

  const up = (e) => {
    const g = grip.current;
    if (!g) return;
    grip.current = null;
    try {
      track.current?.releasePointerCapture?.(e.pointerId);
    } catch {
      /* never captured */
    }
    setHeld(false);
    if (x.get() >= mark) finish();
    else animate(x, 0, home);
  };

  useEffect(() => {
    live.current = { move, up };
  });

  const isConfirmed = done || stayConfirmed;

  return (
    <div
      ref={wrapRef}
      className="sld"
      style={{ width: fullWidth ? '100%' : span, height: H }}
    >
      <motion.div
        className="sld-track"
        ref={track}
        style={{ borderRadius: r, scale: pulse }}
        data-held={held || undefined}
        data-done={isConfirmed || undefined}
        data-ready={ready || undefined}
        data-disabled={disabled || undefined}
        onPointerDown={down}
      >
        <motion.i
          className="sld-wash"
          aria-hidden="true"
          style={{ width: wash, borderRadius: gripR }}
        />

        <motion.span className="sld-say" style={{ opacity: say }}>
          {label}
        </motion.span>

        <motion.button
          type="button"
          className="sld-grip"
          onPointerEnter={() => setHot(true)}
          onPointerLeave={() => setHot(false)}
          style={{
            x: seen,
            scaleX: sx,
            scaleY: sy,
            width: wide,
            borderRadius: gripR
          }}
          transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.7 }}
          aria-label={isConfirmed ? confirmedLabel : label}
        >
          <motion.span className="sld-arrow" style={{ opacity: arrow }} aria-hidden="true">
            <ArrowRight size={20} strokeWidth={2} />
          </motion.span>

          <motion.span
            className="sld-done"
            aria-hidden="true"
            style={{ visibility: 'hidden', display: 'none' }}
          >
            <Check size={20} strokeWidth={2} />
            {confirmedLabel}
          </motion.span>
        </motion.button>

        {isConfirmed && (
          <motion.div
            className="sld-confirmed-pill"
            role="status"
            style={{ borderRadius: gripR }}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          >
            <Check size={18} strokeWidth={2.2} />
            <span>{confirmedLabel}</span>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

export default SlideToConfirm;
