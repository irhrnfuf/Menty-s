import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { getDashboardPath } from '../services/authService.js';
import { initializeWorkspace } from '../services/workspaceLoader.js';
import DeanConsole from '../components/dashboard/DeanConsole.jsx';
import InsightsWorkspace from '../components/dashboard/InsightsWorkspace.jsx';
import MessagesWorkspace from '../components/dashboard/MessagesWorkspace.jsx';
import CalendarWorkspace from '../components/dashboard/CalendarWorkspace.jsx';
import MentorOverview from '../components/dashboard/MentorOverview.jsx';
import StudentPortal from '../components/dashboard/StudentPortal.jsx';
import ModalHost from '../components/common/ModalHost.jsx';
import Navbar from '../components/common/Navbar.jsx';
import Sidebar from '../components/common/Sidebar.jsx';

function getPersonaIdentifier(pathname) {
  if (pathname.startsWith('/student')) {
    return 'meera.nair@student.university.edu';
  }
  if (pathname.startsWith('/dean')) return 'dean.jenkins@university.edu';
  if (pathname.startsWith('/mentor')) return 'arjun.kumar@university.edu';
  return null;
}

function activateRoute(pathname, options = {}) {
  if (pathname === '/settings') {
    const securityModal = document.querySelector('#securityGovernanceModal');
    if (securityModal?.hidden) {
      document.querySelector('.sidebar-bottom .nav-item[href="#settings"]')?.click();
    }
    return;
  }

  if (pathname.startsWith('/student')) {
    const section = pathname.split('/')[2] || 'home';
    if (section === 'messages') {
      document.querySelector('#navMessages')?.click();
      document.querySelectorAll('.student-main-nav .nav-item').forEach((item) => {
        item.classList.toggle('active', item.dataset.route === pathname);
      });
      return;
    }
    if (section === 'calendar') {
      document.querySelector('.student-main-nav .nav-item[href="#calendar"]')?.click();
      document.querySelectorAll('.student-main-nav .nav-item').forEach((item) => {
        item.classList.toggle('active', item.dataset.route === pathname);
      });
      return;
    }
    const tab = document.querySelector(`.hub-nav-tab[data-hub-tab="${section}"]`);
    if (tab) {
      tab.click();
      document.querySelectorAll('.student-main-nav .nav-item').forEach((item) => {
        item.classList.toggle('active', item.dataset.route === pathname);
      });
    }
    return;
  }

  if (pathname === '/mentor/students' || pathname === '/mentor/meetings') {
    const modalId = pathname.endsWith('/students')
      ? '#metricModalActiveMentees'
      : '#metricModalMeetingsToday';
    const modal = document.querySelector(modalId);
    if (modal?.hidden) {
      const href = pathname.endsWith('/students') ? '#students' : '#meetings';
      document.querySelector(`.main-nav .nav-item[href="${href}"]`)?.click();
    }
    return;
  }

  if (pathname === '/dean/calendar') {
    document.querySelector('.dean-main-nav .nav-item[href="#calendar"]')?.click();
    return;
  }

  if (pathname === '/dean' || pathname === '/dean/') {
    if (!options?.skipDeanHomeReset) {
      document.querySelector('.dean-main-nav [data-dean-page="home"]')?.click();
    }
    return;
  }

  if (!pathname.startsWith('/mentor')) return;
  const hash = pathname.endsWith('/insights')
    ? '#insights'
    : pathname.endsWith('/messages')
      ? '#messages'
      : pathname.endsWith('/calendar')
        ? '#calendar'
        : '#dashboard';
  if (window.location.hash !== hash) window.location.hash = hash;
}

