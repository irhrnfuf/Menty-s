import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(DrawSVGPlugin);

/* Refined calligraphic single-stroke SVG faithfully preserving the user's
 * handwritten "menty" — slender rounded m, tilted e, arching n, looped t-bar,
 * and the signature horizontal tail plunging into the lower-left ribbon loop.
 */
const MENTY_SIGNATURE_STROKES = [
  {
    id: 'm',
    dur: 0.42,
    d: 'M 98 186 C 99 156 101 132 104 118 C 110 107 138 106 149 124 C 154 132 155 144 156 154 C 160 129 175 106 196 107 C 213 108 219 128 218 156 C 217 173 221 186 234 185'
  },
  {
    id: 'e',
    dur: 0.24,
    d: 'M 244 132 C 254 138 269 135 270 123 C 271 112 256 108 244 117 C 231 128 228 157 238 174 C 248 189 276 188 294 172'
  },
  {
    id: 'n',
    dur: 0.30,
    d: 'M 294 172 C 296 149 298 130 301 116 C 308 105 339 102 355 119 C 367 132 365 159 370 176 C 373 185 381 189 390 186'
  },
  {
    id: 't-stem',
    dur: 0.22,
    d: 'M 408 104 C 405 129 404 154 410 174 C 414 186 432 190 451 177'
  },
  {
    id: 't-bar',
    dur: 0.16,
    d: 'M 380 144 C 383 130 400 126 422 126 C 438 126 452 125 462 122'
  },
  {
    id: 'y-cup',
    dur: 0.20,
    d: 'M 476 113 C 474 134 479 156 493 166 C 507 176 525 168 534 148'
  },
  {
    id: 'y-tail-loop',
    dur: 0.68,
    d: 'M 535 110 C 538 144 541 182 542 208 C 542 215 536 219 526 219 C 446 219 322 218 258 228 C 204 237 169 258 172 283 C 175 304 205 314 231 304 C 254 295 256 266 236 252 C 213 237 156 238 118 257 C 95 268 80 282 68 296'
  }
];

function SignaturePaths({ className, stroke, strokeWidth, filter }) {
  return (
    <g
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      filter={filter}
    >
      {MENTY_SIGNATURE_STROKES.map((s) => (
        <path key={s.id} d={s.d} className={className} data-dur={s.dur} />
      ))}
    </g>
  );
}

const MentyEngravedIntro = forwardRef(function MentyEngravedIntro(
  { onComplete, onSkip, hidden = false },
  ref
) {
  const rootRef = useRef(null);
  const svgRef = useRef(null);
  const tlRef = useRef(null);

  useImperativeHandle(ref, () => rootRef.current, []);

  useEffect(() => {
    if (hidden || !svgRef.current) return undefined;

    const ctx = gsap.context(() => {
      const shadowPaths = svgRef.current.querySelectorAll('.engr-shadow');
      const bevelPaths = svgRef.current.querySelectorAll('.engr-bevel');
      const inkPaths = svgRef.current.querySelectorAll('.engr-ink');

      // Ensure all animated layers start un-drawn at 0%
      gsap.set([shadowPaths, bevelPaths, inkPaths], { drawSVG: '0%' });

      const tl = gsap.timeline({
        delay: 0.25,
        onComplete: () => {
          // Break out of MentyEngravedIntro's gsap.context() so unmounting the intro
          // never reverts the parent's PUSH timeline!
          window.setTimeout(() => onComplete?.(), 0);
        }
      });

      // Sequentially engrave each letter stroke in exact writing order
      MENTY_SIGNATURE_STROKES.forEach((stroke, idx) => {
        const label = `s${idx}`;
        const ease = stroke.id === 'y-tail-loop' ? 'power2.inOut' : 'sine.inOut';
        const offset = idx === 0 ? 0 : idx === 6 ? '-=0.05' : '-=0.04';

        tl.to(
          [shadowPaths[idx], bevelPaths[idx], inkPaths[idx]],
          {
            drawSVG: '100%',
            duration: stroke.dur,
            ease
          },
          offset === 0 ? label : offset
        );
      });

      // Brief tactile settle before the PUSH curtain rises
      tl.to({}, { duration: 0.36 });

      tlRef.current = tl;
    }, rootRef);

    return () => {
      tlRef.current?.kill();
      ctx.revert();
    };
  }, [hidden, onComplete]);

  if (hidden) return null;

  return (
    <div
      ref={rootRef}
      className="ml-intro"
      role="presentation"
      onClick={() => {
        tlRef.current?.kill();
        onSkip?.();
      }}
    >
      <img
        src="/landing/leather-intro.webp"
        alt=""
        aria-hidden="true"
        className="ml-intro-leather"
        width="1024"
        height="1024"
      />
      <div className="ml-intro-vignette" aria-hidden="true" />
      <div className="ml-intro-dim" aria-hidden="true" />

      <div className="ml-intro-center">
        <svg
          ref={svgRef}
          className="ml-intro-svg"
          viewBox="0 0 610 340"
          role="img"
          aria-label="Menty handwritten signature"
        >
          <defs>
            <filter id="mentyEngraveBlur" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="0.9" />
            </filter>
          </defs>

          {/* 1. Faint pre-scored debossed groove guide (like SAFDS stacked SVG) */}
          <SignaturePaths
            className="engr-guide"
            stroke="rgba(14, 8, 4, 0.38)"
            strokeWidth={6.5}
          />

          {/* 2. Deep sunken groove shadow shifted up-left */}
          <g transform="translate(-1.3, -1.3)">
            <SignaturePaths
              className="engr-shadow"
              stroke="rgba(12, 7, 3, 0.85)"
              strokeWidth={6.2}
              filter="url(#mentyEngraveBlur)"
            />
          </g>

          {/* 3. Subtle lower rim catch-light bevel */}
          <g transform="translate(1.1, 1.3)">
            <SignaturePaths
              className="engr-bevel"
              stroke="rgba(244, 224, 176, 0.28)"
              strokeWidth={4.2}
            />
          </g>

          {/* 4. Primary Burnished Ochre (#D8AD60) foil engraving */}
          <SignaturePaths
            className="engr-ink"
            stroke="#D8AD60"
            strokeWidth={4.8}
          />
        </svg>
      </div>

      <button
        type="button"
        className="ml-intro-skip"
        onClick={(e) => {
          e.stopPropagation();
          tlRef.current?.kill();
          onSkip?.();
        }}
      >
        Skip intro · Esc
      </button>
    </div>
  );
});

export default MentyEngravedIntro;
