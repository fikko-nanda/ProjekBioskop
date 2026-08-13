import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { Catalog } from './pages/user/Catalog';
import { SeatSelection } from './pages/user/SeatSelection';
import { Profile } from './pages/user/Profile';
import { Dashboard as Dashboard } from './pages/admin/Dasboard';
import { AddMovie } from './pages/admin/AddMovie';
import { ProtectedRoute } from './components/common/ProtectRoutes';
import { Navbar } from './components/common/Navbar';
import { AdminBookingHistory } from './pages/admin/AdminBookingHistory';
import { AddStudio } from './pages/admin/AddStudio';
import { UserList } from './pages/admin/UserList';
import { ForgotPassword } from './pages/auth/ForgotPassword';
import { ResetPassword } from './pages/auth/ResetPassword';
import {PublicRoute} from './components/common/PublicRoutes'
import { AdminScanner } from './pages/admin/AdminScanner';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors theme="dark" duration={3000} />
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Rute Auth */}
       <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
       <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
       <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
       <Route path="/reset-password/:uidb64/:token" element={<ResetPassword />} />

        {/* Rute User */}
        <Route path="/movies" element={<ProtectedRoute allowedRole="user"><Catalog /></ProtectedRoute>} />        <Route path="/seats/:showtimeId" element={<ProtectedRoute allowedRole="user"><SeatSelection /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        {/* Rute Admin */}
        <Route path="/admin/dashboard" element={<ProtectedRoute allowedRole="admin"><Dashboard /></ProtectedRoute>} />
        <Route path="/admin/add-movie" element={<ProtectedRoute allowedRole="admin"><AddMovie /></ProtectedRoute>} />
        <Route path="/admin/history" element={<ProtectedRoute allowedRole="admin"><AdminBookingHistory /></ProtectedRoute>} />
        <Route path="/admin/add-studio" element={<ProtectedRoute allowedRole="admin"><AddStudio /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute allowedRole="admin"><UserList /></ProtectedRoute>} />
        <Route path="/admin/scanner" element={<AdminScanner />} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;