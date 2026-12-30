import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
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
import MentyEyeCompanion from '../components/landing/MentyEyeCompanion.jsx';
import './landing-page.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

const CASE_TIMELINE_STEPS = [
  {
    idx: '01',
    role: 'Student',
    time: 'Mon · 09:15 IST',
    actor: 'Meera Nair · 22BCA041',
    summary: 'Attendance drops to 62% — maps a 6-class recovery in Remediation Workbench.',
    src: '/landing/screens/04-student-academics-dark.png',
    alt: 'Menty Student Academics showing Meera Nair at 62% and Remediation Workbench'
  },
  {
    idx: '02',
    role: 'Mentor',
    time: 'Tue · 11:00 IST',
    actor: 'Prof. Arjun Kumar',
    summary: 'Spots Meera at the top of Cohort Directory, schedules a 1-on-1, and logs an advising note.',
    src: '/landing/screens/10-mentor-cohort-directory.png',
    alt: 'Menty Mentor Cohort Directory with Meera Nair flagged at 62% and advising note'
  },
  {
    idx: '03',
    role: 'Dean',
    time: 'Wed · 14:30 IST',
    actor: 'Dr. Sarah Jenkins',
    summary: 'Reviews the verified medical dossier and applies the Form 4B digital seal in one click.',
    src: '/landing/screens/15-dean-activity-seals-dark.png',
    alt: 'Menty Dean Activity Feed and Form 4B Digital Seal Endorsement queue with Meera Nair'
  }
];

const LEDGER_HOTSPOTS = [
  {
    id: 'attendance',
    phrase: 'attendance log',
    eyebrow: 'Act 01 · Student Academics',
    subheading: 'Live subject standing, never a week behind',
    sentence:
      'Every lecture, lab session, and 75% eligibility threshold updates in real time—so shortfalls surface early on both the student desk and mentor radar.',
    src: '/landing/screens/04-student-academics-dark.png',
    alt: 'Menty Student Academics live course attendance log'
  },
  {
    id: 'advising',
    phrase: 'advising note',
    eyebrow: 'Act 02 · Mentor Cohort Directory',
    subheading: 'One continuous thread from 1-on-1s to follow-ups',
    sentence:
      'Meeting summaries, cohort triage flags, and policy context stay attached to the student record instead of disappearing into scattered spreadsheets.',
    src: '/landing/screens/10-mentor-cohort-directory.png',
    alt: 'Menty Mentor Cohort Directory and student advising notes'
  },
  {
    id: 'condonation',
    phrase: 'condonation seal',
    eyebrow: 'Act 03 · Dean Form 4B Endorsement',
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
    deskTag: 'Act 01 · Mon 09:15 IST · Student Desk',
    subviews: [
      {
        id: 'student-overview',
        label: 'Overview',
        subheading: 'Meera opens one calm desk for today’s standing and focus',
        sentence:
          'Her live 62% alert, IST clock, primary Forest Focus workspace, and course breakdown chart stay front and center while optional widgets rest in the drawer.',
        src: '/landing/screens/02-student-overview-dark.png',
        alt: 'Menty Student Overview showing clock, Forest Focus workspace, and course breakdown chart in warm charcoal mode'
      },
      {
        id: 'student-academics',
        label: 'Academics',
        subheading: 'Simulates recovery before internals lock',
        sentence:
          'Inside My Academics, she inspects every enrolled subject and slides the Remediation Workbench to see exactly how many consecutive classes restore 75% eligibility.',
        src: '/landing/screens/04-student-academics-dark.png',
        alt: 'Menty Student My Academics page with Remediation Workbench in dark mode'
      },
      {
        id: 'student-campus',
        label: 'Campus Sphere',
        subheading: 'Clubs, hackathons, and campus moments in 3D',
        sentence:
          'Outside coursework, students spin through an interactive 3D sphere of student-captured photography and upcoming campus events.',
        src: '/landing/screens/08-campus-life-sphere.png',
        alt: 'Menty Campus Life view featuring the interactive 3D photo sphere and events'
      }
    ]
  },
  {
    id: 'mentor',
    num: '02',
    label: 'Mentor',
    deskTag: 'Act 02 · Tue 11:00 IST · Mentor Desk',
    subviews: [
      {
        id: 'mentor-overview',
        label: 'Overview',
        subheading: 'Prof. Arjun sees who needs a check-in today',
        sentence:
          'Upcoming 1-on-1 meetings and recent mentee activity sit side by side at equal height so attendance drops turn into scheduled conversations the same morning.',
        src: '/landing/screens/09-mentor-overview.png',
        alt: 'Menty Mentor Dashboard showing equal-height Upcoming Meetings and Recent Activity cards'
      },
      {
        id: 'mentor-cohort',
        label: 'Cohort Directory',
        subheading: 'Meera surfaces first—sorted by lowest attendance',
        sentence:
          'Prefix-first roster search and a split-pane dossier show attendance margin, availability, and mentoring notes without chasing a single spreadsheet.',
        src: '/landing/screens/10-mentor-cohort-directory.png',
        alt: 'Menty Mentor Cohort Directory with student list, avatars, and profile inspection pane'
      },
      {
        id: 'mentor-insights',
        label: 'Insights',
        subheading: 'Subject-level cohort telemetry at a glance',
        sentence:
          'Compare attendance across all nine courses, spot lab shortfalls early, and export advising transcripts ahead of internal exams.',
        src: '/landing/screens/11-mentor-insights.png',
        alt: 'Menty Mentor Insights view with cohort telemetry and subject comparison charts'
      }
    ]
  },
  {
    id: 'dean',
    num: '03',
    label: 'Dean',
    deskTag: 'Act 03 · Wed 14:30 IST · Dean Desk',
    subviews: [
      {
        id: 'dean-overview',
        label: 'Overview',
        subheading: 'Dr. Jenkins monitors every school from one ledger',
        sentence:
          'Executive KPIs sit directly above the live School & Cohort Breakdown—showing attendance standing, faculty coverage, and below-75% cases across all four departments.',
        src: '/landing/screens/12-dean-overview.png',
        alt: 'Menty Dean Dashboard showing institutional KPIs and School and Cohort Breakdown'
      },
      {
        id: 'dean-analytics',
        label: 'Analytics',
        subheading: 'Trajectories, school distribution, and risk in one view',
        sentence:
          'Inspect weekly attendance velocity against the 75% statutory bar alongside the Cohort Distribution treemap and mentorship throughput.',
        src: '/landing/screens/14-dean-performance-analytics.png',
        alt: 'Menty Dean Performance Analytics full view with charts and treemap'
      },
      {
        id: 'dean-seals',
        label: 'Form 4B Seals',
        subheading: 'Meera’s petition arrives verified and ready to seal',
        sentence:
          'Attendance math, shortfall percentage, and mentor context sit beside the live institutional activity feed—ready for one-click digital endorsement.',
        src: '/landing/screens/15-dean-activity-seals-dark.png',
        alt: 'Menty Dean Activity Feed and Form 4B Digital Seal Endorsement queue in dark mode'
      }
    ]
  }
];

