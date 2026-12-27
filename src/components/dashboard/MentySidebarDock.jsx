'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  CheckSquare,
  Compass,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  MessageSquare,
  Settings,
  ShieldAlert,
  Stamp,
  TrendingUp,
  UserCheck,
  Users
} from 'lucide-react';
import { Dock, DockIcon, DockItem, DockLabel } from '../core/dock.jsx';
import { MENTY_SERIF_M_PATH } from '../common/MentyLogo.jsx';
import CharacterAvatarSvg from '../common/CharacterAvatarSvg.jsx';
import { useStudentAvatar } from '../../hooks/useStudentAvatar.js';
import './menty-sidebar-dock.css';

function EyeTrackerMiniIcon() {
  return (
    <svg className="msd-eyetracker-svg" viewBox="0 0 100 100" aria-hidden="true">
      <path
        d="M30 6 H70 A24 24 0 0 1 94 30 V70 A24 24 0 0 1 70 94 H30 A24 24 0 0 1 6 70 V30 A24 24 0 0 1 30 6 Z"
        fill="currentColor"
      />
      <rect x="33" y="38" width="12" height="22" rx="6" className="msd-eyetracker-eye" />
      <rect x="55" y="38" width="12" height="22" rx="6" className="msd-eyetracker-eye" />
    </svg>
  );
}

const PERSONA_NAV = {
  student: [
    {
      id: 'student-home',
      title: 'Overview',
      selector: '.student-main-nav a[data-route="/student"]',
      icon: LayoutDashboard
    },
    {
      id: 'student-academics',
      title: 'My Academics',
      selector: '.student-main-nav a[data-route="/student/academics"]',
      icon: GraduationCap
    },
    {
      id: 'student-productivity',
      title: 'Productivity & Focus',
      selector: '.student-main-nav a[data-route="/student/productivity"]',
      icon: CheckSquare,
      orbKey: 'student-productivity'
    },
    {
      id: 'student-campus',
      title: 'Campus Life',
      selector: '.student-main-nav a[data-route="/student/campus"]',
      icon: Compass
    },
    {
      id: 'student-career',
      title: 'Career & Skills',
      selector: '.student-main-nav a[data-route="/student/career"]',
      icon: Briefcase
    },
    {
      id: 'student-services',
      title: 'Student Services',
      selector: '.student-main-nav a[data-route="/student/services"]',
      icon: FileText
    },
    {
      id: 'student-mentor',
      title: 'My Mentor',
      selector: '.student-main-nav a[data-route="/student/mentor"]',
      icon: UserCheck
    },
    {
      id: 'student-messages',
      title: 'Messages',
      selector: '.student-main-nav a[data-route="/student/messages"]',
      badgeSelector: '#studentMessagesNavBadge',
      icon: MessageSquare
    },
    {
      id: 'student-copilot',
      title: 'Menty Co-Pilot',
      selector: '.student-main-nav a[data-open-assistant]',
      isCopilot: true,
      dividerBefore: true
    }
  ],
  mentor: [
    {
      id: 'mentor-home',
      title: 'Dashboard',
      selector: '.mentor-main-nav a[data-mentor-page="home"]',
      icon: LayoutDashboard
    },
    {
      id: 'mentor-students',
      title: 'My Students',
      selector: '.mentor-main-nav a[href="#students"]',
      badgeSelector: '.mentor-main-nav a[href="#students"] .badge',
      icon: Users
    },
    {
      id: 'mentor-meetings',
      title: 'Meetings',
      selector: '.mentor-main-nav a[href="#meetings"]',
      icon: CalendarClock
    },
    {
      id: 'mentor-calendar',
      title: 'Calendar',
      selector: '.mentor-main-nav a[href="#calendar"]',
      icon: Calendar
    },
    {
      id: 'mentor-insights',
      title: 'Insights',
      selector: '.mentor-main-nav a[href="#insights"]',
      icon: TrendingUp
    },
    {
      id: 'mentor-messages',
      title: 'Messages',
      selector: '.mentor-main-nav a[href="#messages"]',
      badgeSelector: '#messagesNavBadge',
      icon: MessageSquare
    },
    {
      id: 'mentor-copilot',
      title: 'Menty Co-Pilot',
      selector: '.mentor-main-nav a[data-mentor-page="ai-copilot"]',
      isCopilot: true,
      dividerBefore: true
    }
  ],
  dean: [
    {
      id: 'dean-home',
      title: 'Dashboard',
      selector: '.dean-main-nav a[data-dean-page="home"]',
      icon: LayoutDashboard
    },
    {
      id: 'dean-calendar',
      title: 'Calendar',
      selector: '.dean-main-nav a[data-route="/dean/calendar"]',
      icon: Calendar
    },
    {
      id: 'dean-analytics',
      title: 'Performance Analytics',
      selector: '.dean-main-nav a[data-dean-page="analytics"]',
      icon: LineChart,
      orbKey: 'dean-analytics',
      dividerBefore: true
    },
    {
      id: 'dean-departments',
      title: 'Department Management',
      selector: '.dean-main-nav a[data-dean-page="departments"]',
      icon: Building2
    },
    {
      id: 'dean-interventions',
      title: 'Intervention Centre',
      selector: '.dean-main-nav a[data-dean-page="interventions"]',
      icon: ShieldAlert
    },
    {
      id: 'dean-activity',
      title: 'Activity & Seals',
      selector: '.dean-main-nav a[data-dean-page="activity"]',
      icon: Stamp
    }
  ]
};

