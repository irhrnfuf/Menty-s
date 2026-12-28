import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import './budget-donut.css';

/* ══ Budget donut ═══════════════════════════════════════════
   A month's budget as a ring of soft slices, one a category. Tap one
   and it comes forward, the others step back, and the figure in the
   middle rolls to what that category costs. Tap it again, or the
   hole, and it settles back.

   ── TWO VIEWS, ONE RING ───────────────────────────────────
   Flat is the ring seen from straight above; 3D is the same ring lying
   on the table with walls under it. `t` is how far it has tipped over,
   and everything in between is drawn, so a change of view is the ring
   itself going over: it leans back, widens and turns once round, and
   its slices rise out of the table one after another. Going back they
   sink first and the ring stands up.

   ── DRAWN, NOT 3D ──────────────────────────────────────────
   Plain SVG. A point at angle a, radius r and height z sits at
   (r cos, r sin × tilt − z). A wall is the stretch of a slice's
   outline that faces you, pulled down to the table. Walls first, far
   to near, then the tops, and the lifted slice last of all.

   ── SPRINGS ────────────────────────────────────────────────
   Each slice has a lift, a hover, a drop and a rise, all integrated
   here on one rAF that only runs while something is moving. Lift is
   slightly under-damped, so a slice comes out a touch past its mark
   and settles, the way a thing picked up does.

   ── SOUND ──────────────────────────────────────────────────
   A soft low pat as a slice lifts, pitched by its place on the ring;
   a lower, quieter dab as it settles back; a faint lift as the
   pointer crosses a slice; a soft sweep as the ring goes over. */

const DEFAULT_CATS = [
  { name: 'Housing', amount: 144, hue: '#3d7bff' },
  { name: 'Food', amount: 61, hue: '#c86ff0' },
  { name: 'Transport', amount: 29, hue: '#ffb224' },
  { name: 'Fun', amount: 32, hue: '#34c759' },
  { name: 'Savings', amount: 93, hue: '#38bdf8' }
];
const MONO = [100, 72, 54, 38, 24]; /* ink steps for Mono */

const W = 360;
const PLOT = 320; /* the card's inner width */
const VIEWS = ['3D', 'Flat'];
const H = 204; /* the drawing's height, the same in both styles */
const CX = PLOT / 2;
const CY = H / 2; /* and where the figure sits in both */
/* each pair is [Flat, 3D] */
const BIG = [92, 130]; /* outer radius */
const TILT = [1, 0.6]; /* 1 is straight down */
const ROUND = [8, 10]; /* a slice's corners */
const GAP = 5; /* air between two slices */
const SWELL = 7; /* Flat: how far a picked slice grows outward */
const LIFT_OUT = 16; /* 3D: how far it moves out along its middle */
const LIFT_UP = 12; /* and how far up at the back; a slice at the front only comes
   forward, or the two would cancel and it would hardly move */
const DROP = 46; /* 3D: px the slices fall from on first view */
const mix = (p, t) => p[0] + (p[1] - p[0]) * t;

const defaultFmt = (n) => `$${n.toLocaleString('en-US')}`;

const rad = (a) => ((a - 90) * Math.PI) / 180;

/* a slice from above, clockwise. Each corner is a small circle touching
   both the arc and the cut */
function outline(a0, a1, ri, ro, c) {
  const off = GAP / 2 + c;
  const out = [];
  const bend = (x, y, rr, from, to, n) => {
    for (let k = 0; k <= n; k++) {
      const t = from + ((to - from) * k) / n;
      out.push([x + rr * Math.cos(t), y + rr * Math.sin(t)]);
    }
  };
  const A = rad(a0);
  const B = rad(a1);
  const Q = Math.PI / 2;
  const go = Math.asin(Math.min(0.95, off / Math.max(1, ro - c)));
  const gi = Math.asin(Math.min(0.95, off / Math.max(1, ri + c)));
  const at = (t, rr) => [rr * Math.cos(t), rr * Math.sin(t)];
  bend(...at(A + go, ro - c), c, A - Q, A + go, 6);
  bend(0, 0, ro, A + go, B - go, Math.max(2, Math.ceil((a1 - a0) / 3)));
  bend(...at(B - go, ro - c), c, B - go, B + Q, 6);
  bend(...at(B - gi, ri + c), c, B + Q, B - gi + Math.PI, 6);
  bend(0, 0, ri, B - gi, A + gi, Math.max(2, Math.ceil((a1 - a0) / 3)));
  bend(...at(A + gi, ri + c), c, A + gi - Math.PI, A - Q, 6);
  /* where two bends meet the point is there twice, which would cut a wall in two */
  return out.filter((p, k) => {
    const q = out[(k + 1) % out.length];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4;
  });
}

