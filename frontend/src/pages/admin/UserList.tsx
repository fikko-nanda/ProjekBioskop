import React, { useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import { userService } from '../../services/UserServices';
import { showAlert } from '../../utils/Alert';
import { PopUp } from '../../components/common/PopUp';
import {
  IconEdit,
  IconTrash,
  IconSearch,
  IconCheck,
  IconX,
  IconUsers,
} from '../../components/common/Icons';
import type { UserData } from '../../types';
import '../../styles/admin.css';

export const UserList: React.FC = () => {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // State Paginasi
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // State Modal Edit
  const [editingUser, setEditingUser] = useState<UserData | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    role: 'user',
    phone_number: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch Daftar User via API Backend
  useEffect(() => {
    let isCancelled = false;

    const fetchUsers = async () => {
      setLoading(true);
      try {
        // Panggil userService dengan searchQuery dan page
        const data = await userService.getUsers(searchQuery, page);
        if (!isCancelled) {
          setUsers(data.results); // Mengambil array data dari .results
          setTotalPages(Math.ceil(data.count / 10) || 1); // 10 data per halaman
          setError('');
        }
      } catch (err) {
        if (!isCancelled) {
          const error = err as AxiosError<{ detail?: string; error?: string }>;
          const errorMsg =
            error.response?.data?.detail ||
            error.response?.data?.error ||
            'Gagal mengambil data user.';
          setError(errorMsg);
          showAlert.error(errorMsg);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    const timeoutId = setTimeout(() => {
      fetchUsers();
    }, 300);

    return () => {
      isCancelled = true;
      clearTimeout(timeoutId);
    };
  }, [searchQuery, page]);

  // Handle Perubahan Pencarian (Reset ke Halaman 1)
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setPage(1);
  };

  // Fungsi Hapus User
  const handleDelete = async (id: number, username: string) => {
    const isConfirmed = await showAlert.confirm(
      'Konfirmasi Hapus',
      `Apakah Anda yakin ingin menghapus user "${username}"?`
    );

    if (!isConfirmed) return;

    try {
      await userService.deleteUser(id);
      showAlert.success(`User ${username} berhasil dihapus.`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch {
      showAlert.error('Gagal menghapus user.');
    }
  };

  // Buka Modal Edit
  const handleOpenEdit = (user: UserData) => {
    setEditingUser(user);
    setFormData({
      username: user.username || '',
      email: user.email || '',
      role: user.role || 'user',
      phone_number: user.phone_number || '',
    });
  };

  // Submit Edit User
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      setIsSubmitting(true);
      const updatedUser = await userService.updateUser(
        editingUser.id,
        formData
      );
      showAlert.success('Data user berhasil diperbarui.');
      setUsers((prev) =>
        prev.map((u) => (u.id === editingUser.id ? { ...u, ...updatedUser } : u))
      );
      setEditingUser(null);
    } catch {
      showAlert.error('Gagal mengedit data user.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">DAFTAR USER</h1>
        <p className="admin-subtitle">
          Kelola dan pantau seluruh akun pengguna serta hak akses sistem
        </p>
      </div>

      {/* Bar Pencarian & Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '15px',
        }}
      >
        <h2
          className="admin-section-title"
          style={{
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <IconUsers size={22} />
          <span>Pengguna Terregistrasi</span>
        </h2>

        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '350px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <IconSearch
            size={16}
            style={{
              position: 'absolute',
              left: '12px',
              color: '#888',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            className="admin-input"
            placeholder="Cari user (Username / Email)..."
            value={searchQuery}
            onChange={handleSearchChange}
            style={{ paddingLeft: '36px' }}
          />
        </div>
      </div>

      {loading ? (
        <div className="admin-table-container">
          <div className="admin-table-loading">Memuat data user...</div>
        </div>
      ) : error ? (
        <div className="admin-empty-state">
          <p>{error}</p>
        </div>
      ) : (
        <>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Tanggal Mendaftar</th>
                  <th>Role</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="admin-table-empty">
                      {searchQuery
                        ? `Tidak ada user yang cocok dengan pencarian "${searchQuery}".`
                        : 'Belum ada data user.'}
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isAdmin = u.role === 'admin' || Boolean(u.is_staff);

                    return (
                      <tr key={u.id}>
                        <td className="admin-text-id">#{u.id}</td>
                        <td className="admin-text-name">{u.username}</td>
                        <td>{u.email || '-'}</td>
                        <td>
                          {u.date_joined
                            ? new Date(u.date_joined).toLocaleDateString(
                                'id-ID',
                                {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                }
                              )
                            : '-'}
                        </td>
                        <td>
                          <span
                            className={`admin-badge ${
                              isAdmin ? 'admin-badge-red' : 'admin-badge-gray'
                            }`}
                          >
                            {isAdmin ? 'Admin' : 'User'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              className="admin-btn-edit"
                              onClick={() => handleOpenEdit(u)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <IconEdit size={14} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className="admin-btn-danger"
                              onClick={() => handleDelete(u.id, u.username)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <IconTrash size={14} />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Navigasi Paginasi */}
          {!loading && !error && totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: '8px',
                marginTop: '20px',
              }}
            >
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="admin-btn-cancel"
                style={{
                  padding: '6px 12px',
                  opacity: page === 1 ? 0.5 : 1,
                  cursor: page === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                Sebelumnya
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: '1px solid #333',
                      backgroundColor: page === pageNum ? '#eab308' : '#1e1e1e',
                      color: page === pageNum ? '#000' : '#fff',
                      fontWeight: page === pageNum ? 'bold' : 'normal',
                      cursor: 'pointer',
                    }}
                  >
                    {pageNum}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="admin-btn-cancel"
                style={{
                  padding: '6px 12px',
                  opacity: page === totalPages ? 0.5 : 1,
                  cursor: page === totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                Selanjutnya
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal Edit User */}
      <PopUp
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={editingUser ? `Edit User #${editingUser.id}` : ''}
      >
        <form onSubmit={handleSaveEdit} className="admin-form">
          <div className="admin-form-group">
            <label className="admin-label">Username:</label>
            <input
              type="text"
              className="admin-input"
              value={formData.username}
              onChange={(e) =>
                setFormData({ ...formData, username: e.target.value })
              }
              required
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Email:</label>
            <input
              type="email"
              className="admin-input"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Role:</label>
            <select
              className="admin-input"
              value={formData.role}
              onChange={(e) =>
                setFormData({ ...formData, role: e.target.value })
              }
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div
            className="admin-btn-group"
            style={{ marginTop: '1.5rem', display: 'flex', gap: '8px' }}
          >
            <button
              type="submit"
              disabled={isSubmitting}
              className="admin-btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              {isSubmitting ? (
                'Menyimpan...'
              ) : (
                <>
                  <IconCheck size={16} />
                  <span>Simpan</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="admin-btn-cancel"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <IconX size={16} />
              <span>Batal</span>
            </button>
          </div>
        </form>
      </PopUp>
    </div>
  );
};