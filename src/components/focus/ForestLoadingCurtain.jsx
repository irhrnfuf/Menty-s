import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import './forest-loading-curtain.css';

gsap.registerPlugin(DrawSVGPlugin);

const LOADING_STAGES = [
  { threshold: 0, label: 'Preparing soil…' },
  { threshold: 34, label: 'Growing canopy…' },
  { threshold: 70, label: 'Tuning soundscape…' },
  { threshold: 96, label: 'Sanctuary ready' }
];

const FIREFLY_MOTES = [
  { left: '14%', top: '68%', dx: 18, dy: -36, dur: 2.9, delay: 0.0 },
  { left: '26%', top: '34%', dx: -14, dy: -28, dur: 3.3, delay: 0.3 },
  { left: '72%', top: '28%', dx: 22, dy: -34, dur: 3.1, delay: 0.15 },
  { left: '84%', top: '62%', dx: -18, dy: -42, dur: 2.8, delay: 0.45 },
  { left: '42%', top: '76%', dx: 12, dy: -26, dur: 3.4, delay: 0.2 },
  { left: '62%', top: '74%', dx: -16, dy: -32, dur: 3.0, delay: 0.5 }
];

function getStageLabel(pct) {
  let label = LOADING_STAGES[0].label;
  for (const s of LOADING_STAGES) {
    if (pct >= s.threshold) label = s.label;
  }
  return label;
}

