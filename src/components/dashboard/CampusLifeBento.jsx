'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import './campus-sphere.css';

const SCULPTURE_SRC = '/images/campus-fold-sculpture.jpg';
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

// Balanced editorial tile dimensions (equal visual footprint, no overly long or broad tiles)
const TILE_TARGET_AREA = 88 * 88;
const SHAPE_SIZES = [
  { w: 82, h: 95 },
  { w: 88, h: 88 },
  { w: 95, h: 82 },
  { w: 84, h: 93 },
  { w: 93, h: 84 }
];

function computeBalancedTileSize(naturalWidth, naturalHeight) {
  if (!naturalWidth || !naturalHeight) return null;
  const rawRatio = naturalWidth / naturalHeight;
  // Clamp aspect ratio so no tile is overly tall/skinny or overly wide/broad
  const clamped = Math.max(0.78, Math.min(1.22, rawRatio));
  const w = Math.round(Math.sqrt(TILE_TARGET_AREA * clamped));
  const h = Math.round(Math.sqrt(TILE_TARGET_AREA / clamped));
  return { w, h };
}

const SPHERE_ITEMS = [
  {
    id: 'ev-hackathon',
    kind: 'event',
    tone: 'is-coral',
    chapter: '01 / Hackathon',
    title: 'Apex AI Hackathon 2026',
    shortTitle: 'Apex AI 26',
    date: 'OCT 12',
    venue: 'Innovation Lab · Main Block',
    desc: '48-hour student build marathon for intelligent campus agents, telemetry dashboards, and rapid prototypes.',
    baseGoing: 141
  },
  {
    id: 'cosmos-01',
    kind: 'poster',
    title: 'Thrasher Comic Strip',
    src: 'https://cdn.cosmos.so/0b79a1f6-0264-4e89-a338-fa47019bdcf8?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1569256725'
  },
  {
    id: 'cosmos-02',
    kind: 'poster',
    title: 'Pixelated Lilies Zine Letter',
    src: 'https://cdn.cosmos.so/90ff3aa6-1fcb-419a-a262-dc4639ff81f5?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1506714000'
  },
  {
    id: 'cosmos-03',
    kind: 'poster',
    title: 'Nightwolf Skate Concept',
    src: 'https://cdn.cosmos.so/a7bafb65-42e4-4019-ae26-ad1ca077188e?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1639638261'
  },
  {
    id: 'cosmos-04',
    kind: 'poster',
    title: 'Blue Cyanotype Floral Poster',
    src: 'https://cdn.cosmos.so/8ed11157-1154-47bb-ba52-2ef92a06a2d4?format=webp&w=2048',
    sourceUrl: 'https://www.cosmos.so/e/680407397'
  },
  {
    id: 'cosmos-05',
    kind: 'poster',
    title: 'Tresor Berlin — Wax Grid',
    src: 'https://cdn.cosmos.so/b3fa0894-985b-41fa-b8ba-810883e71f5e?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/995779758'
  },
  {
    id: 'cosmos-06',
    kind: 'poster',
    title: 'Interconnected Risograph Print',
    src: 'https://cdn.cosmos.so/d7e5030d-e9fb-432b-883e-85ddbf3a6f24?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/2071794621'
  },
  {
    id: 'cosmos-07',
    kind: 'poster',
    title: 'Florae Typography Poster',
    src: 'https://cdn.cosmos.so/ab9c4f3b-1091-4cce-a1d9-b8c53c344857?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/401970647'
  },
  {
    id: 'cosmos-08',
    kind: 'poster',
    title: 'XTC Record Back Cover',
    src: 'https://cdn.cosmos.so/22e93f6e-0062-4ac9-9360-75b3ffd8d6a9?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/433559233'
  },
  {
    id: 'ev-seminar',
    kind: 'event',
    tone: 'is-mint',
    chapter: '02 / Keynote',
    title: 'Cloud Native Microservices Seminar',
    shortTitle: 'Cloud Native',
    date: 'OCT 18',
    venue: 'Auditorium B · Tech Wing',
    desc: 'Live architecture keynote by RedHat engineers on distributed containers, Kubernetes, and resilient systems.',
    baseGoing: 64
  },
  {
    id: 'cosmos-09',
    kind: 'poster',
    title: 'Riot Grrrl — Hoxton Flyer',
    src: 'https://cdn.cosmos.so/85b30473-f33e-4d05-a4ce-89294345823a?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1906017206'
  },
  {
    id: 'cosmos-10',
    kind: 'poster',
    title: 'Indigo Cherry Blossom Cyanotype',
    src: 'https://cdn.cosmos.so/4edeea66-508c-4fd6-8d15-df57d02354a8?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/375427123'
  },
  {
    id: 'cosmos-11',
    kind: 'poster',
    title: 'Art Inside Zine Collage',
    src: 'https://cdn.cosmos.so/67f5a7b4-b356-4b83-a714-bc09fe9fb146?format=webp&w=2048',
    sourceUrl: 'https://www.cosmos.so/e/1181922159'
  },
  {
    id: 'cosmos-12',
    kind: 'poster',
    title: 'Fabrique Solifest Flyer',
    src: 'https://cdn.cosmos.so/d2ac2967-d6c8-4c39-b5b2-bad0ee7ff12a?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/901257483'
  },
  {
    id: 'cosmos-13',
    kind: 'poster',
    title: 'Japan Travel Diary Collage',
    src: 'https://cdn.cosmos.so/9dece5ba-31cb-4c3d-b976-07eb938d4e71?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1227374160'
  },
  {
    id: 'cosmos-14',
    kind: 'poster',
    title: 'Monochrome Helvetica Spec',
    src: 'https://cdn.cosmos.so/64eecf86-3bc4-4b50-aa60-403c56a5ece1?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1687290958'
  },
  {
    id: 'cosmos-15',
    kind: 'poster',
    title: 'Poetic Record Reviews Zine',
    src: 'https://cdn.cosmos.so/56bfc004-2c41-448c-96f8-918c76f8ea06?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1845340339'
  },
  {
    id: 'cosmos-16',
    kind: 'poster',
    title: 'DIY Chapter Zine Page',
    src: 'https://cdn.cosmos.so/cda61d06-28d5-4de6-a748-208db6cc8156?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/237483581'
  },
  {
    id: 'ev-openhouse',
    kind: 'event',
    tone: 'is-amber',
    chapter: '03 / Open House',
    title: 'ACM Student Chapter Open House',
    shortTitle: 'ACM Open House',
    date: 'OCT 24',
    venue: 'Student Union · Atrium',
    desc: 'Networking, open-source project matching, portfolio swaps, and peer mentoring.',
    baseGoing: 48
  },
  {
    id: 'cosmos-17',
    kind: 'poster',
    title: 'Internal Riot Graphic Poster',
    src: 'https://cdn.cosmos.so/9ef74542-5a16-4346-a5f1-2925a6eafed4?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1296403017'
  },
  {
    id: 'cosmos-18',
    kind: 'poster',
    title: 'Spacemen 3 Zine Page',
    src: 'https://cdn.cosmos.so/0a72aeb2-39d3-4619-9e52-ec7ef958129a?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/830245426'
  },
  {
    id: 'cosmos-19',
    kind: 'poster',
    title: 'Overfeel Cyanotype Poster',
    src: 'https://cdn.cosmos.so/be4e1bb9-011d-49fa-a64a-dc72fcb6aafd?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1966067787'
  },
  {
    id: 'cosmos-20',
    kind: 'poster',
    title: 'BADSON O2 Campaign Look',
    src: 'https://cdn.cosmos.so/1a1e7b36-f4e1-43ba-8691-3485a2b71e48?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/154553076'
  },
  {
    id: 'cosmos-21',
    kind: 'poster',
    title: 'Troye Sivan Lyric Poster',
    src: 'https://cdn.cosmos.so/3f02906e-9c77-4deb-80ab-4af0ae40af6d?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1033925458'
  },
  {
    id: 'cosmos-22',
    kind: 'poster',
    title: 'Sideburns — 3 Chords (1977)',
    src: 'https://cdn.cosmos.so/3ac806ff-c366-4a24-a676-a863b3d33c26?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1904863506'
  },
  {
    id: 'cosmos-23',
    kind: 'poster',
    title: 'Geometric Red Face Cover',
    src: 'https://cdn.cosmos.so/e7c0cc59-75bf-479f-8c3d-1c27440273ec?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1014210434'
  },
  {
    id: 'cosmos-24',
    kind: 'poster',
    title: 'Ripping Vinyl / Archive',
    src: 'https://cdn.cosmos.so/a6ee17ac-4a67-4750-a78a-e21d4dcbf0db?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/396614612'
  },
  {
    id: 'cosmos-25',
    kind: 'poster',
    title: 'Crowd at Outdoor Booth',
    src: 'https://cdn.cosmos.so/01a13502-5663-7df9-b79d-05de205edee5?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/562663004'
  },
  {
    id: 'cosmos-26',
    kind: 'poster',
    title: 'Evening Crowd on Campus Lawn',
    src: 'https://cdn.cosmos.so/01a1e25d-e663-7bd9-b6e2-c0e26cc19930?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/2098364434'
  },
  {
    id: 'cosmos-27',
    kind: 'poster',
    title: "Women's Football Players on Turf",
    src: 'https://cdn.cosmos.so/518307cb-eea3-491e-920c-c099168898f1?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1293124946'
  },
  {
    id: 'cosmos-28',
    kind: 'poster',
    title: 'Two Smiling Women in Hoodies',
    src: 'https://cdn.cosmos.so/ffe4bfb8-81ac-43f9-bb46-f7f8cb199826?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/1555235138'
  },
  {
    id: 'cosmos-29',
    kind: 'poster',
    title: 'Guitarist Reaching Toward Crowd',
    src: 'https://cdn.cosmos.so/76cf800b-e288-4d22-b1a4-3e21f4eff461?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/342269535'
  },
  {
    id: 'cosmos-31',
    kind: 'poster',
    title: 'Sunset Music Festival Confetti',
    src: 'https://cdn.cosmos.so/01a1bb96-3d46-740b-a998-f202a2e231b6?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/482395044'
  },
  {
    id: 'cosmos-32',
    kind: 'poster',
    title: 'Surfers on Colorful Surfboards',
    src: 'https://cdn.cosmos.so/e8f82fc6-7b25-4de8-ab0d-67ac2a790955?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/814849380'
  },
  {
    id: 'cosmos-33',
    kind: 'poster',
    title: 'Cottesloe Beach at Sunset',
    src: 'https://cdn.cosmos.so/47dc2908-17c7-4d32-9f7e-c9d5b8c0a344?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/376623699'
  },
  {
    id: 'cosmos-34',
    kind: 'poster',
    title: 'Surfers and Flying Seabirds',
    src: 'https://cdn.cosmos.so/01c211be-0b17-46cc-ae6c-3903085f4020?format=webp',
    sourceUrl: 'https://www.cosmos.so/e/394182094'
  },
  {
    id: 'pin-01',
    kind: 'poster',
    title: 'Surfing Moment',
    src: 'https://i.pinimg.com/736x/d0/9d/cb/d09dcbe1e012a396b861cafd34805633.jpg',
    sourceUrl: 'https://www.pinterest.com/pin/903745850232426673/'
  },
  {
    id: 'campus-01',
    kind: 'poster',
    title: 'Umm Is Not An Answer',
    src: '/images/campus/campus-01-umm-not-an-answer.jpg'
  },
  {
    id: 'campus-02',
    kind: 'poster',
    title: 'Sunset Reflected in Puddle',
    src: '/images/campus/campus-02-sunset-puddle.jpg'
  },
  {
    id: 'campus-03',
    kind: 'poster',
    title: 'Sprout in Concrete Sunlight',
    src: '/images/campus/campus-03-concrete-sprout.jpg'
  },
  {
    id: 'campus-04',
    kind: 'poster',
    title: 'Blue Airbrush Cat Poster',
    src: '/images/campus/campus-04-blue-cat-poster.jpg'
  },
  {
    id: 'campus-05',
    kind: 'poster',
    title: 'Peace Helmet — Archive Portrait',
    src: '/images/campus/campus-05-peace-helmet.jpg'
  },
  {
    id: 'campus-06',
    kind: 'poster',
    title: 'Made With Soul in Atlanta',
    src: '/images/campus/campus-06-atlanta-neon.jpg'
  },
  {
    id: 'campus-07',
    kind: 'poster',
    title: 'Atlanta Dusk Skyline',
    src: '/images/campus/campus-07-dusk-skyline.jpg'
  },
  {
    id: 'campus-08',
    kind: 'poster',
    title: 'Yay.. Education',
    src: '/images/campus/campus-08-yay-education.jpg'
  },
  {
    id: 'campus-09',
    kind: 'poster',
    title: 'The Office — Day One Table Read',
    src: '/images/campus/campus-09-office-table-read.jpg'
  },
  {
    id: 'campus-10',
    kind: 'poster',
    title: 'Sideways Fiat Street Scene',
    src: '/images/campus/campus-10-sideways-fiat.jpg'
  },
  {
    id: 'campus-11',
    kind: 'poster',
    title: 'Uno Reverse Faucet Painting',
    src: '/images/campus/campus-11-uno-reverse-sink.jpg'
  },
  {
    id: 'campus-12',
    kind: 'poster',
    title: 'Everything Is a Win',
    src: '/images/campus/campus-12-everything-is-a-win.jpg'
  },
  {
    id: 'campus-13',
    kind: 'poster',
    title: 'Plaster — Micro-Blogging Art Movement',
    src: '/images/campus/campus-13-microblogging-art.jpg'
  },
  {
    id: 'campus-14',
    kind: 'poster',
    title: 'Golden Gate Down the Street',
    src: '/images/campus/campus-14-golden-gate-street.jpg'
  },
  {
    id: 'campus-15',
    kind: 'poster',
    title: 'Mewtwo Cel Frame',
    src: '/images/campus/campus-15-mewtwo-cel.jpg'
  },
  {
    id: 'campus-16',
    kind: 'poster',
    title: 'Beanheadkid — Gold Grill Beanie',
    src: '/images/campus/campus-16-gold-grill-beanie.jpg'
  },
  {
    id: 'campus-17',
    kind: 'poster',
    title: 'Odimbu — Prism Visor Portrait',
    src: '/images/campus/campus-17-prism-visor-sketch.jpg'
  },
  {
    id: 'campus-18',
    kind: 'poster',
    title: 'Got That Dawg in Me',
    src: '/images/campus/campus-18-dawg-in-me.jpg'
  },
  {
    id: 'campus-19',
    kind: 'poster',
    title: 'Freedom / Creativity — Sketchbook',
    src: '/images/campus/campus-19-freedom-creativity-sketchbook.jpg'
  },
  {
    id: 'campus-20',
    kind: 'poster',
    title: 'Full Fury of My Terrifying Anger',
    src: '/images/campus/campus-20-gumball-fury.jpg'
  },
  {
    id: 'campus-21',
    kind: 'poster',
    title: 'Chop',
    src: '/images/campus/campus-21-chop-puppy.jpg'
  },
  {
    id: 'campus-22',
    kind: 'poster',
    title: 'Campus Plaza Skate Session',
    src: '/images/campus/campus-22-campus-skate-session.jpg'
  },
  {
    id: 'campus-23',
    kind: 'poster',
    title: 'Lo-Fi Skateboard Stance',
    src: '/images/campus/campus-23-grainy-skateboard-deck.jpg'
  },
  {
    id: 'campus-24',
    kind: 'poster',
    title: 'Black Cat — Sign of the Times',
    src: '/images/campus/campus-24-cat-sign-of-the-times.jpg'
  },
  {
    id: 'campus-25',
    kind: 'poster',
    title: 'Everything Is So Clear Now',
    src: '/images/campus/campus-25-darwin-so-clear.jpg'
  }
];

