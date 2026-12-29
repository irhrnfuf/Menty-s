import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { getDashboardPath } from '../services/authService.js';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import MainLayout from '../layouts/MainLayout.jsx';
import MentyLogo from '../components/common/MentyLogo.jsx';
import StudentPageChoreography from '../components/motion/StudentPageChoreography.jsx';

const Home = lazy(() => import('../pages/Home.jsx'));
const LandingPage = lazy(() => import('../pages/LandingPage.jsx'));
const Login = lazy(() => import('../pages/Login.jsx'));
const Signup = lazy(() => import('../pages/Signup.jsx'));
const Profile = lazy(() => import('../pages/Profile.jsx'));
const Settings = lazy(() => import('../pages/Settings.jsx'));
const StudentDashboard = lazy(() => import('../pages/StudentDashboard.jsx'));
const StudentProjectsPage = lazy(() => import('../pages/student/StudentProjectsPage.jsx'));
const StudentTasksPage = lazy(() => import('../pages/student/StudentTasksPage.jsx'));
const StudentNotesPage = lazy(() => import('../pages/student/StudentNotesPage.jsx'));
const StudentCalendarPage = lazy(() => import('../pages/student/StudentCalendarPage.jsx'));
const MentorDashboard = lazy(() => import('../pages/MentorDashboard.jsx'));
const DeanDashboard = lazy(() => import('../pages/DeanDashboard.jsx'));

function normalizeRole(role) {
  const r = String(role || '').toLowerCase();
  if (r.includes('dean')) return 'dean';
  if (r.includes('student')) return 'student';
  if (r.includes('mentor') || r.includes('faculty')) return 'mentor';
  return 'guest';
}

function RoleProtectedPage({ allowedRoles, children }) {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="route-loading" role="status" aria-live="polite">
        <MentyLogo size="md" subtitle="Verifying session" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const role = normalizeRole(user.role);
    if (!allowedRoles.includes(role)) {
      return <Navigate to={getDashboardPath(user)} replace />;
    }
  }
  return children;
}

export default function AppRoutes() {
  const { user, isLoading } = useAuth();

  return (
    <MainLayout>
      <StudentPageChoreography />
      <Suspense
        fallback={
          <div className="route-loading" role="status" aria-live="polite">
            <MentyLogo size="md" subtitle="Loading workspace" />
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/landing" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/mentor/*"
            element={
              <RoleProtectedPage allowedRoles={['mentor', 'dean']}>
                <>
                  <MentorDashboard />
                  <DashboardLayout authenticated={!isLoading && Boolean(user)} />
                </>
              </RoleProtectedPage>
            }
          />
          <Route
            path="/student/projects/:projectId"
            element={
              <RoleProtectedPage allowedRoles={['student']}>
                <StudentProjectsPage />
              </RoleProtectedPage>
            }
          />
          <Route
            path="/student/projects"
            element={
              <RoleProtectedPage allowedRoles={['student']}>
                <StudentProjectsPage />
              </RoleProtectedPage>
            }
          />
          <Route
            path="/student/tasks"
            element={
              <RoleProtectedPage allowedRoles={['student']}>
                <StudentTasksPage />
              </RoleProtectedPage>
            }
          />
          <Route
            path="/student/notes"
            element={
              <RoleProtectedPage allowedRoles={['student']}>
                <StudentNotesPage />
              </RoleProtectedPage>
            }
          />
          <Route
            path="/student/calendar"
            element={
              <RoleProtectedPage allowedRoles={['student']}>
                <StudentCalendarPage />
              </RoleProtectedPage>
            }
          />
          <Route
            path="/student/*"
            element={
              <RoleProtectedPage allowedRoles={['student']}>
                <>
                  <StudentDashboard />
                  <DashboardLayout authenticated={!isLoading && Boolean(user)} />
                </>
              </RoleProtectedPage>
            }
          />
          <Route
            path="/dean/*"
            element={
              <RoleProtectedPage allowedRoles={['dean']}>
                <>
                  <DeanDashboard />
                  <DashboardLayout authenticated={!isLoading && Boolean(user)} />
                </>
              </RoleProtectedPage>
            }
          />
          <Route
            path="/profile"
            element={
              <RoleProtectedPage>
                <>
                  <Profile />
                  <DashboardLayout authenticated={!isLoading && Boolean(user)} />
                </>
              </RoleProtectedPage>
            }
          />
          <Route
            path="/settings"
            element={
              <RoleProtectedPage>
                <>
                  <Settings />
                  <DashboardLayout authenticated={!isLoading && Boolean(user)} />
                </>
              </RoleProtectedPage>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </MainLayout>
  );
}