export default function DashboardLayout({ authenticated }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut, updateUser } = useAuth();
  const roleStr = String(user?.role || '').toLowerCase();
  const isDean = roleStr.includes('dean');
  const isStudent = roleStr.includes('student');
  const isMentorOrDean = !isStudent;
  const navigateRef = useRef(navigate);
  const signOutRef = useRef(signOut);
  const skipNextDeanHomeResetRef = useRef(false);

  useEffect(() => {
    navigateRef.current = navigate;
    signOutRef.current = signOut;
  }, [navigate, signOut]);

  useEffect(() => {
    if (!authenticated) return undefined;
    if (window.__mentyWorkspaceInitialized) {
      window.location.reload();
      return undefined;
    }
    let active = true;
    let logoutButton;

    const handleLogout = async () => {
      const error = await signOutRef.current();
      if (error && typeof window.showMentyToast === 'function') {
        window.showMentyToast(error.message, 'error');
      }
      navigateRef.current('/login', { replace: true });
    };

    initializeWorkspace()
      .then(() => {
        if (!active) return;
        window.__mentyWorkspaceInitialized = true;
        logoutButton = document.querySelector('#logoutBtn');
        logoutButton?.addEventListener('click', handleLogout);
      })
      .catch((error) => {
        if (active) console.error('The Menty workspace could not be initialized.', error);
      });

    return () => {
      active = false;
      logoutButton?.removeEventListener('click', handleLogout);
    };
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated) return undefined;
    let active = true;
    const activate = () => {
      if (!active) return;
      const personaSelect = document.querySelector('#personaRoleSelect');
      if (personaSelect) {
        const switcherWrap = personaSelect.closest('.persona-switcher-wrap') || personaSelect.parentElement;
        if (switcherWrap) switcherWrap.style.display = '';
        const identifier = getPersonaIdentifier(location.pathname);
        if (identifier && personaSelect.value !== identifier) {
          personaSelect.value = identifier;
          personaSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }

      const skipDeanHomeReset = skipNextDeanHomeResetRef.current;
      skipNextDeanHomeResetRef.current = false;
      activateRoute(location.pathname, { skipDeanHomeReset });
    };

    initializeWorkspace()
      .then(activate)
      .catch((error) => {
        if (active) console.error('The Menty workspace route could not be activated.', error);
      });
    return () => {
      active = false;
    };
  }, [authenticated, location.pathname]);

  useEffect(() => {
    function handlePersonaChange(event) {
      const user = event.detail;
      if (!user) return;
      updateUser(user);
      const targetPath = getDashboardPath(user);
      if (!window.location.pathname.startsWith(targetPath)) {
        navigate(targetPath, { replace: true });
      }
    }

    window.addEventListener('menty:persona-changed', handlePersonaChange);
    const handleDeanSyncRoute = (ev) => {
      const nextPath = ev?.detail?.path || '/dean';
      if (ev?.detail?.preserveModule) {
        skipNextDeanHomeResetRef.current = true;
      }
      if (window.location.pathname !== nextPath) {
        navigate(nextPath, { replace: true });
      }
    };
    window.addEventListener('menty:dean-sync-route', handleDeanSyncRoute);
    return () => {
      window.removeEventListener('menty:persona-changed', handlePersonaChange);
      window.removeEventListener('menty:dean-sync-route', handleDeanSyncRoute);
    };
  }, [navigate, updateUser]);

  function handleNavigation(event) {
    const anchor = event.target.closest?.('a[data-route]');
    if (!anchor) return;
    event.preventDefault();
    navigate(anchor.dataset.route);
  }

  return (
    <div
      className="workspace-root"
      onClickCapture={handleNavigation}
      style={{ display: authenticated ? 'contents' : 'none' }}
    >
      <div className="app-shell" style={{ display: authenticated ? undefined : 'none' }}>
        <Sidebar />
        <main>
          <Navbar />
          {isMentorOrDean && <MentorOverview />}
          {isMentorOrDean && <InsightsWorkspace />}
          <MessagesWorkspace />
          <CalendarWorkspace />
          {isDean && <DeanConsole />}
          {isStudent && <StudentPortal />}
        </main>
      </div>
      <ModalHost />
    </div>
  );
}
