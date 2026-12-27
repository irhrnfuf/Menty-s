import { useEffect, useRef, useState } from "react";
import { Copy, GitCommitHorizontal, Link2, Plus, Settings2 } from "lucide-react";
import "./action-node.css";

/* ══ Action node ══════════════════════════════════════════
   MIT licensed — bencho.dev/licence
   A card for one step of an automation, with its controls
   folded into the corner until you want them.

   ── THEY COME OUT OF THE CORNER, THEY DO NOT ARRIVE AT IT ─
   Controls are drawn on an arc struck from the card's own
   top-right corner, start AT that corner with no size, and
   travel out along it — so the card is visibly where they
   came from.

   ── ONE SPRING EACH, AND THE STAGGER IS A DELAY ON THE
      TARGET, NOT AN EASE ─────────────────────────────────
   Closing runs the other way, last out first back, so the
   fan folds into the corner rather than collapsing from the
   inside. */

/* Soft radial orbs (matching Menty's zero-purple charcoal/cream/mint palette) */
const RADIAL = [
  "radial-gradient(circle closest-side, #12b5a0 0%, #2fc39a 34%, #7bd88a 68%, #c8ec7a 100%)",
  "radial-gradient(circle closest-side, #d97962 0%, #e08d72 34%, #e9b194 68%, #f4d8c4 100%)",
  "radial-gradient(circle closest-side, #2f9bf0 0%, #4cb0ee 34%, #7fd0d8 68%, #b4f0c8 100%)",
];

/* ── one spring, for everything that settles ───────────────
   Frames, not milliseconds. `dt` is expressed in sixtieths of
   a second and the damping is RAISED to it rather than
   multiplied by it, so a dropped frame decays the same amount
   of energy as the two frames it replaced.

   zeta = -ln(d) / (2 * sqrt(k))
     0   → zeta ~0.85, heavy, arrives without a ring
     50  → zeta ~0.41
     100 → zeta ~0.20, lively, two visible rebounds */