export default function ForestLoadingCurtain({
  gameReady = false,
  speciesName = 'Oak Sanctuary',
  landscapeName = 'Campus Twilight',
  planterLevel = 1,
  gameLayerRef,
  onPushComplete
}) {
  const curtainRef = useRef(null);
  const innerRef = useRef(null);
  const veilRef = useRef(null);
  const treeSvgRef = useRef(null);
  const ringRef = useRef(null);
  const progressObjRef = useRef({ value: 0 });
  const minDoneRef = useRef(false);
  const gameReadyRef = useRef(gameReady);
  const pushStartedRef = useRef(false);
  const onPushCompleteRef = useRef(onPushComplete);
  onPushCompleteRef.current = onPushComplete;

  const [displayPct, setDisplayPct] = useState(0);

  // Trigger the automatic landing-page PUSH transition once both min choreography & assets are ready
  const triggerAutomaticPush = () => {
    if (pushStartedRef.current) return;
    if (!minDoneRef.current || !gameReadyRef.current) return;
    pushStartedRef.current = true;

    const curtain = curtainRef.current;
    const inner = innerRef.current;
    const veil = veilRef.current;
    const gameLayer = gameLayerRef?.current;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !curtain) {
      if (gameLayer) gsap.set(gameLayer, { yPercent: 0, scale: 1, borderRadius: 0 });
      onPushCompleteRef.current?.();
      return;
    }

    // Finish progress bar smoothly to 100% then execute automatic PUSH upward
    const finishTl = gsap.timeline({
      onComplete: () => {
        if (gameLayer) {
          gsap.set(gameLayer, { clearProps: 'transform,borderRadius' });
        }
        onPushCompleteRef.current?.();
      }
    });

    finishTl.to(progressObjRef.current, {
      value: 100,
      duration: 0.28,
      ease: 'power2.out',
      onUpdate: () => {
        const v = Math.round(progressObjRef.current.value);
        setDisplayPct(v);
        if (ringRef.current) {
          const circumference = 2 * Math.PI * 108;
          ringRef.current.style.strokeDashoffset = String(circumference * (1 - v / 100));
        }
      }
    });

    // Brief tactile beat at 100% before the PUSH curtain lifts
    finishTl.to({}, { duration: 0.16 });

    // Signature Landing-Page PUSH Motion (automatic, zero scrolling needed):
    // Curtain pushes upward (-100%) with depth scale-back while Forest Sanctuary pushes up from +100% -> 0%
    if (gameLayer) {
      gsap.set(gameLayer, {
        yPercent: 100,
        scale: 0.985,
        borderRadius: '26px',
        transformOrigin: '50% 0%'
      });
    }

    finishTl.to(
      curtain,
      {
        yPercent: -100,
        duration: 0.96,
        ease: 'expo.inOut'
      },
      'push'
    );

    if (inner) {
      finishTl.to(
        inner,
        {
          scale: 0.93,
          y: -26,
          opacity: 0.45,
          duration: 0.96,
          ease: 'expo.inOut'
        },
        'push'
      );
    }

    if (veil) {
      finishTl.to(
        veil,
        {
          opacity: 0.52,
          duration: 0.96,
          ease: 'expo.inOut'
        },
        'push'
      );
    }

    if (gameLayer) {
      finishTl.to(
        gameLayer,
        {
          yPercent: 0,
          scale: 1,
          borderRadius: '0px',
          duration: 0.96,
          ease: 'expo.inOut'
        },
        'push'
      );
    }
  };

  useEffect(() => {
    gameReadyRef.current = gameReady;
    if (gameReady && minDoneRef.current) {
      triggerAutomaticPush();
    }
  }, [gameReady]);

  // Main GSAP Botanical Skeleton Loading Choreography
  useEffect(() => {
    const curtain = curtainRef.current;
    const svg = treeSvgRef.current;
    const gameLayer = gameLayerRef?.current;
    if (!curtain || !svg) return undefined;

    const circumference = 2 * Math.PI * 108;
    if (ringRef.current) {
      ringRef.current.style.strokeDasharray = String(circumference);
      ringRef.current.style.strokeDashoffset = String(circumference);
    }

    // Park the real game cleanly below the viewport until PUSH fires
    if (gameLayer) {
      gsap.set(gameLayer, { yPercent: 100 });
    }

    const ctx = gsap.context(() => {
      const soilPaths = svg.querySelectorAll('.f-draw-soil');
      const trunkPaths = svg.querySelectorAll('.f-draw-trunk');
      const branchPaths = svg.querySelectorAll('.f-draw-branch');
      const canopyPaths = svg.querySelectorAll('.f-draw-canopy');
      const hudItems = curtain.querySelectorAll('.f-hud-reveal');
      const motes = curtain.querySelectorAll('.forest-mote');

      gsap.set([soilPaths, trunkPaths, branchPaths, canopyPaths], { drawSVG: '0%' });
      gsap.set(hudItems, { y: 14, opacity: 0 });

      // Organic floating firefly motes
      motes.forEach((mote, i) => {
        const cfg = FIREFLY_MOTES[i] || FIREFLY_MOTES[0];
        gsap.to(mote, {
          x: cfg.dx,
          y: cfg.dy,
          opacity: 0.85,
          scale: 1.35,
          duration: cfg.dur,
          delay: cfg.delay,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut'
        });
      });

      const introTl = gsap.timeline({
        onComplete: () => {
          minDoneRef.current = true;
          if (gameReadyRef.current) {
            triggerAutomaticPush();
          }
        }
      });

      // 1. Staggered game HUD skeleton materialization
      introTl.to(
        hudItems,
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power3.out'
        },
        0
      );

      // 2. Botanical growth sequence via GSAP DrawSVG
      introTl.to(soilPaths, { drawSVG: '100%', duration: 0.34, stagger: 0.05, ease: 'power2.out' }, 0.08);
      introTl.to(trunkPaths, { drawSVG: '100%', duration: 0.44, ease: 'power2.inOut' }, 0.24);
      introTl.to(branchPaths, { drawSVG: '100%', duration: 0.38, stagger: 0.06, ease: 'power2.out' }, 0.54);
      introTl.to(canopyPaths, { drawSVG: '100%', duration: 0.52, stagger: 0.07, ease: 'sine.inOut' }, 0.72);

      // 3. Synchronized progress sweep 0% -> 86% during choreography
      introTl.to(
        progressObjRef.current,
        {
          value: 86,
          duration: 1.38,
          ease: 'power2.inOut',
          onUpdate: () => {
            const v = Math.round(progressObjRef.current.value);
            setDisplayPct(v);
            if (ringRef.current) {
              ringRef.current.style.strokeDashoffset = String(circumference * (1 - v / 100));
            }
          }
        },
        0.05
      );
    }, curtainRef);

    // Safety fallback: never stall longer than 3.5s even if an image asset is slow
    const safetyTimer = window.setTimeout(() => {
      minDoneRef.current = true;
      gameReadyRef.current = true;
      triggerAutomaticPush();
    }, 3500);

    return () => {
      window.clearTimeout(safetyTimer);
      ctx.revert();
    };
  }, []);

  return (
    <div ref={curtainRef} className="forest-loader-curtain" role="status" aria-live="polite" aria-label="Loading Forest Sanctuary">
      {/* Ambient floating firefly motes */}
      <div className="forest-loader-motes" aria-hidden="true">
        {FIREFLY_MOTES.map((m, idx) => (
          <span
            key={idx}
            className="forest-mote"
            style={{ left: m.left, top: m.top }}
          />
        ))}
      </div>

      {/* Depth veil darkened during PUSH exit */}
      <div ref={veilRef} className="forest-loader-veil" aria-hidden="true" />

      <div ref={innerRef} className="forest-loader-inner">
        {/* Top Game HUD Skeleton */}
        <div className="forest-loader-hud-top">
          <div className="forest-loader-hud-left f-hud-reveal">
            <span className="forest-skel-pill-brand">Forest Sanctuary</span>
            <span className="forest-skel-block forest-skel-pill-md" aria-hidden="true" />
          </div>
          <div className="forest-loader-hud-right f-hud-reveal">
            <span className="forest-skel-block forest-skel-pill-sm" aria-hidden="true" />
            <span className="forest-skel-block forest-skel-pill-sm" aria-hidden="true" />
            <span className="forest-skel-block forest-skel-circle" aria-hidden="true" />
          </div>
        </div>

        {/* Center Botanical DrawSVG Growth & Progress Ring */}
        <div className="forest-loader-center">
          <div className="forest-botanical-stage">
            <svg className="forest-ring-svg" viewBox="0 0 240 240" aria-hidden="true">
              <circle className="forest-ring-track" cx="120" cy="120" r="108" />
              <circle ref={ringRef} className="forest-ring-progress" cx="120" cy="120" r="108" />
            </svg>

            <svg
              ref={treeSvgRef}
              className="forest-tree-svg"
              viewBox="0 0 180 180"
              fill="none"
              aria-hidden="true"
            >
              {/* Soil horizon & root anchor */}
              <path
                className="f-draw-soil"
                d="M 32 146 Q 90 138 148 146"
                stroke="#6b7365"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                className="f-draw-soil"
                d="M 56 155 Q 90 150 124 155"
                stroke="rgba(216, 173, 96, 0.4)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />

              {/* Trunk rising */}
              <path
                className="f-draw-trunk"
                d="M 90 144 C 90 124 89 102 90 74"
                stroke="#d8ad60"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Branches unfurling */}
              <path
                className="f-draw-branch"
                d="M 90 112 C 78 104 68 95 62 84"
                stroke="#d8ad60"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                className="f-draw-branch"
                d="M 90 100 C 104 92 114 84 120 72"
                stroke="#d8ad60"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                className="f-draw-branch"
                d="M 90 86 C 83 78 78 70 76 60"
                stroke="#c8b078"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Layered Sanctuary Canopy */}
              <path
                className="f-draw-canopy"
                d="M 46 92 C 36 74 52 52 72 54 C 76 34 106 32 112 52 C 132 50 144 72 134 90 C 128 102 112 106 100 102"
                stroke="#8ea885"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                className="f-draw-canopy"
                d="M 58 84 C 56 68 72 58 86 62 C 94 48 114 52 118 68 C 128 72 126 88 114 92"
                stroke="#d8ad60"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                className="f-draw-canopy"
                d="M 78 46 Q 90 36 102 46"
                stroke="#f1f0ed"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div className="forest-loader-copy f-hud-reveal">
            <h2 className="forest-loader-title">{speciesName}</h2>
            <div className="forest-loader-meta">
              <span className="forest-loader-pct">{displayPct}%</span>
              <span className="forest-loader-sep" aria-hidden="true">·</span>
              <span className="forest-loader-stage-label">{getStageLabel(displayPct)}</span>
            </div>
            <div className="forest-loader-meta" style={{ fontSize: '11px', opacity: 0.72 }}>
              <span>{landscapeName}</span>
              <span className="forest-loader-sep" aria-hidden="true">·</span>
              <span>Planter Lv.{planterLevel}</span>
            </div>
          </div>
        </div>

        {/* Bottom Sanctuary Controls Skeleton */}
        <div className="forest-loader-hud-bottom f-hud-reveal">
          <div className="forest-skel-meadow-dots" aria-hidden="true">
            <span className="forest-skel-block forest-skel-dot" />
            <span className="forest-skel-block forest-skel-dot" />
            <span className="forest-skel-block forest-skel-dot" />
            <span className="forest-skel-block forest-skel-dot" />
          </div>
          <div className="forest-skel-dock" aria-hidden="true">
            <span className="forest-skel-block forest-skel-dock-timer" />
            <span className="forest-skel-block forest-skel-dock-cta" />
            <div className="forest-skel-dock-icons">
              <span className="forest-skel-block forest-skel-dock-icon" />
              <span className="forest-skel-block forest-skel-dock-icon" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