/* the stretches of an outline that face you: the ones running right to left */
function facing(pts) {
  const n = pts.length;
  const runs = [];
  const near = pts.map((p, k) => pts[(k + 1) % n][0] < p[0] - 1e-6);
  const start = near.findIndex((v, k) => v && !near[(k + n - 1) % n]);
  for (let k = 0; k < n && start >= 0; k++) {
    const j = (start + k) % n;
    if (!near[j]) continue;
    if (!near[(j + n - 1) % n]) runs.push([pts[j]]);
    runs[runs.length - 1].push(pts[(j + 1) % n]);
  }
  return runs;
}
const line = (pts) => pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L ');

/* a spring per value, integrated by hand so one loop moves them all */
const settle = (s) => Math.abs(s.x - s.to) < 0.001 && Math.abs(s.v) < 0.001;

function Figure({ v, up }) {
  return (
    <span className="bdg-roll" aria-hidden="true">
      {v.split('').map((c, i) => (
        <span key={`${v.length - i}`} className="bdg-wheel">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={c}
              className="bdg-digit"
              initial={{ y: up ? '0.3em' : '-0.3em', opacity: 0, filter: 'blur(3px)' }}
              animate={{ y: '0em', opacity: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(3px)', transition: { duration: 0.14 } }}
              transition={{ duration: 0.45, ease: [0.34, 1.45, 0.64, 1], delay: i * 0.03 }}
            >
              {c}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

function makeSnapshot(liftArr, hovArr, dropArr, tipSpring, riseArr, topIdx) {
  return {
    lift: liftArr.map((s) => s.x),
    hov: hovArr.map((s) => s.x),
    drop: dropArr.map((s) => s.x),
    tip: tipSpring.x,
    rise: riseArr.map((s) => s.x),
    top: topIdx
  };
}

export function BudgetDonut({
  eyebrow = null,
  title = 'Budget',
  items = DEFAULT_CATS,
  tone = 'Colour',
  depth = 24,
  hole = 68,
  defaultView = '3D',
  totalLabel = null,
  totalCaption = null,
  formatValue = defaultFmt,
  formatLegend = null,
  onSelect = null,
  fluid = false
}) {
  const cats = items && items.length > 0 ? items : DEFAULT_CATS;
  const total = useMemo(() => Math.max(1, cats.reduce((s, c) => s + Number(c.amount || 0), 0)), [cats]);
  const spans = useMemo(() => {
    const out = [];
    let a = 0;
    for (let i = 0; i < cats.length; i += 1) {
      const next = a + (Number(cats[i].amount || 0) / total) * 360;
      out.push([a, next]);
      a = next;
    }
    return out;
  }, [cats, total]);

  const root = useRef(null);
  const [sel, setSel] = useState(null);
  const [prevSel, setPrevSel] = useState(null);
  const [hot, setHot] = useState(null);
  const [view, setView] = useState(defaultView);
  const solid = view === '3D';
  const uid = useId();

  /* the slice drawn last: the lifted one, and still the one coming down
     until another is lifted, so it never sinks under its neighbours
     on the way back into the ring */
  const top = useRef(null);
  const lift = useRef(cats.map(() => ({ x: 0, v: 0, to: 0 })));
  const hov = useRef(cats.map(() => ({ x: 0, v: 0, to: 0 })));
  const drop = useRef(cats.map(() => ({ x: 1, v: 0, to: 1 })));
  const tip = useRef({ x: solid ? 1 : 0, v: 0, to: solid ? 1 : 0 });
  const rise = useRef(cats.map(() => ({ x: solid ? 1 : 0, v: 0, to: solid ? 1 : 0 })));
  const raf = useRef(0);
  const seen = useRef(false);

  /* React state snapshot mirrored from the rAF loop so render stays pure */
  const [snap, setSnap] = useState(() => ({
    lift: cats.map(() => 0),
    hov: cats.map(() => 0),
    drop: cats.map(() => 1),
    tip: defaultView === '3D' ? 1 : 0,
    rise: cats.map(() => (defaultView === '3D' ? 1 : 0)),
    top: null
  }));

  const kick = () => {
    if (raf.current) return;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(1 / 30, (now - last) / 1000);
      last = now;
      let moving = false;
      const run = (s, k, c) => {
        /* two half steps keep a stiff spring stable at 30fps */
        for (let n = 0; n < 2; n++) {
          const a = -k * (s.x - s.to) - c * s.v;
          s.v += a * (dt / 2);
          s.x += s.v * (dt / 2);
        }
        if (settle(s)) {
          s.x = s.to;
          s.v = 0;
        } else {
          moving = true;
        }
      };
      lift.current.forEach((s) => run(s, 320, 22)); /* zeta 0.61: up a touch past, settles */
      hov.current.forEach((s) => run(s, 500, 40));
      drop.current.forEach((s) => run(s, 260, 20));
      run(tip.current, 40, 12.6); /* critically damped: a ring tipping past flat would look broken */
      rise.current.forEach((s) => run(s, 190, 17));
      setSnap(makeSnapshot(lift.current, hov.current, drop.current, tip.current, rise.current, top.current));
      raf.current = moving ? requestAnimationFrame(step) : 0;
    };
    raf.current = requestAnimationFrame(step);
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /* first view: the slices fall into the ring one after another */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const timers = [];
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting) || seen.current) return;
      seen.current = true;
      cats.forEach((_, i) => {
        timers.push(window.setTimeout(() => {
          if (drop.current[i]) {
            drop.current[i].to = 0;
            kick();
          }
        }, 120 + i * 90));
      });
    });
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* a change of view: over it goes, and the slices rise once it is on
     its way down; standing up, they sink first */
  const was = useRef(solid);
  useEffect(() => {
    if (was.current === solid) return;
    was.current = solid;
    const to = solid ? 1 : 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      [tip.current, ...rise.current].forEach((s) => {
        s.x = to;
        s.to = to;
        s.v = 0;
      });
      kick();
      return;
    }
    const timers = cats.map((_, i) =>
      window.setTimeout(() => {
        if (rise.current[i]) {
          rise.current[i].to = to;
          kick();
        }
      }, solid ? 340 + i * 80 : i * 30)
    );
    timers.push(window.setTimeout(() => {
      tip.current.to = to;
      kick();
    }, solid ? 0 : 120));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solid]);

  const pick = (i) => {
    const next = i === sel ? null : i;
    lift.current.forEach((s, k) => { s.to = k === next ? 1 : 0; });
    if (next !== null) {
      top.current = next;
    }
    setPrevSel(sel);
    setSel(next);
    onSelect?.(next === null ? null : cats[next], next);
    kick();
  };

  const point = (i) => {
    if (i === hot) return;
    hov.current.forEach((s, k) => { s.to = k === i ? 1 : 0; });
    setHot(i);
    kick();
  };

  const t = snap.tip;
  const tilt = mix(TILT, t);
  const big = mix(BIG, t);
  const table = CY + (depth / 2) * t;

  /* one slice as it is this frame: its top, and the walls under it */
  const slice = (i) => {
    const [s0, s1] = spans[i];
    const turn = 360 * t;
    const m = rad((s0 + s1) / 2 + turn);
    const L = snap.lift[i] ?? 0;
    const up = (snap.hov[i] ?? 0) * (1 - Math.min(1, Math.max(0, L)));
    const d = snap.drop[i] ?? 0;
    const ro = big + (L * SWELL + up * 2 - d * 14) * (1 - t);
    const pts = outline(s0 + turn, s1 + turn, (big * hole) / 100 - d * 14 * (1 - t), ro, mix(ROUND, t));
    const tall = Math.max(0, depth * (snap.rise[i] ?? 0));
    const ox = CX + Math.cos(m) * L * LIFT_OUT * t;
    const oy = table + Math.sin(m) * L * LIFT_OUT * t * tilt - (L * LIFT_UP * (1 - Math.max(0, Math.sin(m))) + up * 3 + d * DROP) * t;
    const at = (z) => ([x, y]) => [ox + x, oy + y * tilt - z];
    return {
      top: `M ${line(pts.map(at(tall)))} Z`,
      walls: tall < 0.3
        ? []
        : facing(pts).map((run) => ({
            d: `M ${line(run.map(at(tall + 0.5)))} L ${line([...run].reverse().map(at(0)))} Z`,
            y: run.reduce((sum, p) => sum + p[1], 0) / run.length
          }))
    };
  };

  const colour = (i) =>
    tone === 'Mono' ? `color-mix(in srgb, var(--on) ${MONO[i % MONO.length]}%, var(--sl))` : cats[i].hue;

  const all = cats.map((_, i) => slice(i));
  /* nearly home, it goes back to its own place in the order */
  const last = snap.top !== null && (snap.lift[snap.top] ?? 0) > 0.08 ? snap.top : null;
  const rest = cats.map((_, i) => i).filter((i) => i !== last);
  const walls = rest.flatMap((i) => all[i].walls.map((w, k) => ({ ...w, i, k }))).sort((a, b) => a.y - b.y);
  const getSliceStyle = (i) => ({
    '--c': colour(i),
    opacity: Math.min(1, Math.max(0, 1 - (snap.drop[i] ?? 0)) ** 2)
  });

  const shown = sel === null ? (totalLabel !== null ? totalLabel : total) : cats[sel].amount;
  const shownText = typeof shown === 'string' ? shown : formatValue(shown);
  const up = sel === null ? prevSel !== null : true;

  return (
    <div
      className={`bdg ${fluid ? 'is-fluid' : ''}`}
      ref={root}
      style={fluid ? undefined : { width: W }}
      data-tone={tone === 'Mono' ? 'mono' : 'colour'}
    >
      <div className="bdg-head">
        <div className="bdg-title-group">
          {eyebrow && <span className="bdg-eyebrow">{eyebrow}</span>}
          <h2 className="bdg-title">{title}</h2>
        </div>
        <div className="bdg-seg" role="radiogroup" aria-label="View">
          {VIEWS.map((x) => (
            <button key={x} type="button" role="radio" aria-checked={view === x} className="bdg-seg-opt" onClick={() => setView(x)}>
              {view === x && <motion.span layoutId={`${uid}-thumb`} className="bdg-seg-thumb" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="bdg-seg-text">{x}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="bdg-plot" style={{ height: H }} onPointerLeave={() => point(null)} onClick={() => sel !== null && pick(null)}>
        <svg className="bdg-svg" width={PLOT} height={H} viewBox={`0 0 ${PLOT} ${H}`} aria-hidden="true">
          {walls.map(({ i, k, d }) => (
            <path
              key={`w${i}${k}`}
              className="bdg-wall"
              d={d}
              style={getSliceStyle(i)}
              data-dim={(sel !== null && sel !== i) || undefined}
              onPointerEnter={() => point(i)}
              onClick={(e) => { e.stopPropagation(); pick(i); }}
            />
          ))}
          {rest.map((i) => (
            <path
              key={`t${i}`}
              className="bdg-top"
              d={all[i].top}
              style={getSliceStyle(i)}
              data-dim={(sel !== null && sel !== i) || undefined}
              onPointerEnter={() => point(i)}
              onClick={(e) => { e.stopPropagation(); pick(i); }}
            />
          ))}
          {last !== null && (
            <g>
              {all[last].walls.map((w, k) => (
                <path
                  key={k}
                  className="bdg-wall"
                  d={w.d}
                  style={getSliceStyle(last)}
                  data-dim={(sel !== null && sel !== last) || undefined}
                  onPointerEnter={() => point(last)}
                  onClick={(e) => { e.stopPropagation(); pick(last); }}
                />
              ))}
              <path
                className="bdg-top"
                d={all[last].top}
                style={getSliceStyle(last)}
                data-dim={(sel !== null && sel !== last) || undefined}
                onPointerEnter={() => point(last)}
                onClick={(e) => { e.stopPropagation(); pick(last); }}
              />
            </g>
          )}
        </svg>

        <div className="bdg-mid" style={{ top: CY }}>
          <span
            className="bdg-fig"
            role="img"
            aria-label={sel === null ? `${title} ${shownText}` : `${cats[sel].name} ${shownText}`}
          >
            <Figure v={shownText} up={up} />
          </span>
          {(totalCaption || (sel !== null && (cats[sel].name || cats[sel].status))) && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={sel === null ? 'total' : `sel-${sel}`}
                className="bdg-caption"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              >
                {sel === null
                  ? totalCaption
                  : cats[sel].status
                    ? `${cats[sel].name} · ${cats[sel].status}`
                    : cats[sel].name}
              </motion.span>
            </AnimatePresence>
          )}
        </div>
      </div>

      <div className="bdg-keys" role="radiogroup" aria-label="Category">
        {cats.map((c, i) => (
          <button
            key={c.name}
            type="button"
            role="radio"
            aria-checked={sel === i}
            className="bdg-key"
            data-dim={(sel !== null && sel !== i) || undefined}
            style={{ '--c': colour(i) }}
            onClick={() => pick(i)}
            onPointerEnter={() => point(i)}
            onPointerLeave={() => point(null)}
            title={c.fullName ? `${c.fullName}${c.status ? ` (${c.status})` : ''}` : c.name}
          >
            <span className="bdg-key-left">
              <span className="bdg-dot" />
              <span className="bdg-key-name">{c.name}</span>
              {c.status && <span className="bdg-key-status">{c.status}</span>}
            </span>
            <span className="bdg-key-pct">
              {formatLegend ? formatLegend(c) : `${Math.round((c.amount / total) * 100)}%`}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default BudgetDonut;
