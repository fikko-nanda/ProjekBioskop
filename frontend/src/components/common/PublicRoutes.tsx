import React from 'react';
import { Navigate } from 'react-router-dom';

interface Props {
  children: React.ReactNode;
}

export const PublicRoute: React.FC<Props> = ({ children }) => {
  const token = localStorage.getItem('access_token') || localStorage.getItem('token');
  const role = localStorage.getItem('role');

  if (token) {
    return <Navigate to={role === 'admin' ? '/admin/dashboard' : '/movies'} replace />;
  }

  return <>{children}</>;
};