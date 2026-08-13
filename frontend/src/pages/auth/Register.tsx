import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AxiosError } from 'axios';
import api from '../../api/axios';
import { showAlert } from '../../utils/Alert';
import { LoadingOverlay } from '../../components/common/LoadingOverlay';
import '../../styles/auth.css';

export const Register: React.FC = () => {
  const [formData, setFormData] = useState({ username: '', email: '', password: '', role: 'user' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await api.post('/auth/register/', formData);
      
      showAlert.success('Pendaftaran berhasil! Silakan login.');
      navigate('/login');
    } catch (err) {
      const error = err as AxiosError<{ 
        detail?: string; 
        error?: string; 
        username?: string[]; 
        email?: string[];
      }>;

      const errorData = error.response?.data;
      let errorMsg = 'Gagal mendaftar. Pastikan data unik.';

      if (errorData?.username) {
        errorMsg = `Username: ${errorData.username[0]}`;
      } else if (errorData?.email) {
        errorMsg = `Email: ${errorData.email[0]}`;
      } else if (errorData?.detail) {
        errorMsg = errorData.detail;
      } else if (errorData?.error) {
        errorMsg = errorData.error;
      }

      showAlert.error(errorMsg);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">BUAT AKUN</h1>
        <p className="auth-subtitle">
          Isi formulir untuk mulai menggunakan Cinema App
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-form-group">
            <label className="auth-label">Username</label>
            <input 
              type="text" 
              className="auth-input"
              placeholder="Masukkan username" 
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })} 
              required 
              disabled={isSubmitting}
            />
          </div>

          <div className="auth-form-group">
            <label className="auth-label">Email</label>
            <input 
              type="email" 
              className="auth-input"
              placeholder="Masukkan email" 
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
              required 
              disabled={isSubmitting}
            />
          </div>

          <div className="auth-form-group">
            <label className="auth-label">Password</label>
            <input 
              type="password" 
              className="auth-input"
              placeholder="Masukkan password" 
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })} 
              required 
              disabled={isSubmitting}
            />
          </div>

          <div className="auth-form-group">
            <label className="auth-label">Tipe Pengguna</label>
            <select 
              className="auth-input"
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })} 
              disabled={isSubmitting}
            >
              <option value="user">User (Pembeli)</option>
              <option value="admin">Pengelola (Admin)</option>
            </select>
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="auth-button"
          >
            {isSubmitting ? 'Memproses...' : 'Daftar Sekarang'}
          </button>
        </form>

        <p className="auth-footer">
          Sudah punya akun? <Link to="/login" className="auth-link">Login di sini</Link>
        </p>
      </div>

      {isSubmitting && <LoadingOverlay message="Mendaftarkan akun baru..." />}
    </div>
  );
};