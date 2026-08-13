import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AxiosError } from 'axios';
import api from '../../api/axios';
import { showAlert } from '../../utils/Alert';
import { LoadingOverlay } from '../../components/common/LoadingOverlay';
import '../../styles/auth.css';

export const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await api.post('/auth/login/', { username, password });
          
      localStorage.setItem('access_token', res.data.access);
      localStorage.setItem('token', res.data.access);
      localStorage.setItem('refresh_token', res.data.refresh);

      const userData = { username: res.data.username, role: res.data.role };
      localStorage.setItem('user', JSON.stringify(userData));
      localStorage.setItem('role', res.data.role);
      localStorage.setItem('username', res.data.username);

      showAlert.success(`Selamat datang kembali, ${res.data.username}!`);

      if (res.data.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/movies');
      }
    } catch (err) {
      const error = err as AxiosError<{ detail?: string; error?: string }>;

      if (error.response?.status === 401) {
        showAlert.error('Username atau password salah.');
      } else {
        const errorMsg = error.response?.data?.detail || error.response?.data?.error || 'Terjadi kesalahan pada server.';
        showAlert.error(errorMsg);
      }
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">CINEMA APP</h1>
        <p className="auth-subtitle">Masuk ke akun Anda untuk memesan tiket</p>

        <form onSubmit={handleLogin} className="auth-form">
          <div className="auth-form-group">
            <label className="auth-label">Username</label>
            <input 
              type="text" 
              className="auth-input"
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
              required 
              disabled={isSubmitting}
              placeholder="Masukkan username"
            />
          </div>

          <div className="auth-form-group">
            <label className="auth-label">Password</label>
            <input 
              type="password" 
              className="auth-input"
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              disabled={isSubmitting}
              placeholder="Masukkan password"
            />
            <div className="auth-link-right">
              <Link to="/forgot-password" className="auth-link-subtle">
                Lupa Password?
              </Link>
            </div>
          </div>

          <button type="submit" disabled={isSubmitting} className="auth-button">
            {isSubmitting ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p className="auth-footer">
          Belum punya akun? <Link to="/register" className="auth-link">Daftar sekarang</Link>
        </p>
      </div>

      {isSubmitting && <LoadingOverlay message="Memverifikasi akun..." />}
    </div>
  );
};