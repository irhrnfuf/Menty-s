import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  CheckSquare,
  Clock,
  Command,
  Compass,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  MessageSquare,
  Radar,
  Stamp,
  SunMoon,
  TrendingUp,
  UserCheck,
  UserRound,
  Users
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.jsx';
import './global-topbar-search.css';

const RECENT_STORAGE_KEY = 'menty_global_search_recent_v1';

const STUDENT_COURSES = [
  { id: 'course-dsa', title: 'Data Structures & Algorithms', code: 'BCA301', meta: 'Academics' },
  { id: 'course-dbms', title: 'Database Management Systems', code: 'BCA302', meta: 'Academics' },
  { id: 'course-os', title: 'Operating Systems', code: 'BCA303', meta: 'Academics' },
  { id: 'course-cn', title: 'Computer Networks', code: 'BCA304', meta: 'Academics' },
  { id: 'course-se', title: 'Software Engineering', code: 'BCA305', meta: 'Academics' }
];

const CAMPUS_HIGHLIGHTS = [
  { id: 'campus-hackathon', title: 'Apex AI Hackathon 2026', sub: 'OCT 12 · 48-hour student build marathon', meta: 'Event' },
  { id: 'campus-robotics', title: 'Robotics & Autonomous Systems Club', sub: 'Campus Life · Student Organization', meta: 'Club' },
  { id: 'campus-design', title: 'Design & Product Guild', sub: 'Campus Life · Weekly critique sessions', meta: 'Club' }
];

function EyeMarkIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path
        d="M30 6 H70 A24 24 0 0 1 94 30 V70 A24 24 0 0 1 70 94 H30 A24 24 0 0 1 6 70 V30 A24 24 0 0 1 30 6 Z"
        fill="currentColor"
      />
      <rect x="33" y="38" width="12" height="22" rx="6" fill="var(--modal-background, #1d1c1a)" />
      <rect x="55" y="38" width="12" height="22" rx="6" fill="var(--modal-background, #1d1c1a)" />
    </svg>
  );
}

function detectActiveRole(pathname, userRole) {
  const path = String(pathname || '').toLowerCase();
  if (path.startsWith('/dean')) return 'dean';
  if (path.startsWith('/student')) return 'student';
  if (path.startsWith('/mentor')) return 'mentor';

  const r = String(userRole || '').toLowerCase();
  if (r.includes('dean')) return 'dean';
  if (r.includes('student')) return 'student';
  return 'mentor';
}

function scoreMatch(query, primaryText, secondaryText = '') {
  const q = query.trim().toLowerCase();
  if (!q) return 0;

  const primary = String(primaryText || '').toLowerCase();
  const secondary = String(secondaryText || '').toLowerCase();

  if (primary === q) return 100;
  if (primary.startsWith(q)) return 90;

  const words = primary.split(/\s+/);
  if (words.some((w) => w.startsWith(q))) return 75;
  if (primary.includes(q)) return 55;

  if (secondary.startsWith(q)) return 45;
  const secWords = secondary.split(/\s+/);
  if (secWords.some((w) => w.startsWith(q))) return 35;
  if (secondary.includes(q)) return 20;

  // Postel's Law: multi-token fallback ("arjun 22bca", "form 4b", etc.)
  if (q.includes(' ')) {
    const haystack = `${primary} ${secondary}`;
    const tokens = q.split(/\s+/).filter(Boolean);
    if (tokens.length > 1 && tokens.every((tok) => haystack.includes(tok))) {
      return 30;
    }
  }

  return 0;
}

function loadRecents() {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.slice(0, 4) : [];
  } catch {
    return [];
  }
}