function detectPersona() {
  if (typeof document === 'undefined') return 'student';
  const studentNav = document.querySelector('.student-main-nav');
  const deanNav = document.querySelector('.dean-main-nav');
  const mentorNav = document.querySelector('.mentor-main-nav');
  if (deanNav && deanNav.style.display !== 'none') return 'dean';
  if (studentNav && studentNav.style.display !== 'none') return 'student';
  if (mentorNav && mentorNav.style.display !== 'none') return 'mentor';
  const path = window.location.pathname;
  if (path.startsWith('/dean')) return 'dean';
  if (path.startsWith('/mentor')) return 'mentor';
  return 'student';
}

function resolveStudentActiveIdFromPath(pathname) {
  const path = (pathname || '').replace(/\/+$/, '') || '/';
  if (path === '/student') return 'student-home';
  if (path.startsWith('/student/academics')) return 'student-academics';
  if (
    path.startsWith('/student/productivity') ||
    path.startsWith('/student/projects') ||
    path.startsWith('/student/tasks') ||
    path.startsWith('/student/notes') ||
    path.startsWith('/student/calendar')
  ) {
    return 'student-productivity';
  }
  if (path.startsWith('/student/campus')) return 'student-campus';
  if (path.startsWith('/student/career')) return 'student-career';
  if (path.startsWith('/student/services')) return 'student-services';
  if (path.startsWith('/student/mentor')) return 'student-mentor';
  if (path.startsWith('/student/messages')) return 'student-messages';
  if (path.startsWith('/student/settings')) return 'settings';
  return null;
}

function readDockSnapshot() {
  const persona = detectPersona();
  const items = PERSONA_NAV[persona] || PERSONA_NAV.student;
  let activeId = items[0]?.id || '';
  const badges = {};

  items.forEach((item) => {
    const el = document.querySelector(item.selector);
    if (el?.classList.contains('active')) {
      activeId = item.id;
    }
    if (item.badgeSelector) {
      const b = document.querySelector(item.badgeSelector);
      if (b && b.style.display !== 'none') {
        const txt = (b.textContent || '').trim();
        if (txt && txt !== '0') badges[item.id] = txt;
      }
    }
  });

  if (persona === 'student' && typeof window !== 'undefined') {
    const pathActiveId = resolveStudentActiveIdFromPath(window.location.pathname);
    if (pathActiveId) {
      activeId = pathActiveId;
    }
  }

  const settingsEl = document.querySelector('.sidebar-bottom a[href="#settings"]');
  if (settingsEl?.classList.contains('active')) {
    activeId = 'settings';
  }

  const sidebar = document.getElementById('sidebar');
  const expanded = Boolean(sidebar?.classList.contains('is-dock-expanded'));
  const userName = (document.getElementById('sidebarUserName')?.textContent || '').trim() ||
    (persona === 'dean' ? 'Dr. Sarah Jenkins' : persona === 'mentor' ? 'Arjun Kumar' : 'Meera Nair');
  const userRole = (document.getElementById('sidebarUserRole')?.textContent || '').trim() ||
    (persona === 'dean' ? 'Dean of Academic Affairs' : persona === 'mentor' ? 'Faculty mentor' : 'BCA Sem 4');
  const userInitials = (document.getElementById('sidebarUserAvatar')?.textContent || '').trim() ||
    (persona === 'dean' ? 'SJ' : persona === 'mentor' ? 'AK' : 'MN');

  return { persona, activeId, badges, expanded, userName, userRole, userInitials };
}

