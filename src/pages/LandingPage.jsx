import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Menu,
  Play,
  Plus,
  X
} from 'lucide-react';
import { MENTY_SERIF_M_PATH } from '../components/common/MentyLogo.jsx';
import MentyEngravedIntro from '../components/landing/MentyEngravedIntro.jsx';
import WelcomeMarquee from '../components/landing/WelcomeMarquee.jsx';
import './landing-page.css';

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
CustomEase.create(
  'snappy',
  'M0,0 C0.25,0 0.289,0.216 0.321,0.426 0.355,0.654 0.441,0.838 0.496,0.886 0.535,0.92 0.698,1 1,1'
);

const LEDGER_HOTSPOTS = [
  {
    id: 'attendance',
    phrase: 'attendance log',
    eyebrow: '01 · Student Academics',
    subheading: 'Live subject standing, never a week behind',
    sentence:
      'Every lecture, lab session, and 75% eligibility threshold updates in real time—so shortfalls surface early on both the student desk and mentor radar.',
    src: '/landing/screens/04-student-academics-dark.png',
    alt: 'Menty Student Academics live course attendance log'
  },
  {
    id: 'advising',
    phrase: 'advising note',
    eyebrow: '02 · Mentor Cohort Directory',
    subheading: 'One continuous thread from 1-on-1s to follow-ups',
    sentence:
      'Meeting summaries, cohort triage flags, and policy context stay attached to the student record instead of disappearing into scattered spreadsheets.',
    src: '/landing/screens/10-mentor-cohort-directory.png',
    alt: 'Menty Mentor Cohort Directory and student advising notes'
  },
  {
    id: 'condonation',
    phrase: 'condonation seal',
    eyebrow: '03 · Dean Form 4B Endorsement',
    subheading: 'Statutory Form 4B approvals in a single endorsement',
    sentence:
      'Medical petitions arrive with verified attendance math and mentor context already attached, ready for the Dean’s digital seal in one click.',
    src: '/landing/screens/15-dean-activity-seals-dark.png',
    alt: 'Menty Dean Activity Feed and Form 4B Digital Seal Endorsement queue in dark mode'
  }
];

const PORTAL_DATA = [
  {
    id: 'student',
    num: '01',
    label: 'Student',
    deskTag: '01 / 03 — Student Desk',
    subviews: [
      {
        id: 'student-overview',
        label: 'Overview',
        subheading: 'One quiet desk for today’s classes and focus',
        sentence:
          'Live clock, primary Forest Focus timer, and course breakdown chart stay front and center while optional widgets rest cleanly in the drawer.',
        src: '/landing/screens/02-student-overview-dark.png',
        alt: 'Menty Student Overview showing clock, Forest Focus workspace, and course breakdown chart in warm charcoal mode'
      },
      {
        id: 'student-academics',
        label: 'Academics',
        subheading: 'Coursework, credits, and exam readiness in one place',
        sentence:
          'Inspect enrolled subjects, semester standing, faculty advisors, and term milestones without jumping between scattered university portals.',
        src: '/landing/screens/04-student-academics-dark.png',
        alt: 'Menty Student My Academics page features in dark mode'
      },
      {
        id: 'student-campus',
        label: 'Campus Sphere',
        subheading: 'Explore clubs, hackathons, and campus moments in 3D',
        sentence:
          'Spin through student-captured photography and upcoming campus events inside an interactive spatial sphere.',
        src: '/landing/screens/08-campus-life-sphere.png',
        alt: 'Menty Campus Life view featuring the interactive 3D photo sphere and events'
      }
    ]
  },
  {
    id: 'mentor',
    num: '02',
    label: 'Mentor',
    deskTag: '02 / 03 — Mentor Desk',
    subviews: [
      {
        id: 'mentor-overview',
        label: 'Overview',
        subheading: 'Today’s advising schedule beside live mentee activity',
        sentence:
          'Upcoming 1-on-1 sessions, quick scheduling, and recent student notes sit side by side so follow-ups never slip through.',
        src: '/landing/screens/09-mentor-overview.png',
        alt: 'Menty Mentor Dashboard showing equal-height Upcoming Meetings and Recent Activity cards'
      },
      {
        id: 'mentor-cohort',
        label: 'Cohort Directory',
        subheading: 'Prefix-first roster search with instant profile inspection',
        sentence:
          'Filter assigned students by name, roll number, or shortfall and inspect attendance margin, availability, and mentoring notes in one split pane.',
        src: '/landing/screens/10-mentor-cohort-directory.png',
        alt: 'Menty Mentor Cohort Directory with student list, avatars, and profile inspection pane'
      },
      {
        id: 'mentor-insights',
        label: 'Insights',
        subheading: 'Cohort telemetry and subject comparisons at a glance',
        sentence:
          'Track attendance distribution across courses, spot declining trends early, and export advising summaries ahead of internals.',
        src: '/landing/screens/11-mentor-insights.png',
        alt: 'Menty Mentor Insights view with cohort telemetry and subject comparison charts'
      }
    ]
  },
  {
    id: 'dean',
    num: '03',
    label: 'Dean',
    deskTag: '03 / 03 — Dean Desk',
    subviews: [
      {
        id: 'dean-overview',
        label: 'Overview',
        subheading: 'Executive pulse with live school and cohort breakdown',
        sentence:
          'Monitor university-wide cohort standing, engagement rate, and department-by-department attendance health from one unified view.',
        src: '/landing/screens/12-dean-overview.png',
        alt: 'Menty Dean Dashboard showing institutional KPIs and School and Cohort Breakdown'
      },
      {
        id: 'dean-analytics',
        label: 'Analytics',
        subheading: 'Every trajectory, comparison, and risk chart in one view',
        sentence:
          'Inspect weekly student engagement trends, cross-school follow-up velocity, mentorship throughput, and intervention distribution side by side.',
        src: '/landing/screens/14-dean-performance-analytics.png',
        alt: 'Menty Dean Performance Analytics full view with all four charts'
      },
      {
        id: 'dean-seals',
        label: 'Form 4B Seals',
        subheading: 'Chronological activity paired with one-click digital seals',
        sentence:
          'Review statutory medical condonation dossiers beside the institutional activity feed and endorse pending applications in a single click.',
        src: '/landing/screens/15-dean-activity-seals-dark.png',
        alt: 'Menty Dean Activity Feed and Form 4B Digital Seal Endorsement queue in dark mode'
      }
    ]
  }
];