export const springOf = (tune) => ({
  /* stiffness: how hard it is pulled toward the target */
  k: 0.08 + (tune / 100) * 0.16,
  /* decay, per frame: how much of the velocity survives */
  d: 0.62 + (tune / 100) * 0.2,
});

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const stillness = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function useSpring(target, tune = 50, instant = false) {
  const [at, setAt] = useState(target);
  const cur = useRef(target);
  const vel = useRef(0);
  const raf = useRef(0);

  useEffect(() => {
    if (instant) {
      cur.current = target;
      vel.current = 0;
      setAt(target);
      return;
    }
    const { k, d } = springOf(tune);
    let prev = 0;
    const tick = (t) => {
      const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1;
      prev = t;
      vel.current += (target - cur.current) * k * dt;
      vel.current *= Math.pow(d, dt);
      cur.current += vel.current * dt;
      if (Math.abs(target - cur.current) < 0.02 && Math.abs(vel.current) < 0.02) {
        cur.current = target;
        vel.current = 0;
        setAt(target);
        raf.current = 0;
        return;
      }
      setAt(cur.current);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [target, tune, instant]);

  return at;
}

const DOT = 36;
const R = DOT / 2;
const SPACING = DOT + 12;

function ride(s, corner, off) {
  const arc = Math.max(0.001, corner + off);
  const len = (arc * Math.PI) / 2;
  if (s <= 0) {
    return { x: -corner + s, y: -off, nx: 0, ny: -1 };
  }
  if (s >= len) {
    return { x: off, y: corner + (s - len), nx: 1, ny: 0 };
  }
  const th = Math.PI / 2 - s / arc;
  return {
    x: -corner + arc * Math.cos(th),
    y: corner - arc * Math.sin(th),
    nx: Math.cos(th),
    ny: -Math.sin(th),
  };
}

const hideAt = (corner) =>
  corner >= R + 2
    ? corner * Math.SQRT2
    : Math.max(R * Math.SQRT2 + 2, corner * Math.SQRT2 + corner + 2);

const gapPx = (reach) => 6 + (clamp(reach, 20, 40) / 100) * 24;
const AIR = Math.ceil(gapPx(100) + DOT);
const BEAT = 90;

const ACTS = [
  { id: "link", label: "Connect", Icon: Link2 },
  { id: "add", label: "Add a step", Icon: Plus },
  { id: "copy", label: "Duplicate", Icon: Copy },
  { id: "settings", label: "Settings", Icon: Settings2 },
];

const CREW = [
  { id: "mara", orb: RADIAL[0] },
  { id: "ines", orb: RADIAL[1] },
  { id: "kai", orb: RADIAL[2] },
];

const ON_STEP = 6;
const NODE = "Node 07";

export function ActionNode({
  reach = 25,
  bounce = 20,
  stagger = 55,
  count = 4,
  corner = 20,
} = {}) {
  const n = clamp(Math.round(count), 2, 4);
  const still = stillness();

  const [on, setOn] = useState(false);
  const [lit, setLit] = useState([false, false, false, false]);
  const timers = useRef([]);

  useEffect(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const gap = still ? 0 : (clamp(stagger, 0, 100) / 100) * BEAT;
    for (let i = 0; i < 4; i += 1) {
      const place = on ? i : n - 1 - i;
      const at = gap * place;
      const set = () =>
        setLit((prev) => {
          if (prev[i] === on) return prev;
          const next = [...prev];
          next[i] = on;
          return next;
        });
      if (at <= 0) set();
      else timers.current.push(window.setTimeout(set, at));
    }
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [on, n, stagger, still]);

  const p0 = useSpring(lit[0] ? 100 : 0, bounce, still);
  const p1 = useSpring(lit[1] ? 100 : 0, bounce, still);
  const p2 = useSpring(lit[2] ? 100 : 0, bounce, still);
  const p3 = useSpring(lit[3] ? 100 : 0, bounce, still);
  const at = [p0, p1, p2, p3];

  const c = clamp(corner, 0, 32);
  const off = gapPx(reach) + R;
  const mid = ((c + off) * Math.PI) / 4;
  const spots = Array.from({ length: n }, (_, i) =>
    ride(mid + (i - (n - 1) / 2) * SPACING, c, off),
  );

  const deep = hideAt(c) / Math.SQRT2;
  const hid = { x: -deep, y: deep };

  const BLEED = 6;
  const box = spots.reduce(
    (b, s) => ({
      l: Math.min(b.l, s.x - R - BLEED),
      r: Math.max(b.r, s.x + R + BLEED),
      t: Math.min(b.t, s.y - R - BLEED),
      d: Math.max(b.d, s.y + R + BLEED),
    }),
    { l: 0, r: 0, t: 0, d: 0 },
  );
  const pw = box.r - box.l;
  const ph = box.d - box.t;
  const px = -box.l;
  const py = -box.t;
  const bx = Math.max(0, px - c);
  const by = Math.min(ph, py + c);

  return (
    <div
      className="nod"
      style={{
        "--nod-r": `${c}px`,
        "--nod-mark-r": `${Math.min(15, c * 0.47).toFixed(2)}px`,
        paddingBlock: AIR,
      }}
      onPointerEnter={() => setOn(true)}
      onPointerOut={(e) => {
        const to = e.relatedTarget;
        if (!to || !e.currentTarget.contains(to)) setOn(false);
      }}
      onPointerCancel={() => setOn(false)}
    >
      <div className="nod-card" data-on={on || undefined}>
        <div className="nod-top">
          <span className="nod-mark" aria-hidden="true">
            <GitCommitHorizontal size={18} strokeWidth={2} />
          </span>
          <span className="nod-name">{NODE}</span>
        </div>

        <p className="nod-say">
          Reads the thread, writes a summary, and posts it back to the channel it came from.
        </p>

        <div className="nod-chain" aria-hidden="true">
          {CREW.map((p) => (
            <span key={p.id} className="nod-link" style={{ background: p.orb }} />
          ))}
          <span className="nod-more">+{ON_STEP - CREW.length}</span>
        </div>
      </div>

      <div className="nod-fan" style={{ top: AIR, right: 0 }}>
        <i
          className="nod-reach"
          aria-hidden="true"
          data-on={on || undefined}
          style={{
            left: box.l,
            top: box.t,
            width: pw,
            height: ph,
            clipPath: `polygon(0 0, ${pw}px 0, ${pw}px ${ph}px, ${bx}px ${ph}px, ${bx}px ${by}px, 0 ${by}px)`,
          }}
        />
        {ACTS.slice(0, n).map((a, i) => {
          const u = clamp(at[i] / 100, 0, 1.4);
          const spot = spots[i];
          const put = (a0, b0) => a0 + (b0 - a0) * u;
          return (
            <button
              key={a.id}
              className="nod-act"
              type="button"
              aria-label={a.label}
              title={a.label}
              tabIndex={on ? 0 : -1}
              style={{
                width: DOT,
                height: DOT,
                marginTop: -R,
                marginLeft: -R,
                translate: `${put(hid.x, spot.x)}px ${put(hid.y, spot.y)}px`,
                "--pop": 0.82 + 0.18 * Math.min(u, 1),
              }}
            >
              <a.Icon size={16} strokeWidth={2} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ActionNode;