export default function MentySidebarDock() {
  const location = useLocation();
  const [mountEl, setMountEl] = useState(null);
  const [snap, setSnap] = useState(readDockSnapshot);
  const [mentorDrag, setMentorDrag] = useState(null);
  const mentorDragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const { avatar } = useStudentAvatar(null);

  useEffect(() => {
    setSnap(readDockSnapshot());
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const syncMount = () => {
      const sidebar = document.getElementById('sidebar');
      if (!sidebar) return;
      let host = document.getElementById('mentySidebarDockMount');
      if (!host) {
        host = document.createElement('div');
        host.id = 'mentySidebarDockMount';
        host.className = 'msd-host';
        sidebar.appendChild(host);
      }
      sidebar.classList.add('has-apple-dock');
      document.querySelector('.app-shell')?.classList.add('has-apple-dock');
      setMountEl((prev) => (prev === host ? prev : host));
      setSnap(readDockSnapshot());
    };

    syncMount();
    const interval = window.setInterval(syncMount, 450);

    const sidebar = document.getElementById('sidebar');
    let observer = null;
    if (sidebar && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        setSnap(readDockSnapshot());
      });
      observer.observe(sidebar, {
        attributes: true,
        subtree: true,
        childList: true,
        attributeFilter: ['class', 'style']
      });
    }

    return () => {
      window.clearInterval(interval);
      observer?.disconnect();
    };
  }, []);

  if (!mountEl) return null;

  const navItems = PERSONA_NAV[snap.persona] || PERSONA_NAV.student;

  const handleItemClick = (item, e) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (item.orbKey === 'student-productivity') {
      e.preventDefault();
      e.stopPropagation();
      window.dispatchEvent(new CustomEvent('menty:toggle-student-productivity-orbs'));
      return;
    }
    if (item.orbKey === 'dean-analytics') {
      e.preventDefault();
      e.stopPropagation();
      window.dispatchEvent(new CustomEvent('menty:toggle-dean-analytics-orbs'));
      return;
    }
    const targetLink = document.querySelector(item.selector);
    if (targetLink) {
      targetLink.click();
    }
  };

  const handleDockItemPointerDown = (item, e) => {
    const isMentorDraggable = snap.persona === 'mentor' && item.id !== 'mentor-home';
    const isStudentCopilot = snap.persona === 'student' && item.id === 'student-copilot';
    if (!isMentorDraggable && !isStudentCopilot) return;
    if (e.button !== 0) return;
    mentorDragRef.current = {
      item,
      persona: snap.persona,
      startX: e.clientX,
      startY: e.clientY,
      dragging: false
    };

    const onMove = (ev) => {
      const sess = mentorDragRef.current;
      if (!sess) return;
      const dist = Math.hypot(ev.clientX - sess.startX, ev.clientY - sess.startY);
      if (!sess.dragging && dist > 6) {
        sess.dragging = true;
      }
      if (sess.dragging) {
        setMentorDrag({
          item: sess.item,
          x: ev.clientX,
          y: ev.clientY,
          ready: ev.clientX > 80
        });
      }
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };

    const onUp = (ev) => {
      cleanup();
      const sess = mentorDragRef.current;
      mentorDragRef.current = null;
      setMentorDrag(null);
      if (sess?.dragging) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 120);
        if (ev.clientX > 80) {
          if (sess.persona === 'student') {
            window.dispatchEvent(new CustomEvent('menty:student-drop-copilot'));
          } else {
            window.dispatchEvent(
              new CustomEvent('menty:mentor-drop-widget', { detail: { id: sess.item.id } })
            );
          }
        }
      }
    };

    const onCancel = () => {
      cleanup();
      mentorDragRef.current = null;
      setMentorDrag(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  const handleBrandClick = () => {
    const first = navItems[0];
    const targetLink = first ? document.querySelector(first.selector) : null;
    if (targetLink) targetLink.click();
  };

  const handleSettingsClick = () => {
    const link = document.querySelector('.sidebar-bottom a[href="#settings"]');
    if (link) link.click();
  };

  const handleProfileClick = () => {
    window.dispatchEvent(new CustomEvent('menty:open-profile-modal'));
  };

  return createPortal(
    <div className={`msd-rail ${snap.expanded ? 'is-expanded' : ''}`}>
      <Dock
        orientation="vertical"
        expanded={snap.expanded}
        baseSize={34}
        magnification={44}
        distance={108}
        className="msd-dock-surface"
      >
        {/* Brand Home Button — New #5 Condensed Editorial Serif M */}
        <DockItem
          onClick={handleBrandClick}
          ariaLabel="Menty Home"
          title="Menty"
          className="msd-brand-item"
        >
          <DockIcon>
            <svg viewBox="0 0 32 32" width="22" height="22" fill="none" aria-hidden="true">
              <path d={MENTY_SERIF_M_PATH} fill="currentColor" />
            </svg>
          </DockIcon>
          <DockLabel>Menty</DockLabel>
        </DockItem>

        <span className="msd-divider msd-brand-divider" role="separator" aria-hidden="true" />

        {/* Persona Navigation Items */}
        {navItems.map((item) => {
          const IconComp = item.icon;
          const isActive = snap.activeId === item.id;
          const badge = snap.badges[item.id] || null;
          const dataAttributes = item.orbKey ? { 'data-dock-orb': item.orbKey } : {};
          return (
            <div key={item.id} className="msd-item-slot">
              {item.dividerBefore && (
                <span className="msd-divider" role="separator" aria-hidden="true" />
              )}
              <DockItem
                active={isActive}
                badge={badge}
                onClick={(e) => handleItemClick(item, e)}
                onPointerDown={(e) => handleDockItemPointerDown(item, e)}
                ariaLabel={
                  (snap.persona === 'mentor' && item.id !== 'mentor-home') ||
                  (snap.persona === 'student' && item.id === 'student-copilot')
                    ? `${item.title} — click to open, or drag into workspace`
                    : item.title
                }
                title={item.title}
                dataAttributes={dataAttributes}
                className={item.isCopilot ? 'is-copilot-item' : ''}
              >
                <DockIcon>
                  {item.isCopilot ? (
                    <EyeTrackerMiniIcon />
                  ) : (
                    <IconComp className="msd-lucide" strokeWidth={1.85} />
                  )}
                </DockIcon>
                <DockLabel>{item.title}</DockLabel>
              </DockItem>
            </div>
          );
        })}

        <span className="msd-spacer" aria-hidden="true" />
        <span className="msd-divider" role="separator" aria-hidden="true" />

        {/* Bottom Utility Actions */}
        <DockItem
          active={snap.activeId === 'settings'}
          onClick={handleSettingsClick}
          ariaLabel="Settings"
          title="Settings"
        >
          <DockIcon>
            <Settings className="msd-lucide" strokeWidth={1.85} />
          </DockIcon>
          <DockLabel>Settings</DockLabel>
        </DockItem>

        {snap.expanded ? (
          <button
            type="button"
            className="msd-profile-card"
            onClick={handleProfileClick}
            aria-label={`${snap.userName} — Edit profile, customize avatar, or sign out`}
          >
            <span className="msd-profile-card-avatar" aria-hidden="true">
              {snap.persona === 'student' ? (
                <span className="msd-avatar-circle">
                  <CharacterAvatarSvg config={avatar} className="msd-avatar-svg" />
                </span>
              ) : (
                <span className="msd-avatar-initials">{snap.userInitials}</span>
              )}
            </span>
            <span className="msd-profile-card-meta">
              <strong>{snap.userName}</strong>
              <small>{snap.userRole}</small>
            </span>
          </button>
        ) : (
          <DockItem
            onClick={handleProfileClick}
            ariaLabel={`${snap.userName} — Profile, avatar & sign out`}
            className="msd-profile-item"
          >
            <DockIcon className="msd-profile-icon-wrap">
              {snap.persona === 'student' ? (
                <span className="msd-avatar-circle">
                  <CharacterAvatarSvg config={avatar} className="msd-avatar-svg" />
                </span>
              ) : (
                <span className="msd-avatar-initials">{snap.userInitials}</span>
              )}
            </DockIcon>
            <DockLabel>{snap.userName} · Profile</DockLabel>
          </DockItem>
        )}
      </Dock>
      {mentorDrag &&
        createPortal(
          <div
            className={`msd-mentor-drag-ghost ${mentorDrag.ready ? 'is-ready' : ''}`}
            style={{ transform: `translate3d(${mentorDrag.x}px, ${mentorDrag.y}px, 0)` }}
          >
            <span>{mentorDrag.item.title}</span>
            <small>{mentorDrag.ready ? 'Release to place' : 'Drag right'}</small>
          </div>,
          document.body
        )}
    </div>,
    mountEl
  );
}