const ARCHITECTURE_ITEMS = [
  {
    idx: '01',
    title: 'Stateless API & horizontal scale',
    body: 'Multiple server instances run behind a load balancer without sticky session state.'
  },
  {
    idx: '02',
    title: 'Role-scoped access control',
    body: 'Students, faculty mentors, and deans receive strictly scoped API responses and protected routes.'
  },
  {
    idx: '03',
    title: 'Regulation Vault & Menty Co-Pilot',
    body: 'Answers bylaw, condonation, and hall-ticket questions against indexed institutional policy text.'
  },
  {
    idx: '04',
    title: 'Dual-surface paper & charcoal',
    body: 'Full archival stone paper (#F7F5F0) and warm charcoal (#171717) parity synced from one controller.'
  },
  {
    idx: '05',
    title: 'Global Spotlight search (Ctrl K)',
    body: 'Jump to pages, students, departments, or Menty Co-Pilot directly from the topbar on any desk.'
  },
  {
    idx: '06',
    title: 'Exportable dossiers & CSV telemetry',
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
    a: 'Students submit condonation requests from Student Services. Mentors review attendance context, and the Dean sees pending dossiers inside Activity Feed & Form 4B Seals with one-click digital endorsement.'
  },
  {
    q: 'Can students customize their overview workspace?',
    a: 'Yes. The Student Overview keeps the scenic background, clock, Forest Focus workspace, and course breakdown chart primary, while optional widgets stay neatly tucked inside the draggable widget drawer.'
  },
  {
    q: 'Does it work cleanly on phones and slower campus networks?',
    a: 'Yes. Interfaces adapt down to 390px mobile widths with zero horizontal overflow. Routes and media are code-split so dashboards load only the modules each role needs.'
  }
];