const ITEM_COUNT = SPHERE_ITEMS.length;

function readLegacyEngagement(panel) {
  const rsvps = new Set();
  if (!panel) return rsvps;
  panel.querySelectorAll('[data-rsvp-event].is-active-mint').forEach((btn) => {
    const t = btn.getAttribute('data-rsvp-event');
    if (t) rsvps.add(t);
  });
  return rsvps;
}

function StandalonePageView({ index, rsvps, onClose, onStep, onToggleRsvp }) {
  const item = SPHERE_ITEMS[index];
  const [isZoomed, setIsZoomed] = useState(false);
  const pageRef = useRef(null);

  if (!item) return null;
  const isGoing = item.kind === 'event' && rsvps.has(item.title);

  const handleMove = (e) => {
    const el = pageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    el.style.setProperty('--zoom-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--zoom-y', `${(py * 100).toFixed(1)}%`);
    if (!isZoomed) {
      el.style.transform = `rotateX(${((0.5 - py) * 7).toFixed(2)}deg) rotateY(${((px - 0.5) * 7).toFixed(2)}deg)`;
    } else {
      el.style.transform = '';
    }
  };

  return (
    <div className="fan-inspector-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <button
        type="button"
        className="fan-inspector-close"
        onClick={onClose}
        aria-label="Close standalone page"
      >
        <X size={18} />
      </button>

      <div className="fan-standalone-stage" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="fan-inspector-nav"
          onClick={() => {
            setIsZoomed(false);
            onStep(-1);
          }}
          aria-label="Previous item"
        >
          <ChevronLeft size={20} />
        </button>

        {item.kind === 'poster' ? (
          <div
            ref={pageRef}
            className={`fan-standalone-page-wrap ${isZoomed ? 'is-zoomed' : ''}`}
            onPointerMove={handleMove}
            onPointerLeave={() => {
              if (pageRef.current) pageRef.current.style.transform = '';
            }}
            onClick={() => setIsZoomed((z) => !z)}
          >
            <img src={item.src} alt={item.title} className="fan-standalone-img" draggable="false" />
          </div>
        ) : (
          <div
            ref={pageRef}
            className={`fan-standalone-event ${item.tone}`}
            onPointerMove={handleMove}
            onPointerLeave={() => {
              if (pageRef.current) pageRef.current.style.transform = '';
            }}
          >
            <img src={SCULPTURE_SRC} alt="" className="fan-standalone-event-bg" draggable="false" />
            <div className="fan-standalone-event-top">
              <span>{item.chapter}</span>
              <span>{item.date}</span>
            </div>
            <div className="fan-standalone-event-bot">
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
              <button
                type="button"
                className={`fan-inspector-btn ${isGoing ? 'is-going' : ''}`}
                onClick={() => onToggleRsvp(item.title)}
              >
                {isGoing ? (
                  <>
                    <Check size={14} strokeWidth={2.8} /> Going
                  </>
                ) : (
                  <>RSVP · {item.venue}</>
                )}
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          className="fan-inspector-nav"
          onClick={() => {
            setIsZoomed(false);
            onStep(1);
          }}
          aria-label="Next item"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="fan-standalone-caption" onClick={(e) => e.stopPropagation()}>
        <strong>{item.title}</strong>
        {item.kind === 'poster' && item.sourceUrl && (
          <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="fan-standalone-link">
            <span>Source</span>
            <ExternalLink size={11} />
          </a>
        )}
      </div>
    </div>
  );
}

function CampusSphereContent({ panel }) {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState('world'); // 'world' | 'grid'
  const [isZoomed, setIsZoomed] = useState(false); // false = resting sphere, true = expanded 2.5D cloud
  const [isDragging, setIsDragging] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [rsvps, setRsvps] = useState(() => readLegacyEngagement(panel));

  const stageRef = useRef(null);
  const tileRefs = useRef([]);
  const rotRef = useRef({ x: 0.14, y: 0 });
  const velRef = useRef({ x: 0, y: 0 });
  const panRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0, velX: 0, velY: 0 });
  const zoomRef = useRef(0); // 0 = sphere, 1 = zoomed parallax cloud
  const targetZoomRef = useRef(0);
  const dragRef = useRef(null);
  const pointerDownRef = useRef(null);
  const selectedRef = useRef(null);

  useEffect(() => {
    targetZoomRef.current = isZoomed ? 1 : 0;
  }, [isZoomed]);

  useEffect(() => {
    selectedRef.current = selectedIndex;
  }, [selectedIndex]);

  // Fibonacci Sphere unit vectors
  const basePoints = useMemo(() => {
    return SPHERE_ITEMS.map((_, i) => {
      const y = 1 - (i / Math.max(1, ITEM_COUNT - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = GOLDEN_ANGLE * i;
      return {
        x: Math.cos(theta) * radius,
        y,
        z: Math.sin(theta) * radius,
        size: SHAPE_SIZES[i % SHAPE_SIZES.length]
      };
    });
  }, []);

  // Sync live Supabase RSVPs
  useEffect(() => {
    if (!panel) return undefined;
    const sync = () => {
      const next = readLegacyEngagement(panel);
      setRsvps((prev) =>
        prev.size === next.size && [...prev.values()].every((v) => next.has(v)) ? prev : next
      );
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(panel, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, [panel]);

  // 60fps Fibonacci Sphere Projection + Exponential Damping + Zoom Parallax
  useEffect(() => {
    if (viewMode !== 'world') return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      // Smooth critically-damped zoom interpolation
      const zLerp = 1 - Math.exp(-7.5 * dt);
      zoomRef.current += (targetZoomRef.current - zoomRef.current) * zLerp;
      const zAmt = zoomRef.current;

      // Smooth rotation inertia (idle auto-spin slows down when zoomed inside the cloud)
      if (!dragRef.current && selectedRef.current === null) {
        if (!reduced) {
          rotRef.current.y += (0.12 * (1 - zAmt * 0.85) + velRef.current.y) * dt;
          rotRef.current.x += velRef.current.x * dt;
        }
        const damp = Math.exp(-4.5 * dt);
        velRef.current.x *= damp;
        velRef.current.y *= damp;
        rotRef.current.x = Math.max(-1.45, Math.min(1.45, rotRef.current.x));

        // Carry smooth drag momentum in zoomed cloud and STAY where you land
        panRef.current.targetX += panRef.current.velX * dt;
        panRef.current.targetY += panRef.current.velY * dt;
        const pDamp = Math.exp(-5.2 * dt);
        panRef.current.velX *= pDamp;
        panRef.current.velY *= pDamp;
        panRef.current.targetX = Math.max(-680, Math.min(680, panRef.current.targetX));
        panRef.current.targetY = Math.max(-520, Math.min(520, panRef.current.targetY));
      }

      // Smooth 2.5D parallax pan
      const pLerp = 1 - Math.exp(-8.5 * dt);
      panRef.current.x += (panRef.current.targetX - panRef.current.x) * pLerp;
      panRef.current.y += (panRef.current.targetY - panRef.current.y) * pLerp;

      const stageW = stageRef.current?.clientWidth || window.innerWidth;
      const stageH = stageRef.current?.clientHeight || 600;
      const baseRadius = Math.min(stageW, stageH) * 0.34;
      const sphereRadius = baseRadius * (1 + zAmt * 1.45);
      const focal = 680;
      const cameraZ = 820 - zAmt * 420;

      const cosY = Math.cos(rotRef.current.y);
      const sinY = Math.sin(rotRef.current.y);
      const cosX = Math.cos(rotRef.current.x);
      const sinX = Math.sin(rotRef.current.x);

      for (let i = 0; i < ITEM_COUNT; i += 1) {
        const el = tileRefs.current[i];
        if (!el) continue;
        const p = basePoints[i];

        // Rotate around Y then X
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;

        const wx = x1 * sphereRadius;
        const wy = y2 * sphereRadius;
        const wz = z2 * sphereRadius;

        const depthDist = cameraZ - wz;
        if (depthDist < 40) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const scale = focal / depthDist;
        const depthParallax = zAmt * (0.4 + 0.6 * ((z2 + 1) / 2));
        const sx = (wx - panRef.current.x * depthParallax) * scale;
        const sy = (wy - panRef.current.y * depthParallax) * scale;

        const finalScale = scale * (0.9 + zAmt * 0.48);

        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${finalScale.toFixed(3)})`;
        el.style.zIndex = String(Math.round((z2 + 1) * 500) + 10);
        // Keep every tile at 100% solid opacity so #E2E4E5 never bleeds through the artwork
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [basePoints, viewMode]);

  const handleStagePointerDown = (e) => {
    if (e.button !== 0 || viewMode !== 'world') return;
    const hitTile = e.target?.closest?.('[data-sphere-idx]');
    const tileIdx = hitTile ? Number(hitTile.getAttribute('data-sphere-idx')) : null;
    pointerDownRef.current = { x: e.clientX, y: e.clientY, tileIdx };
    dragRef.current = {
      pointerId: e.pointerId,
      stageEl: e.currentTarget,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTs: performance.now(),
      captured: false
    };
  };

  const handleStagePointerMove = (e) => {
    const st = dragRef.current;
    const start = pointerDownRef.current;
    if (!st || !start) return;

    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (!st.captured) {
      if (dist < 6) return;
      st.captured = true;
      setIsDragging(true);
      st.stageEl?.setPointerCapture?.(st.pointerId);
    }

    const dx = e.clientX - st.lastX;
    const dy = e.clientY - st.lastY;
    const now = performance.now();
    const dt = Math.max(0.008, (now - st.lastTs) / 1000);

    if (isZoomed) {
      // Natural grab-to-pan: drag stays right where you move it (no snap-back on hover!)
      panRef.current.targetX = Math.max(-680, Math.min(680, panRef.current.targetX - dx * 1.15));
      panRef.current.targetY = Math.max(-520, Math.min(520, panRef.current.targetY - dy * 1.15));
      panRef.current.velX = Math.max(-900, Math.min(900, (-dx * 0.9) / dt));
      panRef.current.velY = Math.max(-900, Math.min(900, (-dy * 0.9) / dt));
      // Subtle 3D orbit follow while exploring inside the cloud
      rotRef.current.y += dx * 0.0018;
      rotRef.current.x = Math.max(-1.45, Math.min(1.45, rotRef.current.x + dy * 0.0014));
    } else {
      // Natural sphere rotation: dragging up tilts top forward, dragging down tilts bottom forward
      rotRef.current.y += dx * 0.0068;
      rotRef.current.x = Math.max(-1.45, Math.min(1.45, rotRef.current.x + dy * 0.006));
      velRef.current.y = Math.max(-4.8, Math.min(4.8, (dx * 0.0042) / dt));
      velRef.current.x = Math.max(-4.2, Math.min(4.2, (dy * 0.0038) / dt));
    }

    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.lastTs = now;
  };

  const handleStagePointerUp = (e) => {
    const start = pointerDownRef.current;
    const st = dragRef.current;
    pointerDownRef.current = null;
    dragRef.current = null;
    setIsDragging(false);

    if (st?.captured) {
      try {
        st.stageEl?.releasePointerCapture?.(st.pointerId);
      } catch {
        // Ignore release errors
      }
      return;
    }

    // Quick click behavior:
    //   - On resting sphere -> zoom INTO the cloud!
    //   - Inside zoomed cloud -> open clicked tile standalone!
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) {
      if (!isZoomed) {
        setIsZoomed(true);
      } else if (Number.isFinite(start.tileIdx)) {
        setSelectedIndex(start.tileIdx);
      }
    }
  };

  const handleWheel = (e) => {
    if (viewMode !== 'world' || selectedIndex !== null) return;
    if (e.deltaY > 18 && !isZoomed) {
      setIsZoomed(true);
    } else if (e.deltaY < -28 && isZoomed) {
      setIsZoomed(false);
      panRef.current.targetX = 0;
      panRef.current.targetY = 0;
      panRef.current.velX = 0;
      panRef.current.velY = 0;
    }
  };

  const toggleRsvp = useCallback(
    (title) => {
      const already = rsvps.has(title);
      setRsvps((prev) => {
        const next = new Set(prev);
        if (already) next.delete(title);
        else next.add(title);
        return next;
      });
      const legacyBtn = [...(panel?.querySelectorAll('[data-rsvp-event]') || [])].find(
        (b) => b.getAttribute('data-rsvp-event') === title
      );
      legacyBtn?.click();
    },
    [panel, rsvps]
  );

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e) => {
      if (selectedIndex !== null) {
        if (e.key === 'Escape') setSelectedIndex(null);
        if (e.key === 'ArrowRight') setSelectedIndex((i) => (i + 1) % ITEM_COUNT);
        if (e.key === 'ArrowLeft') setSelectedIndex((i) => (i - 1 + ITEM_COUNT) % ITEM_COUNT);
      } else if (isZoomed && e.key === 'Escape') {
        setIsZoomed(false);
        panRef.current.targetX = 0;
        panRef.current.targetY = 0;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isZoomed, selectedIndex]);

  return (
    <div className={`sphere-shell ${isZoomed && viewMode === 'world' ? 'is-zoomed' : ''}`}>
      {/* Minimal Top Bar */}
      <header className="sphere-topbar">
        <div className="sphere-top-left">
          <button
            type="button"
            className="sphere-back-btn"
            onClick={() => {
              const homeTab = document.querySelector('#hubTabHome, #hubTabOverview, [data-hub-tab="home"], .sidebar [data-route="/student"]');
              homeTab?.click();
              const campusPanel = document.getElementById('hubPanelCampus');
              const homePanel = document.getElementById('hubPanelHome');
              if (campusPanel) {
                campusPanel.classList.remove('active');
                campusPanel.hidden = true;
              }
              if (homePanel) {
                homePanel.classList.add('active');
                homePanel.hidden = false;
              }
              navigate('/student');
            }}
            aria-label="Back to Student Hub"
          >
            <ArrowLeft size={13} />
            <span>Hub</span>
          </button>
          <span className="sphere-top-note">
            Campus events, flyers, zine edits, and student culture in one living field.
          </span>
        </div>

        <div className="sphere-mode-switch" role="tablist" aria-label="View mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'world'}
            className={`sphere-mode-btn ${viewMode === 'world' ? 'is-active' : ''}`}
            onClick={() => setViewMode('world')}
          >
            World
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'grid'}
            className={`sphere-mode-btn ${viewMode === 'grid' ? 'is-active' : ''}`}
            onClick={() => {
              setIsZoomed(false);
              setViewMode('grid');
            }}
          >
            Grid
          </button>
        </div>

        <span className="sphere-top-count">{ITEM_COUNT} ITEMS</span>
      </header>

      {/* Right margin hint */}
      {viewMode === 'world' && (
        <div className="sphere-margin-hint" aria-hidden="true">
          DRAG TO ROTATE
          <br />
          {isZoomed ? 'CLICK ANY TILE' : 'CLICK TO ENTER'}
        </div>
      )}

      {/* World (3D Fibonacci Sphere) */}
      {viewMode === 'world' ? (
        <div
          ref={stageRef}
          className={`sphere-stage ${isDragging ? 'is-dragging' : ''}`}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onWheel={handleWheel}
        >
          {SPHERE_ITEMS.map((item, idx) => {
            const { w, h } = basePoints[idx].size;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tileRefs.current[idx] = el;
                }}
                type="button"
                data-sphere-idx={idx}
                className="sphere-tile"
                style={{ width: `${w}px`, height: `${h}px` }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isZoomed) setIsZoomed(true);
                  else setSelectedIndex(idx);
                }}
                aria-label={item.title}
              >
                {item.kind === 'poster' ? (
                  <img
                    src={item.src}
                    alt={item.title}
                    className="sphere-tile-img"
                    loading="eager"
                    decoding="async"
                    draggable="false"
                    onLoad={(ev) => {
                      const sized = computeBalancedTileSize(
                        ev.currentTarget.naturalWidth,
                        ev.currentTarget.naturalHeight
                      );
                      const tileEl = tileRefs.current[idx];
                      if (sized && tileEl) {
                        tileEl.style.width = `${sized.w}px`;
                        tileEl.style.height = `${sized.h}px`;
                      }
                    }}
                  />
                ) : (
                  <div className={`sphere-event-tile ${item.tone}`}>
                    <img src={SCULPTURE_SRC} alt="" className="sphere-event-bg" draggable="false" />
                    <span className="sphere-event-top">{item.date}</span>
                    <strong className="sphere-event-title">{item.shortTitle}</strong>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        /* Flat Editorial Grid Mode */
        <div className="sphere-grid-scroll">
          <div className="sphere-flat-grid">
            {SPHERE_ITEMS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className="sphere-grid-card"
                onClick={() => setSelectedIndex(idx)}
                aria-label={item.title}
              >
                {item.kind === 'poster' ? (
                  <img src={item.src} alt={item.title} loading="lazy" />
                ) : (
                  <div className={`sphere-event-tile ${item.tone}`} style={{ padding: 16 }}>
                    <img src={SCULPTURE_SRC} alt="" className="sphere-event-bg" />
                    <span className="sphere-event-top">{item.chapter} · {item.date}</span>
                    <strong className="sphere-event-title" style={{ fontSize: 20 }}>
                      {item.title}
                    </strong>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Floating Bottom Pill Dock */}
      <div className="sphere-dock">
        <button
          type="button"
          className="sphere-dock-btn"
          onClick={() => {
            if (viewMode === 'grid') {
              setViewMode('world');
              setIsZoomed(false);
            } else if (isZoomed) {
              setIsZoomed(false);
              panRef.current.targetX = 0;
              panRef.current.targetY = 0;
            } else {
              setIsZoomed(true);
            }
          }}
        >
          {viewMode === 'grid' ? 'Back to World' : isZoomed ? 'Reset Sphere' : 'Explore'}
        </button>
        <span className="sphere-dock-wordmark">CAMPUS</span>
      </div>

      {/* Standalone Full-Page View */}
      {selectedIndex !== null && (
        <StandalonePageView
          index={selectedIndex}
          rsvps={rsvps}
          onClose={() => setSelectedIndex(null)}
          onStep={(dir) => setSelectedIndex((i) => (i + dir + ITEM_COUNT) % ITEM_COUNT)}
          onToggleRsvp={toggleRsvp}
        />
      )}
    </div>
  );
}

export default function CampusLifeBento() {
  const { pathname } = useLocation();
  const isCampusRoute = pathname.startsWith('/student/campus');
  const [mountState, setMountState] = useState({ panel: null, host: null });

  useEffect(() => {
    document.body.classList.toggle('is-campus-immersive', isCampusRoute);
    return () => {
      document.body.classList.remove('is-campus-immersive');
    };
  }, [isCampusRoute]);

  useEffect(() => {
    const sync = () => {
      const panel = document.getElementById('hubPanelCampus');
      if (!panel) return;
      panel.classList.toggle('clb-active', isCampusRoute);
      let host = panel.querySelector('.clb-host-mount');
      if (!host) {
        host = document.createElement('div');
        host.className = 'clb-host-mount';
        panel.prepend(host);
      }
      setMountState((prev) =>
        prev.panel === panel && prev.host === host ? prev : { panel, host }
      );
    };
    sync();
    const id = setInterval(sync, 400);
    return () => clearInterval(id);
  }, [isCampusRoute]);

  if (!mountState.host || !isCampusRoute) return null;

  return createPortal(<CampusSphereContent panel={mountState.panel} />, mountState.host);
}
