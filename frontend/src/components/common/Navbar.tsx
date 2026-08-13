import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { showAlert } from '../../utils/Alert';
import '../../styles/admin.css';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Daftar halaman auth di mana Navbar TIDAK boleh muncul
  const isAuthPage =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/forgot-password' ||
    location.pathname.startsWith('/reset-password');

  if (isAuthPage) {
    return null;
  }

  const token = localStorage.getItem('token') || localStorage.getItem('access_token');

  let username = localStorage.getItem('username') || '';
  let role = localStorage.getItem('role') || '';

  try {
    const rawUser = localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed.username) username = parsed.username;
      if (parsed.role) role = parsed.role;
    }
  } catch (e) {
    console.error('Gagal membaca data user:', e);
  }

  const isAdmin = role.toLowerCase() === 'admin';

  const handleLogout = () => {
    localStorage.clear();
    showAlert.success('Berhasil Logout!');
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link
        to={isAdmin ? '/admin/dashboard' : '/movies'}
        className="navbar-brand"
      >
        CINEMA APP
      </Link>

      <div className="navbar-menu">
        {token && (
          <>
            <span className="navbar-user-text">
              Halo, <strong>{username || 'Pengguna'}</strong> {role ? `(${role})` : ''}
            </span>

            {isAdmin ? (
              <>
                <Link to="/admin/dashboard" className="navbar-link">
                  Dashboard
                </Link>
                <Link to="/admin/scanner" className="navbar-link">
                  Scanner Tiket
                </Link>
                <Link to="/admin/add-movie" className="navbar-link">
                  Tambah Film
                </Link>
                <Link to="/admin/add-studio" className="navbar-link">
                  Tambah Studio
                </Link>
                <Link to="/admin/users" className="navbar-link">
                  Daftar User
                </Link>
                <Link to="/admin/history" className="navbar-link">
                  Laporan Tiket
                </Link>
              </>
            ) : (
              <>
                <Link to="/movies" className="navbar-link">
                  Katalog Film
                </Link>
                <Link to="/profile" className="navbar-link">
                  Profil Saya
                </Link>
              </>
            )}

            <button onClick={handleLogout} className="navbar-btn-logout">
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
};