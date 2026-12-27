'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import {
  Briefcase,
  Check,
  ChevronDown,
  FileText,
  KanbanSquare,
  Plus,
  Printer,
  Search,
  SlidersHorizontal,
  Trash2,
  AlertCircle,
  ArrowRight,
  Bookmark,
  Layers,
  Paperclip
} from 'lucide-react';
import { ChatComposerInput, ChatSendButton } from '@astryxdesign/core/Chat';
import './career-studio.css';
import './career-editorial.css';

gsap.registerPlugin(Flip);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function AnimatedNumber({ value, suffix = '' }) {
  const spanRef = useRef(null);
  const currentRef = useRef(value);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;
    if (prefersReducedMotion() || currentRef.current === value) {
      currentRef.current = value;
      el.textContent = `${Math.round(value)}${suffix}`;
      return;
    }
    const obj = { val: currentRef.current };
    const tween = gsap.to(obj, {
      val: value,
      duration: 0.42,
      ease: 'power3.out',
      onUpdate: () => {
        if (spanRef.current) {
          spanRef.current.textContent = `${Math.round(obj.val)}${suffix}`;
        }
      },
      onComplete: () => {
        currentRef.current = value;
      }
    });
    return () => {
      tween.kill();
      currentRef.current = obj.val;
    };
  }, [value, suffix]);

  return (
    <span ref={spanRef} className="cs-tabular">
      {Math.round(value)}
      {suffix}
    </span>
  );
}

const OPPORTUNITIES = [
  {
    id: 'apex-backend',
    role: 'Backend Engineering Intern',
    company: 'Apex Cloud Solutions',
    initials: 'AC',
    tone: 'mint',
    stipend: 'INR 35,000 / mo',
    location: 'Bengaluru · Hybrid',
    duration: '6 months · Fall 2026',
    deadline: 'Due in 5 days',
    urgency: 'urgent',
    team: 'Core Telemetry & APIs',
    summary:
      'Build low-latency FastAPI microservices, optimize PostgreSQL query paths, and ship real-time institutional observability pipelines alongside senior platform engineers.',
    requiredSkills: ['Python & FastAPI', 'SQL & Database Optimization', 'Web Technologies & REST', 'Docker & CI/CD'],
    defaultStage: 'saved'
  },
  {
    id: 'dist-systems-fellow',
    role: 'Research Fellow (Undergraduate)',
    company: 'Distributed Systems Lab',
    initials: 'DS',
    tone: 'coral',
    stipend: 'INR 20,000 / mo',
    location: 'Campus · Academic Block C',
    duration: '4 months · Fall 2026',
    deadline: 'Due in 12 days',
    urgency: 'soon',
    team: 'Fault-Tolerant Compute Group',
    summary:
      'Collaborate with faculty mentors on consensus protocol benchmarks, graph-based scheduling algorithms, and reproducible systems telemetry experiments.',
    requiredSkills: ['Data Structures & Algorithms', 'Python & FastAPI', 'Linux & Shell Scripting'],
    defaultStage: 'saved'
  },
  {
    id: 'kestrel-product-eng',
    role: 'Product Frontend Intern',
    company: 'Kestrel Design Systems',
    initials: 'KD',
    tone: 'amber',
    stipend: 'INR 30,000 / mo',
    location: 'Remote · India',
    duration: '3 months · Winter 2026',
    deadline: 'Due in 19 days',
    urgency: 'calm',
    team: 'Web Interfaces & Motion',
    summary:
      'Craft accessible React components, interactive data visualizations, and fluid spring-driven transitions across design tooling used by student engineering teams.',
    requiredSkills: ['Web Technologies & REST', 'React & TypeScript', 'Data Structures & Algorithms'],
    defaultStage: 'saved'
  },
  {
    id: 'nova-data-analyst',
    role: 'Analytics Engineering Intern',
    company: 'Nova Civic Labs',
    initials: 'NC',
    tone: 'mint',
    stipend: 'INR 24,000 / mo',
    location: 'Kochi · Hybrid',
    duration: '6 months · Spring 2027',
    deadline: 'Due in 26 days',
    urgency: 'calm',
    team: 'Urban Data Platform',
    summary:
      'Model clean relational datasets, write fast analytical SQL views, and partner with researchers to translate raw transit telemetry into readable reports.',
    requiredSkills: ['SQL & Database Optimization', 'Python & FastAPI', 'Data Visualization'],
    defaultStage: 'saved'
  }
];

const PIPELINE_STAGES = [
  { id: 'saved', label: 'Saved', color: '#848078' },
  { id: 'applied', label: 'Applied', color: '#c8c3ba' },
  { id: 'interview', label: 'Interview', color: '#c9a15a' },
  { id: 'offer', label: 'Offer', color: '#f3f1ec' }
];

const PROFICIENCY_TIERS = [
  { tag: 'Learning', level: '45%' },
  { tag: 'Intermediate', level: '68%' },
  { tag: 'Proficient', level: '80%' },
  { tag: 'Advanced', level: '92%' }
];

const DEFAULT_PROJECTS = [
  {
    id: 'proj-telemetry',
    title: 'Apex Telemetry Dashboard',
    description: 'Built responsive analytics interface with real-time statutory metrics and threshold alerts.'
  },
  {
    id: 'proj-scheduler',
    title: 'DBMS Campus Scheduler',
    description: 'Normalized relational schema with conflict-free slot detection across labs and lecture halls.'
  }
];

const TABS = [
  { id: 'opportunities', label: 'Opportunities', icon: Briefcase },
  { id: 'pipeline', label: 'Pipeline', icon: KanbanSquare },
  { id: 'resume', label: 'Resume Studio', icon: FileText },
  { id: 'skills', label: 'Skills', icon: Layers }
];

function getInitialCareerState() {
  if (typeof window !== 'undefined' && window.__mentyCareerState) {
    return window.__mentyCareerState;
  }
  return {
    studentId: 'default',
    student: {
      name: 'Meera Nair',
      email: 'meera.nair@university.edu',
      rollNo: '22BCA041',
      course: 'BCA · Semester 4',
      cgpa: '3.84',
      attendanceStatus: ''
    },
    skills: [
      { name: 'Python & FastAPI', level: '85%', tag: 'Advanced', category: 'Backend' },
      { name: 'SQL & Database Optimization', level: '78%', tag: 'Proficient', category: 'Data' },
      { name: 'Data Structures & Algorithms', level: '72%', tag: 'Intermediate', category: 'Core CS' },
      { name: 'Web Technologies & REST', level: '90%', tag: 'Advanced', category: 'Full-Stack' }
    ],
    opportunityApps: ['Backend Engineering Intern']
  };
}