function saveRecent(entry) {
  try {
    const existing = loadRecents().filter((item) => item.id !== entry.id);
    const next = [entry, ...existing].slice(0, 4);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

function clickSelector(selector) {
  const el = document.querySelector(selector);
  if (el) {
    el.click();
    return true;
  }
  return false;
}

function switchPersona(email) {
  const select = document.querySelector('#personaRoleSelect');
  if (!select) return false;
  select.value = email;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function getLatestAttendance(student) {
  if (Array.isArray(student.attendanceHistory) && student.attendanceHistory.length > 0) {
    const last = student.attendanceHistory[student.attendanceHistory.length - 1];
    if (typeof last?.pct === 'number') return last.pct;
  }
  if (Array.isArray(student.attendance) && student.attendance.length > 0) {
    const last = student.attendance[student.attendance.length - 1];
    if (typeof last === 'number') return last;
  }
  if (typeof student.attendancePct === 'number') return student.attendancePct;
  return null;
}

export default function GlobalTopbarSearch() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const role = detectActiveRole(location.pathname, user?.role);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [popoverRect, setPopoverRect] = useState(null);
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [recents, setRecents] = useState(() => loadRecents());

  const popoverRef = useRef(null);
  const listRef = useRef(null);
  const fetchedStudentsRef = useRef(false);
  const fetchedDeptsRef = useRef(false);
  const suppressNextInputRef = useRef(false);

  // Sync role-aware placeholder on #topbarSearchInput
  useEffect(() => {
    const input = document.getElementById('topbarSearchInput');
    if (!input) return;
    if (role === 'dean') {
      input.placeholder = 'Search pages, students, departments, actions...';
      input.setAttribute('aria-label', 'Search pages, students, departments, and actions');
    } else if (role === 'student') {
      input.placeholder = 'Search pages, courses, actions, ask Menty...';
      input.setAttribute('aria-label', 'Search pages, courses, actions, or ask Menty');
    } else {
      input.placeholder = 'Search mentees, pages, actions...';
      input.setAttribute('aria-label', 'Search mentees, pages, and actions');
    }
  }, [role]);

  // Lazy-load live entities when opened
  useEffect(() => {
    if (!open) return;

    if (role !== 'student' && !fetchedStudentsRef.current) {
      fetchedStudentsRef.current = true;
      fetch('/api/students')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const list = Array.isArray(data?.students)
            ? data.students
            : Array.isArray(data)
              ? data
              : [];
          if (list.length > 0) setStudents(list);
        })
        .catch(() => {
          fetchedStudentsRef.current = false;
        });
    }

    if (role === 'dean' && !fetchedDeptsRef.current) {
      fetchedDeptsRef.current = true;
      fetch('/api/dean/overview')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const list = Array.isArray(data?.departments) ? data.departments : [];
          if (list.length > 0) setDepartments(list);
        })
        .catch(() => {
          fetchedDeptsRef.current = false;
        });
    }
  }, [open, role]);

  // Keep popover anchored to #topbarSearchWrap
  useEffect(() => {
    if (!open) return;

    function updatePosition() {
      const wrap =
        document.getElementById('topbarSearchWrap') ||
        document.getElementById('topbarSearchInput');
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const width = Math.min(520, window.innerWidth - 24);
      const centerX = rect.left + rect.width / 2;
      const left = Math.max(12, Math.min(centerX - width / 2, window.innerWidth - width - 12));
      setPopoverRect({
        top: rect.bottom + 8,
        left,
        width
      });
    }

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  // Attach listeners to #topbarSearchInput
  useEffect(() => {
    const input = document.getElementById('topbarSearchInput');
    const clearBtn = document.getElementById('topbarSearchClear');
    if (!input) return undefined;

    const onFocus = () => {
      setQuery(input.value || '');
      setOpen(true);
    };

    const onInput = (e) => {
      if (suppressNextInputRef.current) {
        suppressNextInputRef.current = false;
        return;
      }
      const val = e.target.value || '';
      setQuery(val);
      setActiveIndex(0);
      setOpen(true);
      if (clearBtn) clearBtn.hidden = !val;
    };

    const onClearClick = () => {
      setQuery('');
      setActiveIndex(0);
    };

    const onDocPointerDown = (e) => {
      const wrap = document.getElementById('topbarSearchWrap');
      if (wrap?.contains(e.target) || popoverRef.current?.contains(e.target)) return;
      setOpen(false);
    };

    // Jakob's Law: pressing '/' outside text fields focuses global search
    const onSlashKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
      e.preventDefault();
      input.focus();
      input.select?.();
    };

    input.addEventListener('focus', onFocus);
    input.addEventListener('input', onInput);
    clearBtn?.addEventListener('click', onClearClick);
    document.addEventListener('pointerdown', onDocPointerDown);
    window.addEventListener('keydown', onSlashKey);

    return () => {
      input.removeEventListener('focus', onFocus);
      input.removeEventListener('input', onInput);
      clearBtn?.removeEventListener('click', onClearClick);
      document.removeEventListener('pointerdown', onDocPointerDown);
      window.removeEventListener('keydown', onSlashKey);
    };
  }, []);

  // Build role-aware catalog of pages & actions
  const catalog = useMemo(() => {
    const pagesByRole = {
      student: [
        {
          id: 'nav-student-home',
          group: 'Pages',
          label: 'Overview',
          sub: 'Student workspace, clock & forest focus',
          keywords: 'dashboard home overview student',
          icon: LayoutDashboard,
          run: () => navigate('/student')
        },
        {
          id: 'nav-student-academics',
          group: 'Pages',
          label: 'My Academics',
          sub: 'Subjects, attendance breakdown & grades',
          keywords: 'academics courses subjects attendance gpa marks',
          icon: GraduationCap,
          run: () => navigate('/student/academics')
        },
        {
          id: 'nav-student-productivity',
          group: 'Pages',
          label: 'Productivity & Focus',
          sub: 'Tasks, study sprints & priorities',
          keywords: 'productivity tasks focus timer projects todo',
          icon: CheckSquare,
          run: () => navigate('/student/productivity')
        },
        {
          id: 'nav-student-campus',
          group: 'Pages',
          label: 'Campus Life',
          sub: 'Events, clubs & 3D campus sphere',
          keywords: 'campus life events clubs sphere hackathon',
          icon: Compass,
          run: () => navigate('/student/campus')
        },
        {
          id: 'nav-student-career',
          group: 'Pages',
          label: 'Career & Skills',
          sub: 'Internships, resume studio & pathways',
          keywords: 'career skills internship resume jobs',
          icon: Briefcase,
          run: () => navigate('/student/career')
        },
        {
          id: 'nav-student-services',
          group: 'Pages',
          label: 'Student Services',
          sub: 'Form 4B condonation & registrar requests',
          keywords: 'services form 4b condonation registrar certificates',
          icon: FileText,
          run: () => navigate('/student/services')
        },
        {
          id: 'nav-student-mentor',
          group: 'Pages',
          label: 'My Mentor',
          sub: 'Faculty advisor details & 1-on-1 booking',
          keywords: 'mentor advisor faculty booking',
          icon: UserCheck,
          run: () => navigate('/student/mentor')
        },
        {
          id: 'nav-student-messages',
          group: 'Pages',
          label: 'Messages',
          sub: 'Direct conversations with faculty & peers',
          keywords: 'messages chat inbox dm',
          icon: MessageSquare,
          run: () => navigate('/student/messages')
        },
        {
          id: 'nav-student-calendar',
          group: 'Pages',
          label: 'Calendar & Reminders',
          sub: 'Schedule, exams & upcoming deadlines',
          keywords: 'calendar schedule reminders deadlines exams',
          icon: Calendar,
          run: () => navigate('/student/calendar')
        }
      ],
      mentor: [
        {
          id: 'nav-mentor-home',
          group: 'Pages',
          label: 'Mentor Dashboard',
          sub: 'Priority mentees & cohort overview',
          keywords: 'dashboard home overview mentor',
          icon: LayoutDashboard,
          run: () => navigate('/mentor')
        },
        {
          id: 'nav-mentor-students',
          group: 'Pages',
          label: 'My Students (Cohort Directory)',
          sub: 'Full mentee roster, filters & profiles',
          keywords: 'students mentees cohort directory roster list',
          icon: Users,
          run: () => navigate('/mentor/students')
        },
        {
          id: 'nav-mentor-meetings',
          group: 'Pages',
          label: 'Meetings',
          sub: '1-on-1 mentorship sessions & logs',
          keywords: 'meetings sessions 1-on-1 logs',
          icon: CalendarClock,
          run: () => navigate('/mentor/meetings')
        },
        {
          id: 'nav-mentor-calendar',
          group: 'Pages',
          label: 'Calendar & Reminders',
          sub: 'Upcoming syncs & faculty reminders',
          keywords: 'calendar reminders schedule',
          icon: Calendar,
          run: () => navigate('/mentor/calendar')
        },
        {
          id: 'nav-mentor-insights',
          group: 'Pages',
          label: 'Insights & Cohort Comparison',
          sub: 'Subject telemetry & student benchmarks',
          keywords: 'insights analytics charts telemetry comparison',
          icon: TrendingUp,
          run: () => navigate('/mentor/insights')
        },
        {
          id: 'nav-mentor-messages',
          group: 'Pages',
          label: 'Messages',
          sub: 'Mentee threads & quick outreach',
          keywords: 'messages chat inbox dm',
          icon: MessageSquare,
          run: () => navigate('/mentor/messages')
        }
      ],
      dean: [
        {
          id: 'nav-dean-home',
          group: 'Pages',
          label: "Dean's Dashboard",
          sub: 'Institutional KPIs & executive overview',
          keywords: 'dashboard home dean overview executive',
          icon: LayoutDashboard,
          run: () => {
            if (!clickSelector('.dean-main-nav a[data-dean-page="home"]')) navigate('/dean');
          }
        },
        {
          id: 'nav-dean-calendar',
          group: 'Pages',
          label: 'Calendar & Reminders',
          sub: 'Accreditation reviews & executive schedule',
          keywords: 'calendar reminders schedule naac',
          icon: Calendar,
          run: () => {
            if (!clickSelector('.dean-main-nav a[data-route="/dean/calendar"]')) navigate('/dean/calendar');
          }
        },
        {
          id: 'nav-dean-analytics',
          group: 'Pages',
          label: 'Performance Analytics',
          sub: 'Trajectory, distribution & risk orbs',
          keywords: 'performance analytics orbs charts trajectory',
          icon: LineChart,
          run: () => clickSelector('.dean-main-nav a[data-dean-page="analytics"]')
        },
        {
          id: 'nav-dean-departments',
          group: 'Pages',
          label: 'Department Management',
          sub: 'School-level cohorts, faculty & dossiers',
          keywords: 'departments management faculty schools dossier',
          icon: Building2,
          run: () => clickSelector('.dean-main-nav a[data-dean-page="departments"]')
        },
        {
          id: 'nav-dean-activity',
          group: 'Pages',
          label: 'Activity & Seals (Form 4B)',
          sub: 'Institutional activity feed & digital endorsement',
          keywords: 'activity seals form 4b condonation endorse approve',
          icon: Stamp,
          run: () => clickSelector('.dean-main-nav a[data-dean-page="activity"]')
        }
      ]
    };

    const actions = [
      {
        id: 'act-toggle-theme',
        group: 'Quick Actions',
        label: 'Toggle Light / Dark Theme',
        sub: 'Switch between archival paper and warm charcoal',
        keywords: 'theme dark light mode appearance color',
        icon: SunMoon,
        meta: 'Theme',
        run: () => {
          const cb = document.getElementById('themeToggleCheckbox');
          if (cb) cb.click();
        }
      },
      {
        id: 'act-copilot',
        group: 'Quick Actions',
        label: 'Open Menty Co-Pilot',
        sub: 'Ask questions about policies, attendance, or cohorts',
        keywords: 'ai copilot assistant menty chat ask',
        icon: EyeMarkIcon,
        isAi: true,
        meta: 'AI',
        run: () => {
          if (typeof window.openAssistantModal === 'function') {
            window.openAssistantModal();
          } else {
            clickSelector('[data-open-assistant], [data-mentor-page="ai-copilot"]');
          }
        }
      },
      {
        id: 'act-cmd-palette',
        group: 'Quick Actions',
        label: 'Open Command Palette',
        sub: 'Full-screen keyboard launcher',
        keywords: 'command palette ctrl k shortcuts',
        icon: Command,
        meta: 'Ctrl K',
        run: () => window.dispatchEvent(new CustomEvent('menty:open-command-palette'))
      }
    ];

    if (role !== 'student') {
      actions.push(
        {
          id: 'act-risk-radar',
          group: 'Quick Actions',
          label: 'Open AI Risk Radar',
          sub: 'Inspect flagged attendance & academic risk tiers',
          keywords: 'risk radar at-risk alerts triage',
          icon: Radar,
          meta: 'Modal',
          run: () => clickSelector('#topbarRiskRadarBtn')
        },
        {
          id: 'act-policy-vault',
          group: 'Quick Actions',
          label: 'Open Policy & Regulation Vault',
          sub: 'Search university bylaws, 65% rules & condonation clauses',
          keywords: 'policy regulation vault bylaws rules condonation hall ticket',
          icon: BookOpen,
          meta: 'Vault',
          run: () => clickSelector('#topbarKnowledgeVaultBtn')
        }
      );
    }

    if (role !== 'student') {
      actions.push({
        id: 'act-switch-student',
        group: 'Switch Portal',
        label: 'Switch to Student Portal (Meera N.)',
        sub: 'Preview student overview, academics & focus tools',
        keywords: 'switch role student meera portal view',
        icon: GraduationCap,
        meta: 'Student',
        run: () => switchPersona('meera.nair@student.university.edu')
      });
    }
    if (role !== 'mentor') {
      actions.push({
        id: 'act-switch-mentor',
        group: 'Switch Portal',
        label: 'Switch to Mentor Portal (Prof. Arjun)',
        sub: 'Preview cohort directory, meetings & mentee insights',
        keywords: 'switch role mentor arjun faculty portal view',
        icon: Users,
        meta: 'Mentor',
        run: () => switchPersona('arjun.kumar@university.edu')
      });
    }
    if (role !== 'dean') {
      actions.push({
        id: 'act-switch-dean',
        group: 'Switch Portal',
        label: 'Switch to Dean Portal (Dr. Jenkins)',
        sub: 'Preview institutional analytics, departments & Form 4B seals',
        keywords: 'switch role dean jenkins executive portal view',
        icon: Building2,
        meta: 'Dean',
        run: () => switchPersona('dean.jenkins@university.edu')
      });
    }

    return {
      pages: pagesByRole[role] || pagesByRole.mentor,
      actions
    };
  }, [navigate, role]);

  // Compute grouped results
  const sections = useMemo(() => {
    const trimmed = query.trim();
    const out = [];

    if (!trimmed) {
      // Empty query state: Recents + Quick Jump Pages + Top Actions
      const recentMatches = recents
        .map((r) => {
          const fromPages = catalog.pages.find((p) => p.id === r.id);
          if (fromPages) return { ...fromPages, icon: Clock, meta: 'Recent' };
          const fromActions = catalog.actions.find((a) => a.id === r.id);
          if (fromActions) return { ...fromActions, icon: Clock, meta: 'Recent' };
          return null;
        })
        .filter(Boolean);

      if (recentMatches.length > 0) {
        out.push({ title: 'Recent', isRecent: true, items: recentMatches.slice(0, 3) });
      }

      out.push({
        title: 'Quick Jump',
        items: catalog.pages.slice(0, 4)
      });

      out.push({
        title: 'Quick Actions',
        items: catalog.actions.slice(0, 3)
      });

      return out;
    }

    // 1. Matching Pages
    const matchedPages = catalog.pages
      .map((item) => ({
        item,
        score: scoreMatch(trimmed, item.label, `${item.sub} ${item.keywords || ''}`)
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item);

    if (matchedPages.length > 0) {
      out.push({ title: 'Pages', items: matchedPages.slice(0, 5) });
    }

    // 2. Live People / Students (Mentor & Dean, prefix-first)
    if (role !== 'student' && students.length > 0) {
      const matchedStudents = students
        .map((s) => {
          const score = scoreMatch(
            trimmed,
            s.name,
            `${s.rollNo || ''} ${s.course || ''} ${s.department || ''} ${s.riskLevel || ''}`
          );
          return { s, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score || String(a.s.name).localeCompare(String(b.s.name)))
        .slice(0, 5)
        .map(({ s }) => {
          const att = getLatestAttendance(s);
          const isRisk = typeof att === 'number' && att < 75;
          return {
            id: `student-${s.id}`,
            label: s.name,
            sub: [s.rollNo, s.course || s.department].filter(Boolean).join(' · '),
            icon: UserRound,
            meta: att !== null ? `${att}%` : 'Profile',
            metaRisk: isRisk,
            run: () => {
              if (typeof window.openStudentDrawer === 'function') {
                window.openStudentDrawer(s.id, s.name);
              }
            }
          };
        });

      if (matchedStudents.length > 0) {
        out.push({ title: role === 'dean' ? 'Students' : 'Mentees', items: matchedStudents });
      }
    }

    // 3. Departments (Dean)
    if (role === 'dean' && departments.length > 0) {
      const matchedDepts = departments
        .map((d) => ({
          d,
          score: scoreMatch(trimmed, d.name || d.department, `${d.code || ''} ${d.lead || ''}`)
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map(({ d }) => ({
          id: `dept-${d.id || d.name}`,
          label: d.name || d.department,
          sub: `${d.enrolled ?? d.studentCount ?? 0} enrolled · ${d.atRisk ?? 0} at-risk`,
          icon: Building2,
          meta: 'Dept',
          run: () => {
            clickSelector('.dean-main-nav a[data-dean-page="departments"]');
            setTimeout(() => {
              const deptInput = document.getElementById('deanDeptSearchInput');
              if (deptInput) {
                deptInput.value = d.name || d.department || '';
                deptInput.dispatchEvent(new Event('input', { bubbles: true }));
              }
            }, 60);
          }
        }));

      if (matchedDepts.length > 0) {
        out.push({ title: 'Departments', items: matchedDepts });
      }
    }

    // 4. Courses & Campus (Student)
    if (role === 'student') {
      const matchedCourses = STUDENT_COURSES.map((c) => ({
        c,
        score: scoreMatch(trimmed, c.title, `${c.code} ${c.meta}`)
      }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map(({ c }) => ({
          id: c.id,
          label: c.title,
          sub: `${c.code} · View attendance & course breakdown`,
          icon: GraduationCap,
          meta: c.code,
          run: () => navigate('/student/academics')
        }));

      if (matchedCourses.length > 0) {
        out.push({ title: 'Courses', items: matchedCourses });
      }

      const matchedCampus = CAMPUS_HIGHLIGHTS.map((ev) => ({
        ev,
        score: scoreMatch(trimmed, ev.title, `${ev.sub} ${ev.meta}`)
      }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map(({ ev }) => ({
          id: ev.id,
          label: ev.title,
          sub: ev.sub,
          icon: Compass,
          meta: ev.meta,
          run: () => {
            navigate('/student/campus');
            setTimeout(() => {
              const campusInput = document.getElementById('campusSearchInput');
              if (campusInput) {
                campusInput.value = ev.title;
                campusInput.dispatchEvent(new Event('input', { bubbles: true }));
              }
            }, 100);
          }
        }));

      if (matchedCampus.length > 0) {
        out.push({ title: 'Campus Life', items: matchedCampus });
      }
    }

    // 5. Quick Actions & Switch Portal
    const matchedActions = catalog.actions
      .map((item) => ({
        item,
        score: scoreMatch(trimmed, item.label, `${item.sub} ${item.keywords || ''}`)
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item);

    if (matchedActions.length > 0) {
      out.push({ title: 'Actions', items: matchedActions.slice(0, 5) });
    }

    // 6. Always offer "Ask Menty AI" directly for the typed query
    out.push({
      title: 'Menty AI',
      items: [
        {
          id: `ask-ai-${trimmed}`,
          label: `Ask Menty AI: “${trimmed}”`,
          sub: 'Open Menty Co-Pilot with this query pre-filled',
          icon: EyeMarkIcon,
          isAi: true,
          meta: 'Enter ↵',
          skipRecent: true,
          run: () => {
            if (typeof window.openAssistantModal === 'function') {
              window.openAssistantModal(trimmed);
            } else {
              clickSelector('[data-open-assistant], [data-mentor-page="ai-copilot"]');
              setTimeout(() => {
                const aiInput = document.getElementById('assistantInput');
                if (aiInput) {
                  aiInput.value = trimmed;
                  aiInput.focus();
                }
              }, 80);
            }
          }
        }
      ]
    });

    return out;
  }, [catalog, departments, navigate, query, recents, role, students]);

  // Flat list for keyboard indexing
  const flatItems = useMemo(() => {
    const list = [];
    sections.forEach((sec) => {
      sec.items.forEach((item) => list.push(item));
    });
    return list;
  }, [sections]);

  // Clamp activeIndex
  useEffect(() => {
    if (activeIndex >= flatItems.length) {
      setActiveIndex(Math.max(0, flatItems.length - 1));
    }
  }, [activeIndex, flatItems.length]);

  function executeItem(item) {
    if (!item) return;
    if (!item.skipRecent && item.id) {
      setRecents(saveRecent({ id: item.id, label: item.label }));
    }
    setOpen(false);

    const input = document.getElementById('topbarSearchInput');
    const clearBtn = document.getElementById('topbarSearchClear');
    if (input) {
      input.value = '';
      suppressNextInputRef.current = true;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.blur();
    }
    if (clearBtn) clearBtn.hidden = true;
    setQuery('');

    item.run?.();
  }

  // Keyboard navigation while open
  useEffect(() => {
    if (!open) return undefined;
    const input = document.getElementById('topbarSearchInput');
    if (!input) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (flatItems.length ? (prev + 1) % flatItems.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          flatItems.length ? (prev - 1 + flatItems.length) % flatItems.length : 0
        );
      } else if (e.key === 'Enter') {
        if (flatItems[activeIndex]) {
          e.preventDefault();
          executeItem(flatItems[activeIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        input.blur();
      }
    };

    input.addEventListener('keydown', onKeyDown);
    return () => input.removeEventListener('keydown', onKeyDown);
  }, [open, flatItems, activeIndex]);

  // Scroll active item into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector('[data-active="true"]');
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  if (!open || !popoverRect) return null;

  let runningIdx = 0;

  return createPortal(
    <div
      ref={popoverRef}
      className="menty-gsearch-popover"
      role="listbox"
      aria-label="Global search results"
      style={{
        top: `${popoverRect.top}px`,
        left: `${popoverRect.left}px`,
        width: `${popoverRect.width}px`
      }}
    >
      <div className="menty-gsearch-scroll" ref={listRef}>
        {sections.map((section, sIdx) => (
          <div key={section.title} className="menty-gsearch-section">
            {sIdx > 0 && <div className="menty-gsearch-divider" />}
            <div className="menty-gsearch-section-head">
              <span className="menty-gsearch-section-title">{section.title}</span>
              {section.isRecent && (
                <button
                  type="button"
                  className="menty-gsearch-clear-recent"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    try {
                      localStorage.removeItem(RECENT_STORAGE_KEY);
                    } catch {
                      // ignore storage errors
                    }
                    setRecents([]);
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            {section.items.map((item) => {
              const idx = runningIdx++;
              const isActive = idx === activeIndex;
              const Icon = item.icon || ArrowRight;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  data-active={isActive ? 'true' : 'false'}
                  className={`menty-gsearch-item${item.isAi ? ' menty-gsearch-item--ai' : ''}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => executeItem(item)}
                >
                  <span className="menty-gsearch-icon" aria-hidden="true">
                    <Icon size={item.isAi ? 20 : 15} />
                  </span>
                  <span className="menty-gsearch-copy">
                    <span className="menty-gsearch-label">{item.label}</span>
                    {item.sub && <span className="menty-gsearch-sub">{item.sub}</span>}
                  </span>
                  {item.meta && (
                    <span
                      className={`menty-gsearch-meta${item.metaRisk ? ' menty-gsearch-meta--risk' : ''}`}
                    >
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="menty-gsearch-footer">
        <div className="menty-gsearch-hints">
          <span className="menty-gsearch-hint">
            <span className="menty-gsearch-kbd">↑</span>
            <span className="menty-gsearch-kbd">↓</span>
            <span>Navigate</span>
          </span>
          <span className="menty-gsearch-hint">
            <span className="menty-gsearch-kbd">↵</span>
            <span>Open</span>
          </span>
          <span className="menty-gsearch-hint">
            <span className="menty-gsearch-kbd">Esc</span>
            <span>Close</span>
          </span>
        </div>
        <span className="menty-gsearch-role-tag">{role} workspace</span>
      </div>
    </div>,
    document.body
  );
}
