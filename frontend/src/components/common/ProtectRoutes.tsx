import React from 'react';
import { Navigate } from 'react-router-dom';

interface Props {
  children: React.ReactNode;
  allowedRole?: 'admin' | 'user';
}

export const ProtectedRoute: React.FC<Props> = ({ children, allowedRole }) => {
  // Cek access_token atau token biasa
  const token = localStorage.getItem('access_token') || localStorage.getItem('token');
  const role = localStorage.getItem('role');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && role !== allowedRole) {
    return <Navigate to={role === 'admin' ? '/admin/dashboard' : '/movies'} replace />;
  }

  return <>{children}</>;
};