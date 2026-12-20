import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    const map = {
      customer: '/dashboard',
      restaurant_owner: '/restaurant/dashboard',
      delivery_partner: '/delivery/dashboard',
      admin: '/admin/dashboard',
    };
    return <Navigate to={map[user.role] || '/'} replace />;
  }
  return children;
};

export default PublicRoute;
