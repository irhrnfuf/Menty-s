import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import MainLayout from '../layouts/MainLayout.jsx';
import Home from '../pages/Home.jsx';
import Login from '../pages/Login.jsx';
import Profile from '../pages/Profile.jsx';
import Signup from '../pages/Signup.jsx';
import DeanDashboard from '../pages/DeanDashboard.jsx';
import MentorDashboard from '../pages/MentorDashboard.jsx';
import Settings from '../pages/Settings.jsx';
import StudentDashboard from '../pages/StudentDashboard.jsx';

function ProtectedPage({ children }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="route-loading" role="status">Loading Menty...</div>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function AppRoutes() {
  const { user, isLoading } = useAuth();

  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/mentor/*"
          element={<ProtectedPage><MentorDashboard /></ProtectedPage>}
        />
        <Route
          path="/student/*"
          element={<ProtectedPage><StudentDashboard /></ProtectedPage>}
        />
        <Route
          path="/dean/*"
          element={<ProtectedPage><DeanDashboard /></ProtectedPage>}
        />
        <Route
          path="/profile"
          element={<ProtectedPage><Profile /></ProtectedPage>}
        />
        <Route
          path="/settings"
          element={<ProtectedPage><Settings /></ProtectedPage>}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <DashboardLayout authenticated={!isLoading && Boolean(user)} />
    </MainLayout>
  );
}