const WORKFLOW_ITEMS = [
  {
    id: 'wf-01',
    num: '01',
    title: 'Course attendance and Forest Focus',
    description: 'Real-time subject percentages paired with a distraction-free study canvas.',
    role: 'Student',
    src: '/landing/screens/04-student-academics-dark.png',
    alt: 'Menty Student Academics attendance breakdown'
  },
  {
    id: 'wf-02',
    num: '02',
    title: 'Campus Life 3D sphere',
    description: 'Browse hackathons, student clubs, and campus photography in an interactive sphere.',
    role: 'Student',
    src: '/landing/screens/08-campus-life-sphere.png',
    alt: 'Menty Campus Life 3D photo sphere'
  },
  {
    id: 'wf-03',
    num: '03',
    title: 'Cohort Directory and Risk Radar',
    description: 'Search assigned students by prefix, inspect profiles, and flag shortfalls early.',
    role: 'Mentor',
    src: '/landing/screens/10-mentor-cohort-directory.png',
    alt: 'Menty Mentor Cohort Directory split-pane workspace'
  },
  {
    id: 'wf-04',
    num: '04',
    title: 'Modular analytics orbs',
    description: 'Pull individual trajectory and risk orbs onto the Dean canvas without cluttering the page.',
    role: 'Dean',
    src: '/landing/screens/13-dean-analytics-orbs.png',
    alt: 'Menty Dean draggable analytics orbs beside active sidebar node'
  },
  {
    id: 'wf-05',
    num: '05',
    title: 'Form 4B digital seals and Menty Co-Pilot',
    description: 'Review condonation petitions beside grounded university regulation answers.',
    role: 'Dean and Mentor',
    src: '/landing/screens/12-dean-overview.png',
    alt: 'Menty Dean Dashboard with Form 4B digital seal endorsement queue'
  }
];

const ARCHITECTURE_ITEMS = [
  {
    idx: '01',
    title: 'Stateless API and horizontal scale',
    body: 'Designed so multiple server instances can run behind a load balancer without sticky session state.'
  },
  {
    idx: '02',
    title: 'Role-scoped access control',
    body: 'Students, faculty mentors, and deans each receive strictly scoped API responses and protected routes.'
  },
  {
    idx: '03',
    title: 'Regulation Vault and Menty Co-Pilot',
    body: 'Answers policy, condonation, and hall-ticket questions against indexed institutional documents.'
  },
  {
    idx: '04',
    title: 'Dual-surface paper and charcoal',
    body: 'Full archival stone paper (#F7F5F0) and warm charcoal (#171717) parity synced from one theme controller.'
  },
  {
    idx: '05',
    title: 'Global Spotlight search and keyboard parity',
    body: 'Jump to pages, students, departments, or Menty Co-Pilot directly from the topbar or with Ctrl K.'
  },
  {
    idx: '06',
    title: 'Exportable dossiers and CSV telemetry',
    body: 'Download advising transcripts, cohort risk summaries, and Form 4B dossiers whenever audits are due.'
  }
];

const FAQ_ITEMS = [
  {
    q: 'How do students, mentors, and deans use the same app without seeing each other’s screens?',
    a: 'Every account is assigned a role on sign-in. Route guards and server-side checks ensure students only access their own records, mentors see their assigned cohorts, and deans see department-level oversight and endorsement queues.'
  },
  {
    q: 'Can we start with one department before rolling out campus-wide?',
    a: 'Yes. The portal is structured around departments and cohorts, so a single department can pilot the workflow first, refine advising templates and bylaws, and onboard additional schools later.'
  },
  {
    q: 'Where do Menty Co-Pilot answers come from?',
    a: 'Menty Co-Pilot searches the university Regulation Vault—indexed documents such as attendance bylaws, condonation thresholds, and lab make-up rules—so answers stay tied to actual policy text.'
  },
  {
    q: 'How does Form 4B medical condonation endorsement work?',
    a: 'Students submit condonation requests from Student Services. Mentors review attendance context, and the Dean sees pending dossiers inside Activity & Seals with one-click digital endorsement.'
  },
  {
    q: 'Can students customize their overview workspace?',
    a: 'Yes. The Student Overview keeps the scenic background, clock, Forest Focus workspace, and course breakdown chart primary, while optional widgets stay neatly tucked inside the draggable widget drawer.'
  },
  {
    q: 'Does it work cleanly on phones and slower campus networks?',
    a: 'Yes. Interfaces adapt down to 390px mobile widths with explicit drawer backdrops and zero horizontal overflow. Routes and media are code-split so dashboards load only the modules each role needs.'
  }
];

function MentyMarkSvg({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d={MENTY_SERIF_M_PATH} fill="currentColor" />
    </svg>
  );
}