function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function CareerServicesStudio() {
  const [hostEl, setHostEl] = useState(null);
  const [careerState, setCareerState] = useState(getInitialCareerState);
  const [activeTab, setActiveTab] = useState('opportunities');

  // Opportunities state
  const [searchQuery, setSearchQuery] = useState('');
  const [oppFilter, setOppFilter] = useState('all'); // 'all' | 'match' | 'applied' | 'saved'
  const [selectedOppId, setSelectedOppId] = useState(OPPORTUNITIES[0].id);

  // Pipeline state (persisted per student)
  const storageKey = `menty.career.pipeline.${careerState.studentId || 'default'}`;
  const [stageMap, setStageMap] = useState(() => readLocalJson(storageKey, {}));
  const [savedIds, setSavedIds] = useState(() => readLocalJson(`${storageKey}.saved`, ['apex-backend', 'dist-systems-fellow']));
  const [draggingOppId, setDraggingOppId] = useState(null);
  const [dropColId, setDropColId] = useState(null);

  // Resume Studio state
  const [cvTemplate, setCvTemplate] = useState('minimal'); // 'minimal' | 'technical' | 'editorial'
  const [cvZoom, setCvZoom] = useState(1);
  const [tailorOppId, setTailorOppId] = useState(null);
  const [openSection, setOpenSection] = useState('summary');
  const [showSummary, setShowSummary] = useState(true);
  const [cvSummary, setCvSummary] = useState(
    'Undergraduate computer applications student focused on backend engineering, relational data modeling, and reliable web applications.'
  );
  const [cvProjects, setCvProjects] = useState(DEFAULT_PROJECTS);
  const [cvOverride, setCvOverride] = useState({
    name: '',
    contact: '',
    edu: ''
  });

  // Skills popover state
  const [showAddSkill, setShowAddSkill] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillTier, setNewSkillTier] = useState('Proficient|80%');
  const [newSkillCategory, setNewSkillCategory] = useState('Technical');

  // iOS Dossier features: expandable sections & per-role recruiter notes
  const notesStorageKey = `${storageKey}.notes`;
  const [notesByOpp, setNotesByOpp] = useState(() => readLocalJson(notesStorageKey, {}));
  const [noteDraft, setNoteDraft] = useState('');
  const [openDossierSections, setOpenDossierSections] = useState({
    brief: true,
    skills: true,
    notes: true
  });

  // GSAP refs for Opportunities & Pipeline Flip
  const roleListRef = useRef(null);
  const activeBarRef = useRef(null);
  const flipStateRef = useRef(null);
  const dossierRef = useRef(null);
  const dossierTlRef = useRef(null);
  const pipelineBoardRef = useRef(null);
  const pipeFlipStateRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(notesStorageKey, JSON.stringify(notesByOpp));
    } catch {
      // ignore storage quota errors
    }
  }, [notesByOpp, notesStorageKey]);

  const toggleDossierSection = (key) => {
    setOpenDossierSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleAddRoleNote = (oppId, explicitText) => {
    const text = (explicitText ?? noteDraft).trim();
    if (!text) return;
    const now = new Date();
    const stamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setNotesByOpp((prev) => ({
      ...prev,
      [oppId]: [...(prev[oppId] || []), { id: `note-${Date.now()}`, text, time: stamp }]
    }));
    setNoteDraft('');
  };

  const capturePipelineFlip = () => {
    if (prefersReducedMotion() || !pipelineBoardRef.current) return;
    const cards = pipelineBoardRef.current.querySelectorAll('[data-pipe-flip-id]');
    if (cards.length > 0) {
      pipeFlipStateRef.current = Flip.getState(cards);
    }
  };

  useLayoutEffect(() => {
    if (activeTab !== 'pipeline' || !pipeFlipStateRef.current || !pipelineBoardRef.current) {
      pipeFlipStateRef.current = null;
      return;
    }
    const state = pipeFlipStateRef.current;
    pipeFlipStateRef.current = null;
    if (prefersReducedMotion()) return;
    Flip.from(state, {
      duration: 0.34,
      ease: 'power3.out',
      absolute: false
    });
  }, [stageMap, activeTab]);

  // Mount portal inside #hubPanelCareer and hide legacy markup cleanly
  useEffect(() => {
    const syncHost = () => {
      const panel = document.getElementById('hubPanelCareer');
      if (!panel) {
        setHostEl(null);
        return;
      }
      panel.classList.add('cs-host-active');
      let mount = document.getElementById('careerStudioMount');
      if (!mount) {
        mount = document.createElement('div');
        mount.id = 'careerStudioMount';
        panel.appendChild(mount);
      }
      setHostEl((prev) => (prev === mount ? prev : mount));
    };
    syncHost();
    const timer = setInterval(syncHost, 350);
    return () => clearInterval(timer);
  }, []);

  // Subscribe to live updates from app.js
  useEffect(() => {
    const onUpdate = (e) => {
      if (e?.detail) {
        setCareerState(e.detail);
      }
    };
    window.addEventListener('menty:career-updated', onUpdate);
    return () => window.removeEventListener('menty:career-updated', onUpdate);
  }, []);

  // Persist pipeline & saved roles locally
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(stageMap));
      localStorage.setItem(`${storageKey}.saved`, JSON.stringify(savedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [stageMap, savedIds, storageKey]);

  const skillNameSet = useMemo(
    () => new Set((careerState.skills || []).map((s) => String(s.name || '').toLowerCase())),
    [careerState.skills]
  );

  // Enrich opportunities with match %, matched/missing skills, and live stage
  const enrichedOpps = useMemo(() => {
    const appliedSet = new Set(careerState.opportunityApps || []);
    return OPPORTUNITIES.map((opp) => {
      const matched = opp.requiredSkills.filter((sk) => skillNameSet.has(sk.toLowerCase()));
      const missing = opp.requiredSkills.filter((sk) => !skillNameSet.has(sk.toLowerCase()));
      const matchPct = Math.round((matched.length / opp.requiredSkills.length) * 100);
      const isApplied = appliedSet.has(opp.role);
      const stage = stageMap[opp.id] || (isApplied ? 'applied' : 'saved');
      const isSaved = savedIds.includes(opp.id) || isApplied || Boolean(stageMap[opp.id]);
      return { ...opp, matched, missing, matchPct, isApplied, stage, isSaved };
    });
  }, [careerState.opportunityApps, skillNameSet, stageMap, savedIds]);

  const filteredOpps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedOpps.filter((o) => {
      if (oppFilter === 'match' && o.matchPct < 70) return false;
      if (oppFilter === 'applied' && !o.isApplied && o.stage !== 'applied' && o.stage !== 'interview' && o.stage !== 'offer') return false;
      if (oppFilter === 'saved' && !o.isSaved) return false;
      if (q && !`${o.role} ${o.company} ${o.team} ${o.requiredSkills.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [enrichedOpps, oppFilter, searchQuery]);

  const selectedOpp = useMemo(
    () => enrichedOpps.find((o) => o.id === selectedOppId) || filteredOpps[0] || enrichedOpps[0],
    [enrichedOpps, filteredOpps, selectedOppId]
  );

  // Capture Flip state before updating filter/search so rows glide smoothly
  const captureRoleListFlip = () => {
    if (prefersReducedMotion() || !roleListRef.current) return;
    const rows = roleListRef.current.querySelectorAll('.cs-role-row');
    if (rows.length > 0) {
      flipStateRef.current = Flip.getState(rows);
    }
  };

  // Run Flip animation on filteredOpps updates
  useLayoutEffect(() => {
    if (activeTab !== 'opportunities' || !flipStateRef.current || !roleListRef.current) {
      flipStateRef.current = null;
      return;
    }
    const state = flipStateRef.current;
    flipStateRef.current = null;
    if (prefersReducedMotion()) return;
    Flip.from(state, {
      duration: 0.28,
      ease: 'power3.out',
      stagger: 0.02,
      absolute: false,
      onEnter: (els) =>
        gsap.fromTo(els, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.22, ease: 'power3.out' })
    });
  }, [filteredOpps, activeTab]);

  // Slide shared active-row indicator bar smoothly between selected roles
  useLayoutEffect(() => {
    const listEl = roleListRef.current;
    const barEl = activeBarRef.current;
    if (activeTab !== 'opportunities' || !listEl || !barEl) return;
    const activeRow = listEl.querySelector('.cs-role-row.is-selected');
    if (!activeRow) {
      gsap.to(barEl, { opacity: 0, duration: 0.14, overwrite: 'auto' });
      return;
    }
    const targetY = activeRow.offsetTop + 12;
    const targetH = Math.max(18, activeRow.offsetHeight - 24);
    if (prefersReducedMotion()) {
      gsap.set(barEl, { y: targetY, height: targetH, opacity: 1 });
      return;
    }
    gsap.to(barEl, {
      y: targetY,
      height: targetH,
      opacity: 1,
      duration: 0.26,
      ease: 'power3.out',
      overwrite: 'auto'
    });
  }, [selectedOpp?.id, filteredOpps, activeTab]);

  // Snappy interruptible GSAP timeline on role dossier switch
  useLayoutEffect(() => {
    if (activeTab !== 'opportunities' || !dossierRef.current || !selectedOpp?.id) return;
    if (dossierTlRef.current) {
      dossierTlRef.current.kill();
      dossierTlRef.current = null;
    }
    const targets = dossierRef.current.querySelectorAll('.cs-dossier-anim');
    if (targets.length === 0) return;
    if (prefersReducedMotion()) {
      gsap.set(targets, { opacity: 1, y: 0, clearProps: 'transform' });
      return;
    }
    gsap.killTweensOf(targets);
    dossierTlRef.current = gsap
      .timeline({ defaults: { ease: 'power3.out' } })
      .fromTo(
        targets,
        { opacity: 0, y: 6 },
        { opacity: 1, y: 0, duration: 0.21, stagger: 0.028, clearProps: 'transform' }
      );
    return () => {
      if (dossierTlRef.current) dossierTlRef.current.kill();
    };
  }, [selectedOpp?.id, activeTab]);

  const tailorOpp = useMemo(
    () => enrichedOpps.find((o) => o.id === tailorOppId) || null,
    [enrichedOpps, tailorOppId]
  );

  // Skill gap recommendations derived directly from internships
  const recommendedSkills = useMemo(() => {
    const counts = new Map();
    enrichedOpps.forEach((opp) => {
      opp.missing.forEach((sk) => {
        counts.set(sk, (counts.get(sk) || 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [enrichedOpps]);

  // Summary metrics
  const appliedCount = enrichedOpps.filter((o) => ['applied', 'interview', 'offer'].includes(o.stage) || o.isApplied).length;
  const interviewCount = enrichedOpps.filter((o) => o.stage === 'interview' || o.stage === 'offer').length;
  const avgMatch = Math.round(
    enrichedOpps.reduce((sum, o) => sum + o.matchPct, 0) / Math.max(1, enrichedOpps.length)
  );
  const headerStatusText =
    typeof document !== 'undefined'
      ? (document.querySelector('#studentHeaderStatus, .status-badge.debarred, .hub-status-pill')?.textContent || '')
      : '';
  const isDebarred = /block|debar/i.test(
    `${careerState.student?.attendanceStatus || ''} ${headerStatusText}`
  );

  useEffect(() => {
    if (!showAddSkill) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowAddSkill(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAddSkill]);

  const handleApply = async (opp) => {
    if (window.__mentyCareerApplyOpp) {
      await window.__mentyCareerApplyOpp(opp.role);
    } else {
      setCareerState((prev) => ({
        ...prev,
        opportunityApps: prev.opportunityApps.includes(opp.role)
          ? prev.opportunityApps
          : [...prev.opportunityApps, opp.role]
      }));
    }
    setStageMap((prev) => ({ ...prev, [opp.id]: prev[opp.id] === 'interview' || prev[opp.id] === 'offer' ? prev[opp.id] : 'applied' }));
    setSavedIds((prev) => (prev.includes(opp.id) ? prev : [...prev, opp.id]));
  };

  const handleMoveStage = (opp, nextStage) => {
    setStageMap((prev) => ({ ...prev, [opp.id]: nextStage }));
    setSavedIds((prev) => (prev.includes(opp.id) ? prev : [...prev, opp.id]));
    if (nextStage === 'applied' && !opp.isApplied) {
      handleApply(opp);
    }
  };

  const handleToggleSave = (oppId) => {
    setSavedIds((prev) =>
      prev.includes(oppId) ? prev.filter((id) => id !== oppId) : [...prev, oppId]
    );
  };

  const handleAddSkill = async (skillName, tag = 'Proficient', level = '80%', category = 'Technical') => {
    const clean = String(skillName || '').trim();
    if (!clean) return;
    if (window.__mentyCareerSaveSkill) {
      await window.__mentyCareerSaveSkill(clean, tag, level, category);
    } else {
      setCareerState((prev) => {
        const exists = prev.skills.findIndex((s) => s.name.toLowerCase() === clean.toLowerCase());
        const nextSkills = [...prev.skills];
        if (exists >= 0) nextSkills[exists] = { name: clean, tag, level, category };
        else nextSkills.push({ name: clean, tag, level, category });
        return { ...prev, skills: nextSkills };
      });
    }
    setNewSkillName('');
    setShowAddSkill(false);
  };

  const handleTailorResume = (opp) => {
    setTailorOppId(opp.id);
    setActiveTab('resume');
  };

  const handleAddProject = () => {
    setCvProjects((prev) => [
      ...prev,
      { id: `proj-${Date.now()}`, title: 'New Student Project', description: 'Short outcome-focused summary of what you built and measured.' }
    ]);
  };

  const effectiveName = cvOverride.name || careerState.student?.name || 'Meera Nair';
  const effectiveContact =
    cvOverride.contact || `${careerState.student?.email || 'meera.nair@university.edu'} · ${careerState.student?.rollNo || '22BCA041'}`;
  const effectiveEdu =
    cvOverride.edu || `${careerState.student?.course || 'BCA · Semester 4'} · CGPA ${careerState.student?.cgpa || '3.84'}`;

  if (!hostEl) return null;

  return createPortal(
    <section className="cs-root cs-editorial" aria-label="Career Services Studio">
      {/* Top Apple-clean Command Band */}
      <header className="cs-command-band">
        <div className="cs-title-group">
          <h2 className="cs-page-title">Career Services</h2>
          <p className="cs-page-subtitle">
            Fall 2026 placements · {enrichedOpps.length} open campus roles
          </p>
        </div>

        <div className="cs-kpi-strip" role="group" aria-label="Career readiness summary">
          <div className="cs-kpi">
            <span className="cs-kpi-value">
              <AnimatedNumber value={avgMatch} suffix="%" />
            </span>
            <span className="cs-kpi-label">Avg. skill match</span>
          </div>
          <div className="cs-kpi">
            <span className="cs-kpi-value">
              <AnimatedNumber value={appliedCount} />
            </span>
            <span className="cs-kpi-label">Applied</span>
          </div>
          <div className="cs-kpi">
            <span className="cs-kpi-value">
              <AnimatedNumber value={interviewCount} />
            </span>
            <span className="cs-kpi-label">Interviews</span>
          </div>
          <div className="cs-kpi">
            <span className="cs-kpi-value">
              <AnimatedNumber value={careerState.skills.length} />
            </span>
            <span className="cs-kpi-label">Verified skills</span>
          </div>
        </div>
      </header>

      {isDebarred && (
        <div className="cs-eligibility-bar" role="status">
          <div className="cs-eligibility-left">
            <AlertCircle size={16} color="var(--cs-coral)" />
            <span>
              <strong>Placement hold</strong> Attendance is flagged. Drafts and your CV stay open while clearance is pending
            </span>
          </div>
          <button
            type="button"
            className="cs-btn cs-btn-ghost cs-btn-sm"
            onClick={() => window.__mentySwitchStudentTab?.('academics')}
          >
            Check attendance <ArrowRight size={13} />
          </button>
        </div>
      )}

      {/* Translucent Segmented Control Bar */}
      <div className="cs-toolbar">
        <nav className="cs-segmented" role="tablist" aria-label="Career Services views">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const count =
              tab.id === 'opportunities'
                ? enrichedOpps.length
                : tab.id === 'pipeline'
                ? enrichedOpps.filter((o) => o.isSaved).length
                : tab.id === 'skills'
                ? careerState.skills.length
                : null;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`cs-seg-btn ${isActive ? 'is-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {isActive && (
                  <motion.span
                    layoutId="csActiveSegPill"
                    className="cs-seg-pill"
                    transition={{ type: 'spring', bounce: 0.14, duration: 0.34 }}
                  />
                )}
                <Icon size={14} strokeWidth={1.9} />
                <span>{tab.label}</span>
                {count !== null && <span className="cs-seg-count">{count}</span>}
              </button>
            );
          })}
        </nav>

        <div className="cs-toolbar-actions">
          {activeTab === 'resume' && (
            <button
              type="button"
              className="cs-btn cs-btn-primary cs-btn-sm"
              onClick={() => window.print()}
            >
              <Printer size={14} /> Print / PDF
            </button>
          )}
        </div>
      </div>

      {/* Active Studio View */}
      <AnimatePresence mode="wait">
        {activeTab === 'opportunities' && (
          <motion.div
            key="view-opportunities"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="cs-split-inbox"
          >
            {/* Left Role Rail */}
            <aside className="cs-role-rail" aria-label="Internship opportunities">
              <div className="cs-rail-controls">
                <div className="cs-search-wrap">
                  <Search size={14} className="cs-search-icon" />
                  <input
                    type="search"
                    className="cs-search-input"
                    placeholder="Search roles or skills"
                    value={searchQuery}
                    onChange={(e) => {
                      captureRoleListFlip();
                      setSearchQuery(e.target.value);
                    }}
                    aria-label="Search opportunities"
                  />
                </div>
                <div className="cs-rail-meta-row">
                  <div className="cs-filter-chips">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'match', label: '70%+ Match' },
                      { id: 'applied', label: 'Applied' },
                      { id: 'saved', label: 'Saved' }
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`cs-chip-btn ${oppFilter === f.id ? 'is-active' : ''}`}
                        onClick={() => {
                          captureRoleListFlip();
                          setOppFilter(f.id);
                        }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="cs-match-count">
                    {filteredOpps.length} {filteredOpps.length === 1 ? 'role' : 'roles'}
                  </span>
                </div>
              </div>

              <div className="cs-role-list" ref={roleListRef}>
                <span className="cs-role-active-bar" ref={activeBarRef} aria-hidden="true" />
                {filteredOpps.length === 0 ? (
                  <div style={{ padding: 28, textAlign: 'center', color: 'var(--cs-ink-subtle)', fontSize: '0.85rem' }}>
                    No opportunities match your filter
                  </div>
                ) : (
                  filteredOpps.map((opp) => {
                    const isSelected = selectedOpp?.id === opp.id;
                    return (
                      <div
                        key={opp.id}
                        data-flip-id={opp.id}
                        role="button"
                        tabIndex={0}
                        className={`cs-role-row cs-ios-row ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedOppId(opp.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedOppId(opp.id);
                          }
                        }}
                      >
                        <div className={`cs-monogram tone-${opp.tone}`}>{opp.initials}</div>
                        <div className="cs-role-meta">
                          <span className="cs-role-title">{opp.role}</span>
                          <span className="cs-role-company">{opp.company}</span>
                          <span className="cs-role-sub">
                            <span className={`cs-due-dot is-${opp.urgency}`} />
                            <span>{opp.deadline}</span>
                            <span>·</span>
                            <span>{opp.stipend}</span>
                          </span>
                        </div>
                        <div className="cs-role-right">
                          <button
                            type="button"
                            className={`cs-row-apply-pill ${opp.isApplied ? 'is-applied' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleApply(opp);
                            }}
                            aria-label={opp.isApplied ? `Applied to ${opp.role}` : `Apply to ${opp.role}`}
                          >
                            {opp.isApplied ? (
                              <>
                                <Check size={12} strokeWidth={2.2} /> Applied
                              </>
                            ) : (
                              'Apply'
                            )}
                          </button>
                          <span className={`cs-row-match-meta ${opp.matchPct >= 70 ? 'is-high' : ''}`}>
                            <AnimatedNumber value={opp.matchPct} suffix="%" /> match
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Pinned bottom rail footer — balances left rail against right dossier height */}
              <div className="cs-rail-footer">
                <div className="cs-rail-progress-head">
                  <span>Applications sent</span>
                  <span className="cs-tabular">
                    {appliedCount}/{enrichedOpps.length}
                  </span>
                </div>
                <div className="cs-rail-progress-track" aria-hidden="true">
                  <div
                    className="cs-rail-progress-fill"
                    style={{
                      width: `${Math.round((appliedCount / Math.max(1, enrichedOpps.length)) * 100)}%`
                    }}
                  />
                </div>

                {recommendedSkills.length > 0 && (
                  <div className="cs-rail-gap">
                    <span className="cs-rail-gap-label">Top skill unlock</span>
                    <button
                      type="button"
                      className="cs-rail-gap-btn"
                      onClick={() =>
                        handleAddSkill(recommendedSkills[0].name, 'Learning', '45%', 'Technical')
                      }
                    >
                      <span className="cs-rail-gap-name">{recommendedSkills[0].name}</span>
                      <span className="cs-rail-gap-meta">
                        +{recommendedSkills[0].count} role{recommendedSkills[0].count > 1 ? 's' : ''}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </aside>

            {/* Right Role Dossier (iOS Mailbox / Brief Card + GSAP timeline) */}
            {selectedOpp && (
              <div className="cs-dossier" ref={dossierRef}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div className="cs-dossier-head cs-dossier-anim">
                    <div className="cs-dossier-brand">
                      <div className={`cs-monogram tone-${selectedOpp.tone}`} style={{ width: 44, height: 44, fontSize: '0.85rem' }}>
                        {selectedOpp.initials}
                      </div>
                      <div>
                        <h3 className="cs-dossier-title">{selectedOpp.role}</h3>
                        <p className="cs-dossier-org">{selectedOpp.company} · {selectedOpp.team}</p>
                      </div>
                    </div>

                    <div className="cs-dossier-actions">
                      <button
                        type="button"
                        className="cs-btn cs-btn-ghost cs-btn-sm"
                        onClick={() => handleToggleSave(selectedOpp.id)}
                        aria-label={selectedOpp.isSaved ? 'Remove from saved' : 'Save role'}
                      >
                        <Bookmark size={14} fill={selectedOpp.isSaved ? 'currentColor' : 'none'} />
                        {selectedOpp.isSaved ? 'Saved' : 'Save'}
                      </button>
                      <button
                        type="button"
                        className="cs-btn cs-btn-secondary cs-btn-sm"
                        onClick={() => handleTailorResume(selectedOpp)}
                      >
                        <SlidersHorizontal size={14} strokeWidth={1.6} /> Tailor CV
                      </button>
                      <button
                        type="button"
                        className={`cs-btn ${selectedOpp.isApplied ? 'cs-btn-applied' : 'cs-btn-primary'}`}
                        onClick={() => handleApply(selectedOpp)}
                      >
                        {selectedOpp.isApplied ? (
                          <>
                            <Check size={15} /> Applied
                          </>
                        ) : (
                          'Apply now'
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="cs-dossier-facts cs-dossier-anim">
                    <div>
                      <span className="cs-fact-label">Stipend</span>
                      <span className="cs-fact-value">{selectedOpp.stipend}</span>
                    </div>
                    <div>
                      <span className="cs-fact-label">Location</span>
                      <span className="cs-fact-value">{selectedOpp.location}</span>
                    </div>
                    <div>
                      <span className="cs-fact-label">Duration</span>
                      <span className="cs-fact-value">{selectedOpp.duration}</span>
                    </div>
                    <div>
                      <span className="cs-fact-label">Deadline</span>
                      <span className="cs-fact-value">{selectedOpp.deadline}</span>
                    </div>
                  </div>

                  {/* Expandable iOS Card Sections */}
                  <div className="cs-ios-card-group cs-dossier-anim">
                    <div className="cs-ios-card-section">
                      <button
                        type="button"
                        className="cs-ios-card-trigger"
                        onClick={() => toggleDossierSection('brief')}
                        aria-expanded={openDossierSections.brief}
                      >
                        <span>Role brief</span>
                        <ChevronDown
                          size={14}
                          className={`cs-ios-chevron ${openDossierSections.brief ? 'is-open' : ''}`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {openDossierSections.brief && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                            style={{ overflow: 'hidden' }}
                          >
                            <div className="cs-ios-card-body">
                              <p className="cs-dossier-body">{selectedOpp.summary}</p>
                              <button
                                type="button"
                                className="cs-attach-chip"
                                onClick={() =>
                                  window.__mentyCareerToast?.(`Opening ${selectedOpp.id}-brief.pdf`, 'success')
                                }
                              >
                                <Paperclip size={13} strokeWidth={1.7} />
                                <span className="cs-attach-name">{selectedOpp.id}-brief.pdf</span>
                                <span className="cs-attach-size">372 KB</span>
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="cs-ios-card-section">
                      <button
                        type="button"
                        className="cs-ios-card-trigger"
                        onClick={() => toggleDossierSection('skills')}
                        aria-expanded={openDossierSections.skills}
                      >
                        <span>Skill match ({selectedOpp.matched.length}/{selectedOpp.requiredSkills.length})</span>
                        <ChevronDown
                          size={14}
                          className={`cs-ios-chevron ${openDossierSections.skills ? 'is-open' : ''}`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {openDossierSections.skills && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                            style={{ overflow: 'hidden' }}
                          >
                            <div className="cs-ios-card-body">
                              <div className="cs-skill-match-grid">
                                {selectedOpp.matched.map((sk) => (
                                  <span key={sk} className="cs-skill-tag is-matched">
                                    <Check size={13} /> {sk}
                                  </span>
                                ))}
                                {selectedOpp.missing.map((sk) => (
                                  <button
                                    key={sk}
                                    type="button"
                                    className="cs-skill-tag is-missing"
                                    onClick={() => handleAddSkill(sk, 'Learning', '45%', 'Technical')}
                                    title="Click to add this skill to your profile"
                                  >
                                    <Plus size={13} /> Add {sk}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="cs-ios-card-section">
                      <button
                        type="button"
                        className="cs-ios-card-trigger"
                        onClick={() => toggleDossierSection('notes')}
                        aria-expanded={openDossierSections.notes}
                      >
                        <span>
                          Recruiter notes {(notesByOpp[selectedOpp.id] || []).length > 0 ? `(${(notesByOpp[selectedOpp.id] || []).length})` : ''}
                        </span>
                        <ChevronDown
                          size={14}
                          className={`cs-ios-chevron ${openDossierSections.notes ? 'is-open' : ''}`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {openDossierSections.notes && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                            style={{ overflow: 'hidden' }}
                          >
                            <div className="cs-ios-card-body">
                              {(notesByOpp[selectedOpp.id] || []).length > 0 && (
                                <div className="cs-note-thread">
                                  {(notesByOpp[selectedOpp.id] || []).map((n) => (
                                    <div key={n.id} className="cs-note-bubble">
                                      <span>{n.text}</span>
                                      <small>{n.time}</small>
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div className="cs-reply-bar cs-reply-composer">
                                <div className="cs-composer-wrap">
                                  <ChatComposerInput
                                    value={noteDraft}
                                    onChange={(val) => setNoteDraft(val)}
                                    onSubmit={(val) => handleAddRoleNote(selectedOpp.id, val)}
                                    placeholder="Add a recruiter note or question"
                                    label="Add a recruiter note"
                                    maxRows={4}
                                    pasteAsToken={false}
                                  />
                                </div>
                                <ChatSendButton
                                  size="sm"
                                  isDisabled={!noteDraft.trim()}
                                  onSend={() => handleAddRoleNote(selectedOpp.id)}
                                />
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  <div className="cs-dossier-anim">
                    <h4 className="cs-dossier-section-title">Application stage</h4>
                    <div className="cs-stage-track">
                      {PIPELINE_STAGES.map((st, idx) => {
                        const currentIdx = PIPELINE_STAGES.findIndex((s) => s.id === selectedOpp.stage);
                        const isCurrent = st.id === selectedOpp.stage;
                        const isDone = idx < currentIdx;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            className={`cs-stage-step ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                            onClick={() => handleMoveStage(selectedOpp, st.id)}
                          >
                            <span className="cs-stage-bar" />
                            <span>{st.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'pipeline' && (
          <motion.div
            key="view-pipeline"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="cs-pipeline-board"
            ref={pipelineBoardRef}
          >
            {PIPELINE_STAGES.map((col, colIdx) => {
              const items = enrichedOpps.filter((o) => o.isSaved && o.stage === col.id);
              const isDropTarget = dropColId === col.id;
              return (
                <div
                  key={col.id}
                  className={`cs-pipe-col ${isDropTarget ? 'is-drop-target' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dropColId !== col.id) setDropColId(col.id);
                  }}
                  onDragLeave={() => {
                    if (dropColId === col.id) setDropColId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropColId(null);
                    const id = e.dataTransfer.getData('text/plain') || draggingOppId;
                    const found = enrichedOpps.find((o) => o.id === id);
                    if (found) {
                      capturePipelineFlip();
                      handleMoveStage(found, col.id);
                    }
                    setDraggingOppId(null);
                  }}
                >
                  <div className="cs-pipe-head">
                    <span className="cs-pipe-title">
                      <span className="cs-pipe-dot" style={{ background: col.color }} />
                      {col.label}
                    </span>
                    <span className="cs-pipe-count">{items.length}</span>
                  </div>

                  {items.length === 0 ? (
                    <div className="cs-pipe-empty">Drop a role here</div>
                  ) : (
                    items.map((opp) => (
                      <div key={opp.id} data-pipe-flip-id={opp.id} className="cs-pipe-stack">
                        <span
                          className={`cs-pipe-backing ${opp.stage === 'applied' ? 'is-mint' : opp.stage === 'interview' ? 'is-cream' : ''}`}
                          aria-hidden="true"
                        />
                        <article
                          draggable
                          onDragStart={(e) => {
                            setDraggingOppId(opp.id);
                            if (e.dataTransfer) {
                              e.dataTransfer.setData('text/plain', opp.id);
                            }
                          }}
                          onDragEnd={() => {
                            setDraggingOppId(null);
                            setDropColId(null);
                          }}
                          className={`cs-pipe-card ${draggingOppId === opp.id ? 'is-dragging' : ''}`}
                        >
                          <div className="cs-pipe-card-top">
                            <div className="cs-monogram" style={{ width: 32, height: 32, fontSize: '0.72rem' }}>
                              {opp.initials}
                            </div>
                            <span className={`cs-match-pill ${opp.matchPct < 70 ? 'is-mid' : ''}`}>
                              {opp.matchPct}% match
                            </span>
                          </div>
                          <div>
                            <h4 className="cs-pipe-card-title">{opp.role}</h4>
                            <p className="cs-pipe-card-org">{opp.company}</p>
                          </div>
                          <div className="cs-pipe-card-foot">
                            <span>{opp.stipend}</span>
                            <span>{opp.deadline}</span>
                          </div>
                          <div className="cs-pipe-moves">
                            <button
                              type="button"
                              className="cs-pipe-move-btn"
                              onClick={() => {
                                setSelectedOppId(opp.id);
                                setActiveTab('opportunities');
                              }}
                            >
                              Inspect
                            </button>
                            {colIdx > 0 && (
                              <button
                                type="button"
                                className="cs-pipe-move-btn"
                                onClick={() => {
                                  capturePipelineFlip();
                                  handleMoveStage(opp, PIPELINE_STAGES[colIdx - 1].id);
                                }}
                              >
                                ← Back
                              </button>
                            )}
                            {colIdx < PIPELINE_STAGES.length - 1 && (
                              <button
                                type="button"
                                className="cs-pipe-move-btn"
                                onClick={() => {
                                  capturePipelineFlip();
                                  handleMoveStage(opp, PIPELINE_STAGES[colIdx + 1].id);
                                }}
                              >
                                Advance →
                              </button>
                            )}
                          </div>
                        </article>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </motion.div>
        )}

        {activeTab === 'resume' && (
          <motion.div
            key="view-resume"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="cs-resume-studio"
          >
            {/* Left Structured Editor */}
            <aside className="cs-resume-controls" aria-label="Resume editor controls">
              {[
                { id: 'identity', label: 'Identity & Contact' },
                { id: 'summary', label: 'Summary' },
                { id: 'projects', label: 'Selected Projects' },
                { id: 'skills', label: 'Competencies' }
              ].map((sec) => {
                const isOpen = openSection === sec.id;
                return (
                  <div className="cs-rc-section" key={sec.id}>
                    <button
                      type="button"
                      className="cs-rc-trigger"
                      onClick={() => setOpenSection(isOpen ? '' : sec.id)}
                      aria-expanded={isOpen}
                    >
                      <span>{sec.label}</span>
                      <ChevronDown
                        size={15}
                        style={{
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 180ms cubic-bezier(0.23, 1, 0.32, 1)'
                        }}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                          style={{ overflow: 'hidden' }}
                        >
                          <div className="cs-rc-body">
                            {sec.id === 'identity' && (
                              <>
                                <div className="cs-field">
                                  <label htmlFor="csCvName">Full name</label>
                                  <input
                                    id="csCvName"
                                    className="cs-input"
                                    value={effectiveName}
                                    onChange={(e) => setCvOverride((p) => ({ ...p, name: e.target.value }))}
                                  />
                                </div>
                                <div className="cs-field">
                                  <label htmlFor="csCvContact">Email & roll number</label>
                                  <input
                                    id="csCvContact"
                                    className="cs-input"
                                    value={effectiveContact}
                                    onChange={(e) => setCvOverride((p) => ({ ...p, contact: e.target.value }))}
                                  />
                                </div>
                                <div className="cs-field">
                                  <label htmlFor="csCvEdu">Degree & CGPA</label>
                                  <input
                                    id="csCvEdu"
                                    className="cs-input"
                                    value={effectiveEdu}
                                    onChange={(e) => setCvOverride((p) => ({ ...p, edu: e.target.value }))}
                                  />
                                </div>
                              </>
                            )}
                            {sec.id === 'summary' && (
                              <>
                                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--cs-ink-muted)', cursor: 'pointer' }}>
                                  <input
                                    type="checkbox"
                                    checked={showSummary}
                                    onChange={(e) => setShowSummary(e.target.checked)}
                                  />
                                  Include summary on paper sheet
                                </label>
                                <textarea
                                  className="cs-textarea"
                                  value={cvSummary}
                                  onChange={(e) => setCvSummary(e.target.value)}
                                  aria-label="Resume summary"
                                />
                              </>
                            )}
                            {sec.id === 'projects' && (
                              <>
                                {cvProjects.map((proj) => (
                                  <div key={proj.id} className="cs-project-edit-item">
                                    <div className="cs-project-edit-head">
                                      <input
                                        className="cs-input"
                                        value={proj.title}
                                        onChange={(e) =>
                                          setCvProjects((prev) =>
                                            prev.map((p) => (p.id === proj.id ? { ...p, title: e.target.value } : p))
                                          )
                                        }
                                        aria-label="Project title"
                                      />
                                      <button
                                        type="button"
                                        className="cs-btn cs-btn-ghost cs-btn-sm"
                                        onClick={() => setCvProjects((prev) => prev.filter((p) => p.id !== proj.id))}
                                        aria-label="Remove project"
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </div>
                                    <textarea
                                      className="cs-textarea"
                                      style={{ minHeight: 54 }}
                                      value={proj.description}
                                      onChange={(e) =>
                                        setCvProjects((prev) =>
                                          prev.map((p) => (p.id === proj.id ? { ...p, description: e.target.value } : p))
                                        )
                                      }
                                      aria-label="Project description"
                                    />
                                  </div>
                                ))}
                                <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={handleAddProject}>
                                  <Plus size={14} /> Add project
                                </button>
                              </>
                            )}
                            {sec.id === 'skills' && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--cs-ink-muted)', lineHeight: 1.45 }}>
                                  Synced live from your Skills tab ({careerState.skills.length} competencies).
                                </p>
                                <button
                                  type="button"
                                  className="cs-btn cs-btn-secondary cs-btn-sm"
                                  onClick={() => setActiveTab('skills')}
                                >
                                  Edit skills <ArrowRight size={13} />
                                </button>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </aside>

            {/* Right Studio Desk with Real Crisp Paper Sheet */}
            <div className="cs-desk">
              <div className="cs-desk-bar">
                <div className="cs-template-pills" role="group" aria-label="Resume template">
                  {[
                    { id: 'minimal', label: 'Minimal' },
                    { id: 'editorial', label: 'Editorial' },
                    { id: 'technical', label: 'Technical' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`cs-tpl-btn ${cvTemplate === t.id ? 'is-active' : ''}`}
                      onClick={() => setCvTemplate(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="cs-tpl-btn"
                    onClick={() => setCvZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(2))))}
                    aria-label="Zoom out"
                  >
                    −
                  </button>
                  <span className="cs-tabular" style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.75)', minWidth: 38, textAlign: 'center' }}>
                    {Math.round(cvZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    className="cs-tpl-btn"
                    onClick={() => setCvZoom((z) => Math.min(1.1, Number((z + 0.1).toFixed(2))))}
                    aria-label="Zoom in"
                  >
                    +
                  </button>
                </div>
              </div>

              {tailorOpp && (
                <div className="cs-tailor-banner">
                  <span>
                    Highlighting matched skills for <strong>{tailorOpp.role}</strong> at {tailorOpp.company}
                  </span>
                  <button
                    type="button"
                    className="cs-btn cs-btn-ghost cs-btn-sm"
                    style={{ color: 'inherit' }}
                    onClick={() => setTailorOppId(null)}
                  >
                    Clear
                  </button>
                </div>
              )}

              <div className="cs-paper-wrap">
                <article
                  className={`cs-paper tpl-${cvTemplate}`}
                  style={{ transform: `scale(${cvZoom})` }}
                >
                  <header className="cs-paper-head">
                    <h1 className="cs-paper-name">{effectiveName}</h1>
                    <p className="cs-paper-contact">{effectiveContact}</p>
                    <p className="cs-paper-edu">{effectiveEdu}</p>
                  </header>

                  {showSummary && cvSummary.trim() && (
                    <section className="cs-paper-section">
                      <h2 className="cs-paper-section-label">Summary</h2>
                      <p className="cs-paper-summary">{cvSummary}</p>
                    </section>
                  )}

                  <section className="cs-paper-section">
                    <h2 className="cs-paper-section-label">Core Competencies</h2>
                    <div className="cs-paper-skills">
                      {careerState.skills.map((s) => {
                        const isHi = tailorOpp
                          ? tailorOpp.requiredSkills.some((r) => r.toLowerCase() === s.name.toLowerCase())
                          : false;
                        return (
                          <span key={s.name} className={`cs-paper-skill-chip ${isHi ? 'is-highlighted' : ''}`}>
                            {s.name}
                          </span>
                        );
                      })}
                    </div>
                  </section>

                  <section className="cs-paper-section">
                    <h2 className="cs-paper-section-label">Selected Projects</h2>
                    {cvProjects.map((proj) => (
                      <div key={proj.id} className="cs-paper-project">
                        <strong>{proj.title}</strong>
                        <p>{proj.description}</p>
                      </div>
                    ))}
                  </section>
                </article>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'skills' && (
          <motion.div
            key="view-skills"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="cs-skills-layout"
          >
            <div>
              <div className="cs-skills-header">
                <h3 className="cs-skills-title">Verified competencies</h3>
                <div className="cs-popover-anchor">
                  <button
                    type="button"
                    className="cs-btn cs-btn-primary cs-btn-sm"
                    onClick={() => setShowAddSkill((v) => !v)}
                  >
                    <Plus size={14} /> Add skill
                  </button>

                  <AnimatePresence>
                    {showAddSkill && (
                      <motion.div
                        className="cs-add-popover"
                        initial={{ opacity: 0, scale: 0.94, y: -6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -4 }}
                        transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                      >
                        <div className="cs-field">
                          <label htmlFor="csNewSkill">Skill name</label>
                          <input
                            id="csNewSkill"
                            className="cs-input"
                            placeholder="e.g. Docker & CI/CD"
                            value={newSkillName}
                            onChange={(e) => setNewSkillName(e.target.value)}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                const [tag, level] = newSkillTier.split('|');
                                handleAddSkill(newSkillName, tag, level, newSkillCategory);
                              }
                            }}
                          />
                        </div>
                        <div className="cs-field">
                          <label htmlFor="csNewTier">Proficiency</label>
                          <select
                            id="csNewTier"
                            className="cs-select"
                            value={newSkillTier}
                            onChange={(e) => setNewSkillTier(e.target.value)}
                          >
                            {PROFICIENCY_TIERS.map((t) => (
                              <option key={t.tag} value={`${t.tag}|${t.level}`}>
                                {t.tag} ({t.level})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="cs-field">
                          <label htmlFor="csNewCat">Domain</label>
                          <select
                            id="csNewCat"
                            className="cs-select"
                            value={newSkillCategory}
                            onChange={(e) => setNewSkillCategory(e.target.value)}
                          >
                            <option value="Technical">Technical</option>
                            <option value="Backend">Backend</option>
                            <option value="Full-Stack">Full-Stack</option>
                            <option value="Data">Data</option>
                            <option value="Core CS">Core CS</option>
                          </select>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 2 }}>
                          <button type="button" className="cs-btn cs-btn-ghost cs-btn-sm" onClick={() => setShowAddSkill(false)}>
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="cs-btn cs-btn-primary cs-btn-sm"
                            onClick={() => {
                              const [tag, level] = newSkillTier.split('|');
                              handleAddSkill(newSkillName, tag, level, newSkillCategory);
                            }}
                          >
                            Save
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="cs-skills-rows">
                {careerState.skills.map((skill) => {
                  const unlockCount = enrichedOpps.filter((o) =>
                    o.requiredSkills.some((r) => r.toLowerCase() === skill.name.toLowerCase())
                  ).length;
                  return (
                    <div key={skill.name} className="cs-skill-row">
                      <div>
                        <span className="cs-skill-row-name">{skill.name}</span>
                        <span className="cs-skill-row-cat">{skill.category || 'Technical'}</span>
                      </div>

                      <div className="cs-tier-pills" role="group" aria-label={`Proficiency for ${skill.name}`}>
                        {PROFICIENCY_TIERS.map((t) => (
                          <button
                            key={t.tag}
                            type="button"
                            className={`cs-tier-btn ${skill.tag === t.tag ? 'is-active' : ''}`}
                            onClick={() => handleAddSkill(skill.name, t.tag, t.level, skill.category || 'Technical')}
                          >
                            {t.tag}
                          </button>
                        ))}
                      </div>

                      <div className="cs-skill-meter-inline" aria-hidden="true">
                        <div className="cs-skill-meter-fill" style={{ width: skill.level || '78%' }} />
                      </div>

                      <span className="cs-skill-unlocks">
                        {unlockCount > 0 ? `${unlockCount} role${unlockCount > 1 ? 's' : ''}` : 'General'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <aside className="cs-gap-panel" aria-label="Recommended skills">
              <h4 className="cs-dossier-section-title">Skills that unlock roles</h4>
              <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: 'var(--cs-ink-muted)', lineHeight: 1.45 }}>
                From open Fall 2026 campus internships
              </p>
              {recommendedSkills.length === 0 ? (
                <p style={{ fontSize: '0.82rem', color: 'var(--cs-ink-muted)', margin: 0 }}>
                  You match every required skill across all open roles.
                </p>
              ) : (
                recommendedSkills.map((rec) => (
                  <div key={rec.name} className="cs-gap-item">
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.84rem' }}>{rec.name}</strong>
                      <span style={{ fontSize: '0.73rem', color: 'var(--cs-ink-subtle)' }}>
                        Requested by {rec.count} role{rec.count > 1 ? 's' : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="cs-btn cs-btn-secondary cs-btn-sm"
                      onClick={() => handleAddSkill(rec.name, 'Learning', '45%', 'Technical')}
                    >
                      <Plus size={13} /> Add
                    </button>
                  </div>
                ))
              )}
            </aside>
          </motion.div>
        )}
      </AnimatePresence>
    </section>,
    hostEl
  );
}
