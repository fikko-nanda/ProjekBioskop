import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { userService } from '../../services/UserServices';
import { showAlert } from '../../utils/Alert';
import '../../styles/auth.css';

export const ResetPassword: React.FC = () => {
  const { uidb64, token } = useParams<{ uidb64: string; token: string }>();
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uidb64 || !token) return;

    setLoading(true);
    try {
      await userService.confirmPasswordReset({
        uidb64,
        token,
        new_password: newPassword,
      });
      showAlert.success('Password berhasil diperbarui! Silakan login.');
      navigate('/login');
    } catch {
      showAlert.error('Link reset tidak valid atau telah kedaluwarsa.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">ATUR PASSWORD</h1>
        <p className="auth-subtitle">Masukkan password baru untuk akun Anda.</p>
        
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-form-group">
            <label className="auth-label">Password Baru</label>
            <input
              type="password"
              className="auth-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Masukkan password baru"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="auth-button">
            {loading ? 'Memproses...' : 'Simpan Password Baru'}
          </button>
        </form>
      </div>
    </div>
  );
};