export default function LandingPage() {
  const pageRef = useRef(null);
  const introRef = useRef(null);
  const headerRef = useRef(null);
  const heroTitleRef = useRef(null);
  const lenisRef = useRef(null);
  const folioWrapRef = useRef(null);
  const folioStageRef = useRef(null);
  const folioTriggerRef = useRef(null);
  const filmOuterRef = useRef(null);
  const filmVideoRef = useRef(null);
  const drawerRef = useRef(null);
  const drawerCloseRef = useRef(null);
  const lightboxRef = useRef(null);
  const lightboxCloseRef = useRef(null);
  const lightboxTriggerRef = useRef(null);
  const menuBtnRef = useRef(null);
  const hasPushedRef = useRef(false);

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const shouldSkipIntroInitial = (() => {
    if (prefersReduced || typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('intro') === '1') return false;
    try {
      return window.sessionStorage.getItem('menty_landing_intro_seen') === '1';
    } catch {
      return false;
    }
  })();

  const [introDone, setIntroDone] = useState(shouldSkipIntroInitial);
  const [navTheme, setNavTheme] = useState('light');
  const [navScrolled, setNavScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredLedgerId, setHoveredLedgerId] = useState(null);
  const [lockedLedgerId, setLockedLedgerId] = useState(null);
  const [activeFolioIdx, setActiveFolioIdx] = useState(0);
  const [folioSubviews, setFolioSubviews] = useState({
    student: 'student-overview',
    mentor: 'mentor-overview',
    dean: 'dean-overview'
  });
  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState(0);
  const [splitPct, setSplitPct] = useState(50);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const activeLedgerId = lockedLedgerId || hoveredLedgerId;
  const activeLedger = LEDGER_HOTSPOTS.find((item) => item.id === activeLedgerId) || null;

  /* Exact Better Off Preloader Curtain-Wipe + 3-Layer Hero Wave (74059c5.js):
   * 1. Leather intro clips smoothly upward from bottom (clipPath inset 0% -> 100%, 1.5s, "snappy")
   *    while the engraved signature gently recedes (scale 0.82, y -96).
   *    Because the hero page stays at y=0 the entire time (no full-document GPU layer teardown),
   *    there is ZERO post-reveal frame flash or snap when the intro unmounts.
   * 2. Nav + left blurb enter with soft fade-lift (y 48 -> 0, 1.25s, stagger 0.1s, expo.out)
   * 3. Main headline SplitText lines rise cleanly out of overflow:hidden slots (1.25s, stagger 0.1s, power3.out)
   * 4. Giant WELCOME + Eye-Tracker marquee rises on the same 0.9s beat with a heavier 1.75s expo.out settle
   */
  const runPushReveal = useCallback(() => {
    if (hasPushedRef.current) return;
    hasPushedRef.current = true;

    const introEl = introRef.current;
    const marqueeEl = pageRef.current?.querySelector('.ml-hero-marquee');
    const fadeEls = pageRef.current?.querySelectorAll('.ml-hero-fade');
    const headerEl = headerRef.current;

    let heroSplit = null;
    if (heroTitleRef.current) {
      heroSplit = new SplitText(heroTitleRef.current, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'ml-line'
      });
    }

    const fadeList = [
      ...(headerEl ? [headerEl] : []),
      ...(fadeEls?.length ? Array.from(fadeEls) : [])
    ];

    const tl = gsap.timeline({
      onComplete: () => {
        if (fadeList.length) gsap.set(fadeList, { clearProps: 'transform,opacity,visibility' });
        if (marqueeEl) gsap.set(marqueeEl, { clearProps: 'transform' });
        heroSplit?.revert();
        try {
          window.sessionStorage.setItem('menty_landing_intro_seen', '1');
        } catch {
          // ignore storage errors
        }
        setIntroDone(true);
      }
    });

    // 1. Leather curtain wipes upward from the bottom edge (Better Off --clip-y-reverse, 1.5s, "snappy")
    if (introEl) {
      const center = introEl.querySelector('.ml-intro-center');
      const skip = introEl.querySelector('.ml-intro-skip');
      if (skip) tl.to(skip, { autoAlpha: 0, duration: 0.25, ease: 'power1.out' }, 0);
      if (center) tl.to(center, { scale: 0.82, y: -96, duration: 1.5, ease: 'snappy' }, 0);
      tl.fromTo(
        introEl,
        { clipPath: 'inset(0% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.5, ease: 'snappy' },
        0
      );
    }

    // 2. Top nav + left blurb: soft fade + 3rem lift (1.25s, stagger 0.1s, expo.out)
    if (fadeList.length) {
      tl.fromTo(
        fadeList,
        { y: 48, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 1.25, stagger: 0.1, ease: 'expo.out' },
        0.85
      );
    }

    // 3. Main headline: line-by-line masked rise, zero fade (1.25s, stagger 0.1s, power3.out at 0.9s)
    if (heroSplit?.lines?.length) {
      tl.fromTo(
        heroSplit.lines,
        { yPercent: 100 },
        { yPercent: 0, duration: 1.25, stagger: 0.1, ease: 'power3.out' },
        0.9
      );
    }

    // 4. Giant WELCOME + Eye-Tracker marquee: heavy masked rise (1.75s, expo.out at 0.9s)
    if (marqueeEl) {
      tl.fromTo(
        marqueeEl,
        { yPercent: 100 },
        { yPercent: 0, duration: 1.75, ease: 'expo.out' },
        0.9
      );
    }
  }, []);

  // Pre-set initial hidden state for hero elements behind the leather curtain
  useEffect(() => {
    if (prefersReduced || introDone || hasPushedRef.current) return;
    if (headerRef.current) {
      gsap.set(headerRef.current, { autoAlpha: 0, y: 48 });
    }
    const marqueeEl = pageRef.current?.querySelector('.ml-hero-marquee');
    if (marqueeEl) gsap.set(marqueeEl, { yPercent: 100 });
    const fadeEls = pageRef.current?.querySelectorAll('.ml-hero-fade');
    if (fadeEls?.length) gsap.set(fadeEls, { autoAlpha: 0, y: 48 });
  }, [prefersReduced, introDone]);

  const handleReplayIntro = useCallback(() => {
    try {
      window.sessionStorage.removeItem('menty_landing_intro_seen');
    } catch {
      // ignore storage errors
    }
    hasPushedRef.current = false;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
      lenisRef.current.stop();
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setIntroDone(false);
  }, []);

  // Esc skips engraving intro or unlocks a pinned Menty-01 phrase
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (!introDone) {
        runPushReveal();
      } else if (lockedLedgerId) {
        setLockedLedgerId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [introDone, lockedLedgerId, runPushReveal]);

  function handleJumpToFolio(idx) {
    const st = folioTriggerRef.current;
    if (st) {
      const targetY = st.start + (st.end - st.start) * (idx / (PORTAL_DATA.length - 1));
      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, { duration: 1.05 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
      return;
    }
    const card = folioStageRef.current?.querySelectorAll('.ml-folio-sheet')?.[idx];
    card?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleSelectFolioSubview(portalId, subviewId) {
    setFolioSubviews((prev) => ({ ...prev, [portalId]: subviewId }));
  }

  function handleAnchorClick(e, targetId) {
    e.preventDefault();
    setMenuOpen(false);
    const el = targetId === '#top' ? 0 : document.querySelector(targetId);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { duration: 1.1 });
    } else if (el === 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function closeMenu() {
    setMenuOpen(false);
    setTimeout(() => menuBtnRef.current?.focus(), 0);
  }

  function openLightbox(e) {
    lightboxTriggerRef.current = e?.currentTarget || null;
    setLightboxOpen(true);
  }

  function closeLightbox() {
    setLightboxOpen(false);
    setTimeout(() => lightboxTriggerRef.current?.focus(), 0);
  }

  function handleToggleFaq(idx) {
    setOpenFaqIdx((prev) => (prev === idx ? -1 : idx));
    window.setTimeout(() => ScrollTrigger.refresh(), 320);
  }

  // Lenis inertial smooth scroll + SplitText below-the-fold reveals + Better Off data-layered curtains
  // Mount immediately at y=0 (zero post-intro layer swap or flash); pause Lenis only while intro plays.
  useEffect(() => {
    if (prefersReduced || !pageRef.current) return undefined;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.1,
      autoRaf: false
    });
    lenisRef.current = lenis;
    if (!introDone) lenis.stop();
    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    const splits = [];
    const ctx = gsap.context(() => {
      // Responsive SplitText line reveals for all below-the-fold headings
      gsap.utils.toArray('.ml-split-heading').forEach((el) => {
        const split = new SplitText(el, {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          linesClass: 'ml-line',
          onSplit: (self) =>
            gsap.fromTo(
              self.lines,
              { yPercent: 100 },
              {
                yPercent: 0,
                duration: 1.25,
                stagger: 0.1,
                ease: 'power3.out',
                clearProps: 'transform',
                scrollTrigger: {
                  trigger: el,
                  start: 'top 86%',
                  once: true
                }
              }
            )
        });
        splits.push(split);
      });

      // Subtle fade/rise for supporting blocks
      gsap.utils.toArray('.ml-scroll-reveal').forEach((el) => {
        gsap.from(el, {
          y: 20,
          opacity: 0,
          duration: 0.72,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true
          }
        });
      });

      // Scroll-scrubbed scale expansion on the 80s walkthrough film
      if (filmOuterRef.current) {
        gsap.fromTo(
          filmOuterRef.current,
          { scale: 0.9 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: filmOuterRef.current,
              start: 'top 90%',
              end: 'center 48%',
              scrub: 0.6
            }
          }
        );
      }

      // Adaptive frosted header polarity & scroll state
      const updateNavAppearance = () => {
        setNavScrolled(window.scrollY > 24);
        const darkBands = pageRef.current?.querySelectorAll('.ml-band--charcoal, .ml-band--cinema, .ml-ledger.has-bleed');
        let overDark = false;
        darkBands?.forEach((band) => {
          const rect = band.getBoundingClientRect();
          if (rect.top <= 40 && rect.bottom >= 40) overDark = true;
        });
        setNavTheme(overDark ? 'dark' : 'light');
      };
      lenis.on('scroll', updateNavAppearance);
      updateNavAppearance();

      // Desktop-only Pinned Stacked Folio Deck (Menty — 02, >= 1025px so tablets stack cleanly) + Better Off data-layered curtains
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1025px)', () => {
        if (folioWrapRef.current && folioStageRef.current) {
          const sheets = gsap.utils.toArray('.ml-folio-sheet', folioStageRef.current);
          const railFill = folioStageRef.current.querySelector('.ml-folio-rail-fill');

          if (sheets.length === 3) {
            gsap.set(sheets[0], { yPercent: 0 });
            gsap.set(sheets[1], { yPercent: 100 });
            gsap.set(sheets[2], { yPercent: 100 });

            const folioTl = gsap.timeline({
              scrollTrigger: {
                trigger: folioWrapRef.current,
                pin: folioStageRef.current,
                start: 'top top',
                end: () => `+=${Math.round(window.innerHeight * 2.2)}`,
                scrub: 0.6,
                anticipatePin: 1,
                invalidateOnRefresh: true,
                onUpdate: (self) => {
                  const nextIdx = Math.min(2, Math.max(0, Math.round(self.progress * 2)));
                  setActiveFolioIdx((prev) => (prev === nextIdx ? prev : nextIdx));
                  if (railFill) {
                    gsap.set(railFill, { scaleY: Math.max(0.08, self.progress) });
                  }
                }
              }
            });

            folioTriggerRef.current = folioTl.scrollTrigger;

            // 0 -> 1: Mentor sheet rises over Student sheet
            const s0Inner = sheets[0].querySelector('.ml-folio-sheet-inner');
            const s0Veil = sheets[0].querySelector('.ml-folio-sheet-veil');
            folioTl.to(sheets[1], { yPercent: 0, ease: 'none', duration: 1 }, 0);
            if (s0Inner) folioTl.to(s0Inner, { scale: 0.94, y: -28, ease: 'none', duration: 1 }, 0);
            if (s0Veil) folioTl.to(s0Veil, { opacity: 0.48, ease: 'none', duration: 1 }, 0);

            // 1 -> 2: Dean sheet rises over Mentor sheet
            const s1Inner = sheets[1].querySelector('.ml-folio-sheet-inner');
            const s1Veil = sheets[1].querySelector('.ml-folio-sheet-veil');
            folioTl.to(sheets[2], { yPercent: 0, ease: 'none', duration: 1 }, 1);
            if (s1Inner) folioTl.to(s1Inner, { scale: 0.94, y: -28, ease: 'none', duration: 1 }, 1);
            if (s1Veil) folioTl.to(s1Veil, { opacity: 0.48, ease: 'none', duration: 1 }, 1);
          }
        }

        gsap.utils.toArray('[data-layered="true"]').forEach((section) => {
          const inner = section.querySelector('.ml-layer-inner');
          const veil = section.querySelector('.ml-layer-veil');
          if (!inner) return;

          ScrollTrigger.create({
            trigger: section,
            start: 'bottom bottom',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress;
              if (p <= 0.005) {
                gsap.set(inner, { y: 0 });
                if (veil) gsap.set(veil, { opacity: 0 });
                return;
              }
              const eased = 1 - Math.cos((p * Math.PI) / 2);
              const counterY = eased * window.innerHeight * 0.42;
              gsap.set(inner, { y: counterY });
              if (veil) gsap.set(veil, { opacity: eased * 0.18 });
            },
            onLeaveBack: () => {
              gsap.set(inner, { y: 0 });
              if (veil) gsap.set(veil, { opacity: 0 });
            }
          });
        });
      });
    }, pageRef);

    return () => {
      splits.forEach((s) => s.revert());
      ctx.revert();
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [prefersReduced]);

  // Resume Lenis once the intro curtain finishes wiping away
  useEffect(() => {
    if (introDone && !menuOpen && !lightboxOpen) {
      lenisRef.current?.start();
    }
  }, [introDone, menuOpen, lightboxOpen]);

  // Sync adaptive nav polarity when Section 2 full-bleed dark snapshot toggles
  useEffect(() => {
    if (!pageRef.current) return;
    const darkBands = pageRef.current.querySelectorAll('.ml-band--charcoal, .ml-band--cinema, .ml-ledger.has-bleed');
    let overDark = false;
    darkBands.forEach((band) => {
      const rect = band.getBoundingClientRect();
      if (rect.top <= 40 && rect.bottom >= 40) overDark = true;
    });
    setNavTheme(overDark ? 'dark' : 'light');
  }, [activeLedger]);

  // Play walkthrough preview video only while scrolled into view (never under reduced motion)
  useEffect(() => {
    const vid = filmVideoRef.current;
    if (!vid || prefersReduced) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(vid);
    return () => {
      observer.disconnect();
      vid.pause();
    };
  }, [prefersReduced]);

  // Lock Lenis + keyboard focus trap + Escape for mobile menu or video lightbox
  useEffect(() => {
    if (!menuOpen && !lightboxOpen) {
      if (introDone) lenisRef.current?.start();
      return undefined;
    }
    lenisRef.current?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const activeDialog = lightboxOpen ? lightboxRef.current : drawerRef.current;
    const initialFocus = lightboxOpen ? lightboxCloseRef.current : drawerCloseRef.current;
    window.setTimeout(() => initialFocus?.focus(), 0);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) closeLightbox();
        if (menuOpen) closeMenu();
        return;
      }
      if (e.key === 'Tab' && activeDialog) {
        const focusables = activeDialog.querySelectorAll(
          'a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      if (introDone) lenisRef.current?.start();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, lightboxOpen, introDone]);

  return (
    <div className="ml-page" ref={pageRef}>
      {/* Leather + Burnished Ochre Handwritten "menty" Engraving Intro */}
      {!introDone && (
        <MentyEngravedIntro
          ref={introRef}
          onComplete={runPushReveal}
          onSkip={runPushReveal}
        />
      )}

      {/* Persistent adaptive frosted header — legible over paper, charcoal & full-bleed media */}
      <header
        className={`ml-nav ml-nav--${navTheme}${navScrolled ? ' is-scrolled' : ''}`}
        ref={headerRef}
      >
        <div className="ml-nav-inner">
          <a
            href="#top"
            className="ml-nav-brand"
            aria-label="Menty home"
            onClick={(e) => handleAnchorClick(e, '#top')}
          >
            <MentyMarkSvg size={22} />
            <span className="ml-nav-wordmark">Menty</span>
          </a>

          <nav className="ml-nav-links" aria-label="Primary navigation">
            <a href="#portals" className="ml-nav-link ml-uline" onClick={(e) => handleAnchorClick(e, '#portals')}>Three Desks</a>
            <a href="#film" className="ml-nav-link ml-uline" onClick={(e) => handleAnchorClick(e, '#film')}>Film</a>
            <a href="#workflows" className="ml-nav-link ml-uline" onClick={(e) => handleAnchorClick(e, '#workflows')}>Workflows</a>
            <a href="#faq" className="ml-nav-link ml-uline" onClick={(e) => handleAnchorClick(e, '#faq')}>FAQ</a>
          </nav>

          <div className="ml-nav-actions">
            <Link to="/signup" className="ml-nav-link ml-uline">Create account</Link>
            <Link to="/login" className="ml-btn ml-nav-cta">
              Open workspace
            </Link>
          </div>

          <button
            ref={menuBtnRef}
            type="button"
            className="ml-nav-menu-btn"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={18} strokeWidth={1.6} />
          </button>
        </div>
      </header>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <>
          <div
            className="ml-drawer-scrim"
            aria-hidden="true"
            onClick={closeMenu}
          />
          <div
            ref={drawerRef}
            className="ml-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div className="ml-drawer-top">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <MentyMarkSvg size={20} />
                <span className="ml-nav-wordmark" style={{ fontSize: 23 }}>Menty</span>
              </span>
              <button
                ref={drawerCloseRef}
                type="button"
                className="ml-drawer-close"
                aria-label="Close menu"
                onClick={closeMenu}
              >
                <X size={18} strokeWidth={1.6} />
              </button>
            </div>
            <nav className="ml-drawer-nav" aria-label="Mobile navigation">
              <a href="#portals" className="ml-drawer-link" onClick={(e) => handleAnchorClick(e, '#portals')}>Three Desks</a>
              <a href="#film" className="ml-drawer-link" onClick={(e) => handleAnchorClick(e, '#film')}>Film</a>
              <a href="#workflows" className="ml-drawer-link" onClick={(e) => handleAnchorClick(e, '#workflows')}>Workflows</a>
              <a href="#faq" className="ml-drawer-link" onClick={(e) => handleAnchorClick(e, '#faq')}>FAQ</a>
            </nav>
            <div className="ml-drawer-actions">
              <Link to="/signup" className="ml-btn ml-btn--ghost-light">
                Create account
              </Link>
              <Link to="/login" className="ml-btn ml-btn--dark">
                Open workspace
              </Link>
            </div>
          </div>
        </>
      )}

      {/* Main editorial landing flow — stays cleanly at y=0 behind the intro curtain */}
      <div className="ml-push-surface">
        <main id="top">
          {/* 1. Opening Hero — Full 100dvh Viewport Sheet (Layer 1) */}
          <section className="ml-band--paper ml-hero ml-layer ml-layer--clip ml-layer-1" data-layered="true">
            <div className="ml-layer-inner ml-hero-inner">
              <div className="ml-container">
                <div className="ml-grid ml-hero-top">
                  <div className="ml-hero-aside ml-hero-fade">
                    <p className="ml-hero-lead">
                      One academic portal uniting daily student focus, faculty mentoring, and dean oversight across attendance, advising notes, and Form 4B approvals.
                    </p>
                    <div className="ml-hero-ctas">
                      <Link to="/login" className="ml-btn ml-btn--dark">
                        Open workspace
                        <ArrowRight size={15} strokeWidth={1.6} />
                      </Link>
                      <button type="button" className="ml-uline-double" onClick={openLightbox}>
                        Watch 1:20 film
                      </button>
                    </div>
                  </div>

                  <div className="ml-hero-title-wrap">
                    <h1 ref={heroTitleRef} className="ml-hero-title">
                      Academic advising, kept in one quiet place
                    </h1>
                  </div>
                </div>
              </div>

              {/* Better Off full-bleed WELCOME marquee + interactive Eye-Tracker Bot */}
              <WelcomeMarquee />
            </div>
            <div className="ml-layer-veil" aria-hidden="true" />
          </section>

          {/* 2. One Ledger, Three Desks — Interactive Full-Bleed Headline (Layer 2) */}
          <section
            className={`ml-band--white ml-ledger ml-layer ml-layer--clip ml-layer--sheet ml-layer-2${activeLedger ? ' has-bleed' : ''}`}
            data-layered="true"
            onClick={(e) => {
              if (!e.target.closest('.ml-ledger-trigger') && lockedLedgerId) {
                setLockedLedgerId(null);
              }
            }}
          >
            {/* Full-bleed background snapshots that dissolve smoothly across the entire section */}
            <div className="ml-ledger-bleed" aria-hidden="true">
              {LEDGER_HOTSPOTS.map((item) => (
                <img
                  key={item.id}
                  src={item.src}
                  alt=""
                  className={`ml-ledger-bleed-img${activeLedgerId === item.id ? ' is-active' : ''}`}
                  width="1920"
                  height="1080"
                />
              ))}
              <div className="ml-ledger-bleed-scrim" />
            </div>

            <div className="ml-layer-inner ml-ledger-inner">
              <div className="ml-container ml-ledger-container">
                <div className="ml-ledger-center">
                  <h2 className="ml-ledger-statement">
                    Every{' '}
                    <button
                      type="button"
                      className={`ml-ledger-trigger${activeLedgerId === 'attendance' ? ' is-active' : ''}${lockedLedgerId === 'attendance' ? ' is-locked' : ''}`}
                      aria-pressed={lockedLedgerId === 'attendance'}
                      onMouseEnter={() => setHoveredLedgerId('attendance')}
                      onMouseLeave={() => setHoveredLedgerId(null)}
                      onFocus={() => setHoveredLedgerId('attendance')}
                      onBlur={() => setHoveredLedgerId(null)}
                      onClick={() =>
                        setLockedLedgerId((prev) => (prev === 'attendance' ? null : 'attendance'))
                      }
                    >
                      attendance log
                    </button>
                    ,{' '}
                    <button
                      type="button"
                      className={`ml-ledger-trigger${activeLedgerId === 'advising' ? ' is-active' : ''}${lockedLedgerId === 'advising' ? ' is-locked' : ''}`}
                      aria-pressed={lockedLedgerId === 'advising'}
                      onMouseEnter={() => setHoveredLedgerId('advising')}
                      onMouseLeave={() => setHoveredLedgerId(null)}
                      onFocus={() => setHoveredLedgerId('advising')}
                      onBlur={() => setHoveredLedgerId(null)}
                      onClick={() =>
                        setLockedLedgerId((prev) => (prev === 'advising' ? null : 'advising'))
                      }
                    >
                      advising note
                    </button>
                    , and{' '}
                    <button
                      type="button"
                      className={`ml-ledger-trigger${activeLedgerId === 'condonation' ? ' is-active' : ''}${lockedLedgerId === 'condonation' ? ' is-locked' : ''}`}
                      aria-pressed={lockedLedgerId === 'condonation'}
                      onMouseEnter={() => setHoveredLedgerId('condonation')}
                      onMouseLeave={() => setHoveredLedgerId(null)}
                      onFocus={() => setHoveredLedgerId('condonation')}
                      onBlur={() => setHoveredLedgerId(null)}
                      onClick={() =>
                        setLockedLedgerId((prev) => (prev === 'condonation' ? null : 'condonation'))
                      }
                    >
                      condonation seal
                    </button>{' '}
                    updates across all three views at once.
                  </h2>

                  <div className="ml-ledger-detail" aria-live="polite">
                    {activeLedger && (
                      <div key={activeLedger.id} className="ml-ledger-detail-card">
                        <div className="ml-ledger-mask">
                          <span className="ml-ledger-detail-eyebrow ml-ledger-rise ml-ledger-rise-1">
                            {activeLedger.eyebrow}
                          </span>
                        </div>
                        <div className="ml-ledger-mask">
                          <h3 className="ml-ledger-detail-title ml-ledger-rise ml-ledger-rise-2">
                            {activeLedger.subheading}
                          </h3>
                        </div>
                        <div className="ml-ledger-mask">
                          <p className="ml-ledger-detail-body ml-ledger-rise ml-ledger-rise-3">
                            {activeLedger.sentence}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="ml-layer-veil" aria-hidden="true" />
          </section>

          {/* 3. Pinned Stacked Folio Deck — Student · Mentor · Dean (Layer 3) */}
          <section
            className="ml-band--charcoal ml-folio ml-layer ml-layer--sheet ml-layer-3"
            id="portals"
            ref={folioWrapRef}
          >
            <div className="ml-folio-stage" ref={folioStageRef}>
              {PORTAL_DATA.map((portal, idx) => {
                const selectedId = folioSubviews[portal.id] || portal.subviews[0].id;
                const activeSv =
                  portal.subviews.find((sv) => sv.id === selectedId) || portal.subviews[0];

                return (
                  <article
                    key={portal.id}
                    className={`ml-folio-sheet ml-folio-sheet--${idx + 1}`}
                    aria-label={`${portal.label} Desk`}
                  >
                    <div className="ml-folio-sheet-inner">
                      <div className="ml-container ml-folio-container">
                        <div className="ml-grid ml-folio-grid">
                          <div className="ml-folio-copy">
                            <span className="ml-folio-eyebrow">{portal.deskTag}</span>
                            <h2 className="ml-folio-title">{portal.label}.</h2>

                            <div className="ml-folio-feature-copy" key={activeSv.id}>
                              <div className="ml-ledger-mask">
                                <h3 className="ml-folio-subhead ml-ledger-rise ml-ledger-rise-1">
                                  {activeSv.subheading}
                                </h3>
                              </div>
                              <div className="ml-ledger-mask">
                                <p className="ml-folio-statement ml-ledger-rise ml-ledger-rise-2">
                                  {activeSv.sentence}
                                </p>
                              </div>
                            </div>

                            <div className="ml-folio-views" role="group" aria-label={`${portal.label} views`}>
                              {portal.subviews.map((sv) => (
                                <button
                                  key={sv.id}
                                  type="button"
                                  className={`ml-folio-view-btn${sv.id === activeSv.id ? ' is-active' : ''}`}
                                  aria-pressed={sv.id === activeSv.id}
                                  onClick={() => handleSelectFolioSubview(portal.id, sv.id)}
                                >
                                  {sv.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="ml-folio-media">
                            <div className="ml-folio-frame">
                              <img
                                key={activeSv.src}
                                src={activeSv.src}
                                alt={activeSv.alt}
                                className="ml-folio-img"
                                width="1920"
                                height="1080"
                                loading="lazy"
                                decoding="async"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="ml-folio-sheet-veil" aria-hidden="true" />
                  </article>
                );
              })}

              {/* Quiet right-edge index rail for direct jumping */}
              <nav className="ml-folio-rail" aria-label="Jump to desk">
                <div className="ml-folio-rail-track" aria-hidden="true">
                  <span className="ml-folio-rail-fill" />
                </div>
                <div className="ml-folio-rail-items">
                  {PORTAL_DATA.map((portal, idx) => (
                    <button
                      key={portal.id}
                      type="button"
                      className={`ml-folio-rail-btn${activeFolioIdx === idx ? ' is-active' : ''}`}
                      aria-current={activeFolioIdx === idx ? 'step' : undefined}
                      onClick={() => handleJumpToFolio(idx)}
                    >
                      <span className="ml-folio-rail-num">{portal.num}</span>
                      <span className="ml-folio-rail-label">{portal.label}</span>
                    </button>
                  ))}
                </div>
              </nav>
            </div>
          </section>

          {/* 4. Scroll-Expanding 80-Second Film — Layer 4 */}
          <section className="ml-band--cinema ml-film ml-layer ml-layer--clip ml-layer--sheet ml-layer-4" id="film" data-layered="true">
            <div className="ml-layer-inner">
              <div className="ml-container">
                <div className="ml-meta-row">
                  <span className="ml-meta-label">
                    <span className="ml-meta-dot" aria-hidden="true" />
                    Product film
                  </span>
                  <span className="ml-meta-index">(Menty — 01)</span>
                  <span className="ml-meta-right">1:20 · 1920×1080</span>
                </div>

                <div className="ml-grid ml-film-head">
                  <h2 className="ml-film-title ml-split-heading">
                    Eighty seconds through the working interface
                  </h2>
                  <p className="ml-film-sub ml-scroll-reveal">
                    Recorded directly from live screens across the Student, Mentor, and Dean desks—no rendered mockups.
                  </p>
                </div>

                <div className="ml-film-frame-outer" ref={filmOuterRef}>
                  <div className="ml-film-frame">
                    <video
                      ref={filmVideoRef}
                      className="ml-film-video"
                      src="/landing/menty-film.mp4"
                      poster="/landing/screens/02-student-overview-dark.png"
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      aria-label="Menty 80-second walkthrough film preview"
                    />
                    <button
                      type="button"
                      className="ml-film-play-overlay"
                      aria-label="Watch the 80-second film with sound in fullscreen"
                      onClick={openLightbox}
                    >
                      <span className="ml-film-play-pill">
                        <Play size={14} strokeWidth={2} fill="currentColor" />
                        Watch with sound
                      </span>
                    </button>
                  </div>
                </div>

                <div className="ml-film-bar">
                  <span className="ml-film-meta">
                    Walkthrough film · 1:20 · Live interface capture · Tactile audio mix
                  </span>
                  <button type="button" className="ml-uline-double" onClick={openLightbox}>
                    Open full screen
                  </button>
                </div>
              </div>
            </div>
            <div className="ml-layer-veil" aria-hidden="true" />
          </section>

          {/* 5. Five Core Workflows Hover-Takeover Index — Layer 5 (preserves position: sticky) */}
          <section className="ml-band--paper ml-workflows ml-layer ml-layer--sticky ml-layer--sheet ml-layer-5" id="workflows">
            <div className="ml-container">
              <div className="ml-meta-row">
                <span className="ml-meta-label">
                  <span className="ml-meta-dot" aria-hidden="true" />
                  Core workflows
                </span>
                <span className="ml-meta-index">(Menty — 02)</span>
                <span className="ml-meta-right">01 — 05</span>
              </div>

              <div className="ml-grid">
                <h2 className="ml-workflows-head ml-split-heading">
                  Built around the five tasks staff and students repeat every week
                </h2>
              </div>

              <div className="ml-grid ml-wf-layout">
                <div className="ml-wf-list" role="list">
                  {WORKFLOW_ITEMS.map((item, idx) => {
                    const isActive = idx === activeWorkflowIdx;
                    return (
                      <div key={item.id} role="listitem">
                        <button
                          type="button"
                          className={`ml-wf-row${isActive ? ' is-active' : ''}`}
                          aria-pressed={isActive}
                          onMouseEnter={() => setActiveWorkflowIdx(idx)}
                          onFocus={() => setActiveWorkflowIdx(idx)}
                          onClick={() => setActiveWorkflowIdx(idx)}
                        >
                          <span className="ml-wf-num">{item.num}</span>
                          <span className="ml-wf-copy">
                            <span className="ml-wf-title">{item.title}</span>
                            <span className="ml-wf-desc">{item.description}</span>
                          </span>
                          <span className="ml-wf-role">{item.role}</span>
                        </button>
                        {isActive && (
                          <div className="ml-wf-mobile-preview">
                            <img src={item.src} alt={item.alt} width="1920" height="1080" loading="lazy" decoding="async" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="ml-wf-stage-col">
                  <div className="ml-wf-stage">
                    {WORKFLOW_ITEMS.map((item, idx) => (
                      <img
                        key={item.id}
                        src={item.src}
                        alt={item.alt}
                        className={`ml-wf-stage-img${idx === activeWorkflowIdx ? ' is-visible' : ''}`}
                        width="1920"
                        height="1080"
                        loading="lazy"
                        decoding="async"
                      />
                    ))}
                  </div>
                  <div className="ml-wf-stage-caption">
                    <span>
                      {WORKFLOW_ITEMS[activeWorkflowIdx].num} — {WORKFLOW_ITEMS[activeWorkflowIdx].title}
                    </span>
                    <span>{WORKFLOW_ITEMS[activeWorkflowIdx].role}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 6. Architecture & Pilot Readiness Ledger — Layer 6 (preserves position: sticky) */}
          <section className="ml-band--white ml-arch ml-layer ml-layer--sticky ml-layer--sheet ml-layer-6">
            <div className="ml-container">
              <div className="ml-meta-row">
                <span className="ml-meta-label">
                  <span className="ml-meta-dot" aria-hidden="true" />
                  System ledger
                </span>
                <span className="ml-meta-index">(Menty — 03)</span>
                <span className="ml-meta-right">Pilot & campus readiness</span>
              </div>

              <div className="ml-grid">
                <div className="ml-arch-aside">
                  <h2 className="ml-arch-title ml-split-heading">
                    Built for a department pilot, structured for an entire campus
                  </h2>
                  <p className="ml-arch-note ml-scroll-reveal">
                    Every interface sits on top of role-checked API routes, indexed university bylaws, and keyboard-accessible controls.
                  </p>
                </div>

                <div className="ml-arch-grid ml-scroll-reveal">
                  {ARCHITECTURE_ITEMS.map((cell) => (
                    <article key={cell.idx} className="ml-arch-cell">
                      <span className="ml-arch-idx">({cell.idx})</span>
                      <h3 className="ml-arch-heading">{cell.title}</h3>
                      <p className="ml-arch-body">{cell.body}</p>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 7. Daylight / Charcoal Split Comparison — Full 0%–100% with Sun & Moon Avatars */}
          <section className="ml-band--stone ml-compare ml-layer ml-layer--clip ml-layer--sheet ml-layer-7" data-layered="true">
            <div className="ml-layer-inner">
              <div className="ml-container">
                <div className="ml-meta-row">
                  <span className="ml-meta-label">
                    <span className="ml-meta-dot" aria-hidden="true" />
                    Surface parity
                  </span>
                  <span className="ml-meta-index">(Menty — 04)</span>
                  <span className="ml-meta-right">Paper & Charcoal</span>
                </div>

                <div className="ml-grid ml-compare-head">
                  <h2 className="ml-compare-title ml-split-heading">
                    Drag across daylight paper and evening charcoal
                  </h2>
                  <p className="ml-compare-desc ml-scroll-reveal">
                    Both themes come from the same archival palette—warm stone for bright lecture halls, low-glare charcoal for late study hours.
                  </p>
                </div>

                <div
                  className="ml-compare-stage"
                  style={{ '--ml-split': `${splitPct}%` }}
                >
                  <img
                    src="/landing/screens/02-student-overview-dark.png"
                    alt="Menty Student Overview in warm charcoal dark mode"
                    className="ml-compare-img"
                    width="1920"
                    height="1080"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="ml-compare-overlay">
                    <img
                      src="/landing/screens/07-student-overview-light.png"
                      alt="Menty Student Overview in archival stone paper light mode"
                      className="ml-compare-img"
                      width="1920"
                      height="1080"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={splitPct}
                    onChange={(e) => setSplitPct(Number(e.target.value))}
                    className="ml-compare-range"
                    aria-label="Compare archival paper and warm charcoal themes"
                  />
                  <div className="ml-compare-divider" aria-hidden="true">
                    <span className="ml-compare-handle">
                      <span
                        className={`ml-compare-orb ml-compare-orb--sun${splitPct >= 50 ? ' is-emphasized' : ' is-muted'}`}
                      />
                      <span
                        className={`ml-compare-orb ml-compare-orb--moon${splitPct <= 50 ? ' is-emphasized' : ' is-muted'}`}
                      />
                    </span>
                  </div>
                </div>

                <div className="ml-compare-labels">
                  <span>Archival paper (#F7F5F0)</span>
                  <span className="ml-mono">{splitPct}%</span>
                  <span>Warm charcoal (#171717)</span>
                </div>
              </div>
            </div>
            <div className="ml-layer-veil" aria-hidden="true" />
          </section>

          {/* 8. Practical FAQ Accordion — Layer 8 */}
          <section className="ml-band--white ml-faq ml-layer ml-layer--clip ml-layer--sheet ml-layer-8" id="faq" data-layered="true">
            <div className="ml-layer-inner">
              <div className="ml-container">
                <div className="ml-meta-row">
                  <span className="ml-meta-label">
                    <span className="ml-meta-dot" aria-hidden="true" />
                    Frequently asked
                  </span>
                  <span className="ml-meta-index">(Menty — 05)</span>
                  <span className="ml-meta-right">6 answers</span>
                </div>

                <div className="ml-grid">
                  <div className="ml-faq-aside">
                    <h2 className="ml-faq-title ml-split-heading">Questions</h2>
                    <p className="ml-faq-note">
                      Practical details on how Menty handles roles, bylaws, Form 4B workflows, and department pilots.
                    </p>
                  </div>

                  <div className="ml-faq-list">
                    {FAQ_ITEMS.map((item, idx) => {
                      const isOpen = openFaqIdx === idx;
                      const panelId = `ml-faq-panel-${idx}`;
                      return (
                        <div key={item.q} className="ml-faq-item">
                          <h3 className="ml-faq-q-heading">
                            <button
                              type="button"
                              className="ml-faq-trigger"
                              aria-expanded={isOpen}
                              aria-controls={panelId}
                              onClick={() => handleToggleFaq(idx)}
                            >
                              <span>{item.q}</span>
                              <Plus size={18} strokeWidth={1.6} className="ml-faq-icon" aria-hidden="true" />
                            </button>
                          </h3>
                          <div id={panelId} className={`ml-faq-panel${isOpen ? ' is-open' : ''}`}>
                            <div className="ml-faq-panel-inner">
                              <p className="ml-faq-answer">{item.a}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
            <div className="ml-layer-veil" aria-hidden="true" />
          </section>
        </main>

        {/* Monumental Dark Footer — Layer 9 */}
        <footer className="ml-band--charcoal ml-footer ml-layer ml-layer--sheet ml-layer-9">
          <div className="ml-container">
            <div className="ml-grid ml-footer-cta-row">
              <div className="ml-footer-cta-copy">
                <h2 className="ml-footer-cta-title ml-split-heading">
                  Walk through all three desks
                </h2>
              </div>
              <div className="ml-footer-cta-actions">
                <Link to="/login" className="ml-uline-double">
                  Open live workspace
                  <ArrowUpRight size={16} strokeWidth={1.6} />
                </Link>
                <Link to="/signup" className="ml-btn ml-btn--ghost-dark">
                  Create account
                </Link>
              </div>
            </div>

            <div className="ml-grid ml-footer-cols">
              <div className="ml-footer-col-1">
                <h3 className="ml-footer-heading">Portals</h3>
                <ul className="ml-footer-list">
                  <li><Link to="/login" className="ml-footer-link">Student workspace</Link></li>
                  <li><Link to="/login" className="ml-footer-link">Mentor workspace</Link></li>
                  <li><Link to="/login" className="ml-footer-link">Dean workspace</Link></li>
                </ul>
              </div>

              <div className="ml-footer-col-2">
                <h3 className="ml-footer-heading">On this page</h3>
                <ul className="ml-footer-list">
                  <li><a href="#portals" className="ml-footer-link" onClick={(e) => handleAnchorClick(e, '#portals')}>Three Desks</a></li>
                  <li><a href="#film" className="ml-footer-link" onClick={(e) => handleAnchorClick(e, '#film')}>Product Film</a></li>
                  <li><a href="#workflows" className="ml-footer-link" onClick={(e) => handleAnchorClick(e, '#workflows')}>Core Workflows</a></li>
                  <li><a href="#faq" className="ml-footer-link" onClick={(e) => handleAnchorClick(e, '#faq')}>FAQ</a></li>
                </ul>
              </div>

              <div className="ml-footer-col-3">
                <h3 className="ml-footer-heading">System</h3>
                <ul className="ml-footer-list">
                  <li className="ml-footer-text">Menty Co-Pilot</li>
                  <li className="ml-footer-text">Regulation Vault</li>
                  <li className="ml-footer-text">Form 4B Digital Seals</li>
                </ul>
              </div>

              <div className="ml-footer-col-top">
                <button
                  type="button"
                  className="ml-back-top"
                  onClick={(e) => handleAnchorClick(e, '#top')}
                >
                  Back to top
                  <ArrowUp size={13} strokeWidth={1.6} />
                </button>
                {!prefersReduced && (
                  <button
                    type="button"
                    className="ml-back-top"
                    onClick={handleReplayIntro}
                  >
                    Replay intro
                  </button>
                )}
              </div>
            </div>

            <div className="ml-footer-wordmark-wrap" aria-hidden="true">
              <span className="ml-footer-wordmark">Menty</span>
            </div>

            <div className="ml-footer-bottom">
              <span>Menty Academic Portal · Student · Mentor · Dean</span>
              <span>IST (India Standard Time)</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Fullscreen Video Lightbox Modal */}
      {lightboxOpen && (
        <div
          ref={lightboxRef}
          className="ml-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Menty 80-second walkthrough film"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          <button
            ref={lightboxCloseRef}
            type="button"
            className="ml-lightbox-close"
            aria-label="Close video player"
            onClick={closeLightbox}
          >
            <X size={20} strokeWidth={1.6} />
          </button>
          <video
            className="ml-lightbox-video"
            src="/landing/menty-film.mp4"
            poster="/landing/screens/02-student-overview-dark.png"
            controls
            autoPlay
            playsInline
          />
        </div>
      )}
    </div>
  );
}