function MentyMarkSvg({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d={MENTY_SERIF_M_PATH} fill="currentColor" />
    </svg>
  );
}

/* User's own calligraphic "menty" signature used as a quiet colophon mark in the footer */
function MentyColophonSignature() {
  return (
    <svg
      viewBox="0 0 610 340"
      className="ml-colophon-sig"
      role="img"
      aria-label="Menty handwritten mark"
    >
      <g fill="none" stroke="#d8ad60" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 98 186 C 99 156 101 132 104 118 C 110 107 138 106 149 124 C 154 132 155 144 156 154 C 160 129 175 106 196 107 C 213 108 219 128 218 156 C 217 173 221 186 234 185" />
        <path d="M 244 132 C 254 138 269 135 270 123 C 271 112 256 108 244 117 C 231 128 228 157 238 174 C 248 189 276 188 294 172" />
        <path d="M 294 172 C 296 149 298 130 301 116 C 308 105 339 102 355 119 C 367 132 365 159 370 176 C 373 185 381 189 390 186" />
        <path d="M 408 104 C 405 129 404 154 410 174 C 414 186 432 190 451 177" />
        <path d="M 380 144 C 383 130 400 126 422 126 C 438 126 452 125 462 122" />
        <path d="M 476 113 C 474 134 479 156 493 166 C 507 176 525 168 534 148" />
        <path d="M 535 110 C 538 144 541 182 542 208 C 542 215 536 219 526 219 C 446 219 322 218 258 228 C 204 237 169 258 172 283 C 175 304 205 314 231 304 C 254 295 256 266 236 252 C 213 237 156 238 118 257 C 95 268 80 282 68 296" />
      </g>
    </svg>
  );
}

function useLiveIstTime() {
  const [timeStr, setTimeStr] = useState('');
  useEffect(() => {
    const format = () => {
      try {
        return new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }).format(new Date());
      } catch {
        return '--:--:--';
      }
    };
    setTimeStr(format());
    const id = setInterval(() => setTimeStr(format()), 1000);
    return () => clearInterval(id);
  }, []);
  return timeStr;
}

