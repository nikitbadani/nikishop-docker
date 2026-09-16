import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from './Spinner';

export default function ProtectedRoute() {
  const { isAuthenticated, checkingAuth } = useAuth();

  if (checkingAuth) return <Spinner full />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Outlet />;
}
