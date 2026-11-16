import { Navigate } from 'react-router-dom';
import RegistrationForm from '../components/forms/RegistrationForm.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { getDashboardPath } from '../services/authService.js';
import AuthLayout from '../layouts/AuthLayout.jsx';

export default function Signup() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (user) return <Navigate to={getDashboardPath(user)} replace />;
  return <AuthLayout><RegistrationForm /></AuthLayout>;
}
