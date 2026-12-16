import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { hasPermission } from '../utils/permissionUtils';

const ProtectedRoute = ({ permission }) => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Permission check (supports single string or array of allowed permissions)
  if (permission) {
    const allowed = Array.isArray(permission)
      ? permission.some((p) => hasPermission(p))
      : hasPermission(permission);
    if (!allowed) {
      return <Navigate to="/access-denied" replace />;
    }
  }

  return <Outlet />; // Will render the nested components
};

export default ProtectedRoute;
