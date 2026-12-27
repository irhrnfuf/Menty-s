'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { Breadcrumbs, BreadcrumbItem } from '@astryxdesign/core/Breadcrumbs';
import {
  BarChart3,
  Calendar,
  GraduationCap,
  Home,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  Target,
  Users
} from 'lucide-react';

const ROLE_META = {
  mentor: {
    label: 'Mentor',
    homePath: '/mentor',
    icon: Users
  },
  student: {
    label: 'Student',
    homePath: '/student',
    icon: GraduationCap
  },
  dean: {
    label: 'Dean',
    homePath: '/dean',
    icon: ShieldCheck
  }
};

function detectRole(pathname, userRole = '') {
  if (typeof document !== 'undefined') {
    const mentorNav = document.querySelector('.mentor-main-nav');
    const studentNav = document.querySelector('.student-main-nav');
    const deanNav = document.querySelector('.dean-main-nav');
    if (mentorNav && mentorNav.style.display !== 'none') return 'mentor';
    if (studentNav && studentNav.style.display !== 'none') return 'student';
    if (deanNav && deanNav.style.display !== 'none') return 'dean';
  }
  if (pathname.startsWith('/student')) return 'student';
  if (pathname.startsWith('/dean')) return 'dean';
  if (pathname.startsWith('/mentor')) return 'mentor';
  const r = String(userRole || '').toLowerCase();
  if (r.includes('dean')) return 'dean';
  if (r.includes('student')) return 'student';
  return 'mentor';
}

function renderSectionIcon(label) {
  const lower = String(label || '').toLowerCase();
  if (lower.includes('productivity') || lower.includes('focus')) return <Target size={14} strokeWidth={1.8} />;
  if (lower.includes('academic')) return <GraduationCap size={14} strokeWidth={1.8} />;
  if (lower.includes('calendar')) return <Calendar size={14} strokeWidth={1.8} />;
  if (lower.includes('message')) return <MessageSquare size={14} strokeWidth={1.8} />;
  if (lower.includes('insight') || lower.includes('analytic')) return <BarChart3 size={14} strokeWidth={1.8} />;
  if (lower.includes('dean')) return <ShieldCheck size={14} strokeWidth={1.8} />;
  return <LayoutDashboard size={14} strokeWidth={1.8} />;
}

export default function MentyBreadcrumb() {
  const [hostEl, setHostEl] = useState(null);
  const [crumbLabel, setCrumbLabel] = useState('Dashboard');
  const [activeRole, setActiveRole] = useState(() => detectRole(window.location.pathname, ''));
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const userRole = user?.role || '';

  useEffect(() => {
    const syncHost = () => {
      const el = document.getElementById('mentyBreadcrumbMount');
      setHostEl((prev) => (prev === el ? prev : el));
    };
    syncHost();
    const id = setInterval(syncHost, 400);
    return () => clearInterval(id);
  }, []);

  const syncCrumbLabel = useCallback(() => {
    const role = detectRole(location.pathname, userRole);
    setActiveRole(role);
    if (role === 'student') {
      if (location.pathname.includes('/productivity')) {
        setCrumbLabel('Productivity & Focus');
        return;
      }
      if (location.pathname.includes('/career')) {
        setCrumbLabel('Career & Skills');
        return;
      }
      if (location.pathname.includes('/services')) {
        setCrumbLabel('Student Services');
        return;
      }
      if (location.pathname.includes('/campus')) {
        setCrumbLabel('Campus Life');
        return;
      }
      if (location.pathname.includes('/mentor')) {
        setCrumbLabel('My Mentor');
        return;
      }
      if (location.pathname.includes('/academics')) {
        setCrumbLabel('My Academics');
        return;
      }
      if (location.pathname.includes('/messages')) {
        setCrumbLabel('Messages');
        return;
      }
      if (location.pathname.includes('/calendar')) {
        setCrumbLabel('Calendar');
        return;
      }
      const activeTab = document.querySelector('#studentHubView .hub-tab-btn.active');
      const tabText = activeTab?.textContent?.trim();
      setCrumbLabel(tabText || 'Overview');
      return;
    }

    const el = document.querySelector('.topbar-left > .crumb');
    const txt = el?.textContent?.trim();
    if (txt) {
      setCrumbLabel(txt);
    } else if (location.pathname.includes('insights')) {
      setCrumbLabel('Insights');
    } else if (location.pathname.startsWith('/dean')) {
      setCrumbLabel("Dean's Dashboard");
    } else {
      setCrumbLabel('Dashboard');
    }
  }, [location.pathname]);

  useEffect(() => {
    const rafId = requestAnimationFrame(syncCrumbLabel);
    const crumbEl = document.querySelector('.topbar-left > .crumb');
    const studentHub = document.getElementById('studentHubView');
    const sidebar = document.getElementById('sidebar');
    const observer = new MutationObserver(syncCrumbLabel);
    if (crumbEl) observer.observe(crumbEl, { childList: true, characterData: true, subtree: true });
    if (studentHub) observer.observe(studentHub, { attributes: true, subtree: true, attributeFilter: ['class', 'hidden'] });
    if (sidebar) observer.observe(sidebar, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [syncCrumbLabel, location.pathname, location.hash]);

  if (!hostEl) return null;

  const role = activeRole || detectRole(location.pathname, userRole);
  const meta = ROLE_META[role];
  const RoleIcon = meta.icon;

  const handleNav = (e, path) => {
    e.preventDefault();
    navigate(path);
  };

  return createPortal(
    <div className="wm-breadcrumb-bar">
      <Breadcrumbs>
        <BreadcrumbItem
          href={meta.homePath}
          onClick={(e) => handleNav(e, meta.homePath)}
          startIcon={<Home size={14} strokeWidth={1.8} />}
        >
          Home
        </BreadcrumbItem>
        <BreadcrumbItem
          href={meta.homePath}
          onClick={(e) => handleNav(e, meta.homePath)}
          startIcon={<RoleIcon size={14} strokeWidth={1.8} />}
        >
          {meta.label}
        </BreadcrumbItem>
        <BreadcrumbItem
          isCurrent
          startIcon={renderSectionIcon(crumbLabel)}
        >
          {crumbLabel}
        </BreadcrumbItem>
      </Breadcrumbs>
    </div>,
    hostEl
  );
}
