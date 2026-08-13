import React, { useState } from 'react';
import { userService } from '../../services/UserServices';
import { showAlert } from '../../utils/Alert';
import { Link } from 'react-router-dom';
import '../../styles/auth.css';

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await userService.requestPasswordReset(email);
      showAlert.success('Instruksi reset password telah dikirim ke Mailtrap Anda!');
    } catch {
      showAlert.error('Gagal mengirim permintaan reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">LUPA PASSWORD</h1>
        <p className="auth-subtitle">Masukkan email terdaftar Anda untuk menerima tautan reset password.</p>
        
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-form-group">
            <label className="auth-label">Email</label>
            <input
              type="email"
              className="auth-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contoh@email.com"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="auth-button">
            {loading ? 'Memproses...' : 'Kirim Link Reset'}
          </button>
        </form>

        <p className="auth-footer">
          <Link to="/login" className="auth-link-subtle">Kembali ke Login</Link>
        </p>
      </div>
    </div>
  );
};