export default function LandingPage() {
  const pageRef = useRef(null);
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

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const istTime = useLiveIstTime();
  const [navTheme, setNavTheme] = useState('light');
  const [navScrolled, setNavScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [hoveredLedgerId, setHoveredLedgerId] = useState(null);
  const [lockedLedgerId, setLockedLedgerId] = useState(null);
  const [activeFolioIdx, setActiveFolioIdx] = useState(0);
  const [folioSubviews, setFolioSubviews] = useState({
    student: 'student-overview',
    mentor: 'mentor-overview',
    dean: 'dean-overview'
  });
  const [splitPct, setSplitPct] = useState(50);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const activeCase = CASE_TIMELINE_STEPS[activeCaseIdx] || CASE_TIMELINE_STEPS[0];
  const activeLedgerId = lockedLedgerId || hoveredLedgerId;
  const activeLedger = LEDGER_HOTSPOTS.find((item) => item.id === activeLedgerId) || null;

  // Esc unlocks a pinned interactive headline phrase
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && lockedLedgerId) setLockedLedgerId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lockedLedgerId]);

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
      lenisRef.current.scrollTo(el, { duration: 1.05 });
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

  // Lenis inertial smooth scroll + hero entrance + pinned folio deck + scroll reveals
  useEffect(() => {
    if (prefersReduced || !pageRef.current) return undefined;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.1,
      autoRaf: false
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    const updateNavAppearance = () => {
      setNavScrolled(window.scrollY > 24);
      const darkBands = pageRef.current?.querySelectorAll(
        '.ml-band--charcoal, .ml-band--cinema, .ml-ledger.has-bleed'
      );
      let overDark = false;
      darkBands?.forEach((band) => {
        const rect = band.getBoundingClientRect();
        if (rect.top <= 40 && rect.bottom >= 40) overDark = true;
      });
      setNavTheme(overDark ? 'dark' : 'light');
    };
    lenis.on('scroll', updateNavAppearance);
    updateNavAppearance();

    const splits = [];
    const ctx = gsap.context(() => {
      // Crisp immediate Hero entrance (no blocking preloader)
      if (heroTitleRef.current) {
        const heroSplit = new SplitText(heroTitleRef.current, {
          type: 'lines',
          mask: 'lines',
          linesClass: 'ml-line'
        });
        gsap.fromTo(
          heroSplit.lines,
          { yPercent: 100 },
          {
            yPercent: 0,
            duration: 1.05,
            stagger: 0.08,
            ease: 'power3.out',
            onComplete: () => heroSplit.revert()
          }
        );
      }

      gsap.fromTo(
        '.ml-hero-stagger',
        { y: 24, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.9,
          stagger: 0.08,
          delay: 0.14,
          ease: 'expo.out',
          clearProps: 'transform,opacity,visibility'
        }
      );

      // Responsive SplitText line reveals for below-the-fold headings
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
                duration: 1.1,
                stagger: 0.09,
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

      if (filmOuterRef.current) {
        gsap.fromTo(
          filmOuterRef.current,
          { scale: 0.92 },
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

      // Desktop-only Pinned Stacked Folio Deck (>= 1025px so tablets stack cleanly)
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

            const s0Inner = sheets[0].querySelector('.ml-folio-sheet-inner');
            const s0Veil = sheets[0].querySelector('.ml-folio-sheet-veil');
            folioTl.to(sheets[1], { yPercent: 0, ease: 'none', duration: 1 }, 0);
            if (s0Inner) folioTl.to(s0Inner, { scale: 0.94, y: -28, ease: 'none', duration: 1 }, 0);
            if (s0Veil) folioTl.to(s0Veil, { opacity: 0.48, ease: 'none', duration: 1 }, 0);

            const s1Inner = sheets[1].querySelector('.ml-folio-sheet-inner');
            const s1Veil = sheets[1].querySelector('.ml-folio-sheet-veil');
            folioTl.to(sheets[2], { yPercent: 0, ease: 'none', duration: 1 }, 1);
            if (s1Inner) folioTl.to(s1Inner, { scale: 0.94, y: -28, ease: 'none', duration: 1 }, 1);
            if (s1Veil) folioTl.to(s1Veil, { opacity: 0.48, ease: 'none', duration: 1 }, 1);
          }
        }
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

  // Sync adaptive nav polarity when Section 2 full-bleed dark snapshot toggles
  useEffect(() => {
    if (!pageRef.current) return;
    const darkBands = pageRef.current.querySelectorAll(
      '.ml-band--charcoal, .ml-band--cinema, .ml-ledger.has-bleed'
    );
    let overDark = false;
    darkBands.forEach((band) => {
      const rect = band.getBoundingClientRect();
      if (rect.top <= 40 && rect.bottom >= 40) overDark = true;
    });
    setNavTheme(overDark ? 'dark' : 'light');
  }, [activeLedger]);

  // Play walkthrough preview video only while scrolled into view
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

  // Focus trap + Escape for mobile menu or video lightbox
  useEffect(() => {
    if (!menuOpen && !lightboxOpen) {
      lenisRef.current?.start();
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
      lenisRef.current?.start();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, lightboxOpen]);

  return (
    <div className="ml-page" ref={pageRef}>
      {/* Persistent adaptive frosted header */}
      <header className={`ml-nav ml-nav--${navTheme}${navScrolled ? ' is-scrolled' : ''}`}>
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
            <a href="#case-record" className="ml-nav-link ml-uline" onClick={(e) => handleAnchorClick(e, '#case-record')}>The Record</a>
            <a href="#portals" className="ml-nav-link ml-uline" onClick={(e) => handleAnchorClick(e, '#portals')}>Three Desks</a>
            <a href="#film" className="ml-nav-link ml-uline" onClick={(e) => handleAnchorClick(e, '#film')}>Film</a>
            <a href="#surfaces" className="ml-nav-link ml-uline" onClick={(e) => handleAnchorClick(e, '#surfaces')}>Surfaces</a>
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
          <div className="ml-drawer-scrim" aria-hidden="true" onClick={closeMenu} />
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
              <a href="#case-record" className="ml-drawer-link" onClick={(e) => handleAnchorClick(e, '#case-record')}>The Record</a>
              <a href="#portals" className="ml-drawer-link" onClick={(e) => handleAnchorClick(e, '#portals')}>Three Desks</a>
              <a href="#film" className="ml-drawer-link" onClick={(e) => handleAnchorClick(e, '#film')}>Film</a>
              <a href="#surfaces" className="ml-drawer-link" onClick={(e) => handleAnchorClick(e, '#surfaces')}>Surfaces</a>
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

      <main id="top">
        {/* 1. Opening Case Cover — "One Case, Three Desks" (#F7F5F0) */}
        <section className="ml-band--paper ml-case-hero">
          <div className="ml-container ml-case-hero-inner">
            <div className="ml-case-hero-head">
              <div className="ml-case-kicker-row ml-hero-stagger">
                <span className="ml-case-kicker">
                  CASE 22BCA041 · MEERA NAIR · 62% → 75% EXAM ELIGIBILITY
                </span>
                <MentyEyeCompanion />
              </div>

              <h1 ref={heroTitleRef} className="ml-case-title">
                When a student drops below 75%, three desks move as one.
              </h1>

              <div className="ml-case-hero-subrow ml-hero-stagger">
                <p className="ml-case-lead">
                  Follow one real academic week through Menty—from a student’s attendance shortfall to her faculty mentor’s 1-on-1 check-in and the dean’s Form 4B digital seal.
                </p>
                <div className="ml-hero-ctas">
                  <Link to="/login" className="ml-btn ml-btn--dark">
                    Open live workspace
                    <ArrowRight size={15} strokeWidth={1.6} />
                  </Link>
                  <button type="button" className="ml-uline-double" onClick={openLightbox}>
                    Watch 1:20 film
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive 3-Act Case Preview right inside the opening screen */}
            <div className="ml-case-stage ml-hero-stagger">
              <div className="ml-case-steps" role="tablist" aria-label="Follow Meera’s case across three desks">
                {CASE_TIMELINE_STEPS.map((step, idx) => {
                  const isActive = idx === activeCaseIdx;
                  return (
                    <button
                      key={step.idx}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`ml-case-step${isActive ? ' is-active' : ''}`}
                      onClick={() => setActiveCaseIdx(idx)}
                    >
                      <span className="ml-case-step-top">
                        <span className="ml-case-step-num">{step.idx} · {step.role}</span>
                        <span className="ml-case-step-time">{step.time}</span>
                      </span>
                      <span className="ml-case-step-actor">{step.actor}</span>
                      <span className="ml-case-step-summary">{step.summary}</span>
                    </button>
                  );
                })}
              </div>

              <div className="ml-case-preview-frame">
                <img
                  key={activeCase.src}
                  src={activeCase.src}
                  alt={activeCase.alt}
                  className="ml-case-preview-img"
                  width="1920"
                  height="1080"
                  fetchPriority="high"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Interactive Full-Bleed Record Headline (#FDFCF9) */}
        <section
          id="case-record"
          className={`ml-band--white ml-ledger ml-layer ml-layer--clip ml-layer--sheet ml-layer-2${activeLedger ? ' has-bleed' : ''}`}
          onClick={(e) => {
            if (!e.target.closest('.ml-ledger-trigger') && lockedLedgerId) {
              setLockedLedgerId(null);
            }
          }}
        >
          <div className="ml-ledger-bleed" aria-hidden="true">
            {LEDGER_HOTSPOTS.map((item) => (
              <img
                key={item.id}
                src={item.src}
                alt=""
                className={`ml-ledger-bleed-img${activeLedgerId === item.id ? ' is-active' : ''}`}
                width="1920"
                height="1080"
                loading="lazy"
                decoding="async"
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
        </section>

        {/* 3. Pinned Stacked Folio Deck — The Three Acts of Meera's Case (#141413) */}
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

        {/* 4. 80-Second Live Walkthrough Film (#121212) */}
        <section className="ml-band--cinema ml-film ml-layer ml-layer--clip ml-layer--sheet ml-layer-4" id="film">
          <div className="ml-container">
            <div className="ml-grid ml-film-head">
              <div className="ml-film-title-col">
                <span className="ml-section-kicker ml-section-kicker--dark">
                  LIVE WALKTHROUGH · 1:20 · 1920×1080
                </span>
                <h2 className="ml-film-title ml-split-heading">
                  Eighty seconds through the working interface
                </h2>
              </div>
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
                Live interface capture · Student, Mentor &amp; Dean · Tactile audio mix
              </span>
              <button type="button" className="ml-uline-double" onClick={openLightbox}>
                Open full screen
              </button>
            </div>
          </div>
        </section>

        {/* 5. Daylight Paper & Evening Charcoal Surface Comparator (#EFECE6) */}
        <section className="ml-band--stone ml-compare ml-layer ml-layer--clip ml-layer--sheet ml-layer-5" id="surfaces">
          <div className="ml-container">
            <div className="ml-grid ml-compare-head">
              <div className="ml-compare-title-col">
                <span className="ml-section-kicker">DUAL-SURFACE PARITY</span>
                <h2 className="ml-compare-title ml-split-heading">
                  Drag across daylight paper and evening charcoal
                </h2>
              </div>
              <p className="ml-compare-desc ml-scroll-reveal">
                Both themes come from the same archival palette—warm stone for bright lecture halls, low-glare charcoal for late study hours.
              </p>
            </div>

            <div className="ml-compare-stage" style={{ '--ml-split': `${splitPct}%` }}>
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
        </section>

        {/* 6. System Readiness Ledger (#FDFCF9) */}
        <section className="ml-band--white ml-arch ml-layer ml-layer--sticky ml-layer--sheet ml-layer-6">
          <div className="ml-container">
            <div className="ml-grid">
              <div className="ml-arch-aside">
                <span className="ml-section-kicker">CAMPUS READINESS</span>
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
                    <span className="ml-arch-idx">{cell.idx}</span>
                    <h3 className="ml-arch-heading">{cell.title}</h3>
                    <p className="ml-arch-body">{cell.body}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 7. Practical FAQ Accordion (#F7F5F0) */}
        <section className="ml-band--paper ml-faq ml-layer ml-layer--clip ml-layer--sheet ml-layer-7" id="faq">
          <div className="ml-container">
            <div className="ml-grid">
              <div className="ml-faq-aside">
                <span className="ml-section-kicker">QUESTIONS</span>
                <h2 className="ml-faq-title ml-split-heading">How Menty fits your term</h2>
                <p className="ml-faq-note">
                  Practical details on role boundaries, bylaw grounding, Form 4B workflows, and department pilots.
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
        </section>
      </main>

      {/* Dignified Academic Colophon Footer — Live IST Clock + Engraved Handwritten Signature */}
      <footer className="ml-band--charcoal ml-footer ml-layer ml-layer--sheet ml-layer-8">
        <div className="ml-container">
          <div className="ml-grid ml-footer-cta-row">
            <div className="ml-footer-cta-copy">
              <span className="ml-section-kicker ml-section-kicker--dark">LIVE WORKSPACE</span>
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
              <h3 className="ml-footer-heading">Workspaces</h3>
              <ul className="ml-footer-list">
                <li><Link to="/login" className="ml-footer-link">Student desk</Link></li>
                <li><Link to="/login" className="ml-footer-link">Mentor desk</Link></li>
                <li><Link to="/login" className="ml-footer-link">Dean desk</Link></li>
              </ul>
            </div>

            <div className="ml-footer-col-2">
              <h3 className="ml-footer-heading">The Case</h3>
              <ul className="ml-footer-list">
                <li><a href="#case-record" className="ml-footer-link" onClick={(e) => handleAnchorClick(e, '#case-record')}>Shared Record</a></li>
                <li><a href="#portals" className="ml-footer-link" onClick={(e) => handleAnchorClick(e, '#portals')}>Three Desks</a></li>
                <li><a href="#film" className="ml-footer-link" onClick={(e) => handleAnchorClick(e, '#film')}>Walkthrough Film</a></li>
                <li><a href="#faq" className="ml-footer-link" onClick={(e) => handleAnchorClick(e, '#faq')}>Questions</a></li>
              </ul>
            </div>

            <div className="ml-footer-col-3">
              <h3 className="ml-footer-heading">Built-In Systems</h3>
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
            </div>
          </div>

          <div className="ml-colophon-bottom">
            <div className="ml-colophon-brand">
              <MentyColophonSignature />
              <span className="ml-colophon-meta">Menty Academic Portal · Student · Mentor · Dean</span>
            </div>
            <span className="ml-colophon-clock">
              IST {istTime || '--:--:--'} · Asia/Kolkata
            </span>
          </div>
        </div>
      </footer>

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
