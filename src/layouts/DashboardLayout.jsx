import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { getDashboardPath } from '../services/authService.js';
import { initializeWorkspace } from '../services/workspaceLoader.js';
import DeanConsole from '../components/dashboard/DeanConsole.jsx';
import InsightsWorkspace from '../components/dashboard/InsightsWorkspace.jsx';
import MessagesWorkspace from '../components/dashboard/MessagesWorkspace.jsx';
import MentorOverview from '../components/dashboard/MentorOverview.jsx';
import StudentPortal from '../components/dashboard/StudentPortal.jsx';
import ModalHost from '../components/common/ModalHost.jsx';
import Navbar from '../components/common/Navbar.jsx';
import Sidebar from '../components/common/Sidebar.jsx';

function getPersonaIdentifier(pathname) {
  if (pathname.startsWith('/student')) {
    return pathname.includes('ananya')
      ? 'ananya.sharma@student.university.edu'
      : 'meera.nair@student.university.edu';
  }
  if (pathname.startsWith('/dean')) return 'dean.jenkins@university.edu';
  if (pathname.startsWith('/mentor')) return 'arjun.kumar@university.edu';
  return null;
}

function activateRoute(pathname) {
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

  if (!pathname.startsWith('/mentor')) return;
  const hash = pathname.endsWith('/insights')
    ? '#insights'
    : pathname.endsWith('/messages')
      ? '#messages'
      : '#dashboard';
  if (window.location.hash !== hash) window.location.hash = hash;
}

export default function DashboardLayout({ authenticated }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, updateUser } = useAuth();

  useEffect(() => {
    if (!authenticated) return undefined;
    let active = true;
    let logoutButton;

    const handleLogout = async () => {
      const error = await signOut();
      if (error && typeof window.showMentyToast === 'function') {
        window.showMentyToast(error.message, 'error');
      }
      navigate('/login', { replace: true });
    };

    initializeWorkspace()
      .then(() => {
        if (!active) return;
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
  }, [authenticated, navigate, signOut]);

  useEffect(() => {
    if (!authenticated) return undefined;
    let active = true;
    const activate = () => {
      if (!active) return;
      const identifier = getPersonaIdentifier(location.pathname);
      const personaSelect = document.querySelector('#personaRoleSelect');

      if (identifier && personaSelect && personaSelect.value !== identifier) {
        personaSelect.value = identifier;
        personaSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }

      activateRoute(location.pathname);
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
      navigate(getDashboardPath(user), { replace: true });
    }

    window.addEventListener('menty:persona-changed', handlePersonaChange);
    return () => window.removeEventListener('menty:persona-changed', handlePersonaChange);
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
          <MentorOverview />
          <InsightsWorkspace />
          <MessagesWorkspace />
          <DeanConsole />
          <StudentPortal />
        </main>
      </div>
      <ModalHost />
    </div>
  );
}
