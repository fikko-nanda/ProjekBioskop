import React, { useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import { studioService } from '../../services/StudioServices';
import { showAlert } from '../../utils/Alert';
import { IconFilm,
  IconPlus, 
  IconEdit, 
  IconTrash, 
  IconX, 
  IconCheck 
} from '../../components/common/Icons';
import type { Studio } from '../../types';
import '../../styles/admin.css';

export const AddStudio: React.FC = () => {
  const [studios, setStudios] = useState<Studio[]>([]);
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState<number | string>(50);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    studioService
      .getStudios()
      .then((data) => {
        if (isMounted) setStudios(data);
      })
      .catch((err) => {
        if (isMounted) {
          const error = err as AxiosError<{ detail?: string; error?: string }>;
          showAlert.error(
            error.response?.data?.detail ||
              error.response?.data?.error ||
              'Gagal memuat daftar studio.'
          );
        }
      })
      .finally(() => {
        if (isMounted) setLoadingList(false);
      });

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCapacity(50);
  };

  const handleEdit = (studio: Studio) => {
    setEditingId(Number(studio.id));
    setName(studio.name);
    setCapacity(studio.capacity);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (Number(capacity) <= 0) {
      showAlert.warning('Kapasitas kursi harus lebih dari 0!');
      return;
    }

    try {
      setLoadingSubmit(true);
      const payload = { name, capacity: Number(capacity) };

      if (editingId) {
        await studioService.updateStudio(editingId, payload);
        showAlert.success('Studio berhasil diperbarui!');
      } else {
        await studioService.createStudio(payload);
        showAlert.success('Studio berhasil ditambahkan!');
      }

      resetForm();
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      const error = err as AxiosError<{
        detail?: string;
        error?: string;
        name?: string[];
      }>;

      const errorData = error.response?.data;
      let errorMsg = editingId
        ? 'Gagal memperbarui studio.'
        : 'Gagal menambahkan studio.';

      if (errorData?.name) {
        errorMsg = `Nama Studio: ${errorData.name[0]}`;
      } else if (errorData?.detail) {
        errorMsg = errorData.detail;
      } else if (errorData?.error) {
        errorMsg = errorData.error;
      }

      showAlert.error(errorMsg);
    } finally {
      setLoadingSubmit(false);
    }
  };

  const handleDelete = async (id: number | string, studioName: string) => {
    const isConfirmed = await showAlert.confirm(
      'Konfirmasi Hapus',
      `Apakah Anda yakin ingin menghapus "${studioName}"?`
    );

    if (!isConfirmed) return;

    try {
      await studioService.deleteStudio(id);
      showAlert.success(`Studio "${studioName}" berhasil dihapus.`);
      if (editingId === id) resetForm();
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      const error = err as AxiosError<{ detail?: string; error?: string }>;
      showAlert.error(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          'Gagal menghapus studio.'
      );
    }
  };

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">KELOLA STUDIO BIOSKOP</h1>
        <p className="admin-subtitle">
          Atur penambahan studio baru dan konfigurasi kapasitas ruang tayang
        </p>
      </div>

      <div className="admin-grid-layout">
        {/* FORM (TAMBAH / EDIT) */}
        <div className="admin-card">
          <h3 className={`admin-card-title ${editingId ? 'edit' : 'add'}`} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {editingId ? (
              <>
                <IconEdit size={18} />
                <span>Edit Studio</span>
              </>
            ) : (
              <>
                <IconPlus size={18} />
                <span>Tambah Studio Baru</span>
              </>
            )}
          </h3>

          <form onSubmit={handleSubmit} className="admin-form">
            <div className="admin-form-group">
              <label className="admin-label">Nama Studio:</label>
              <input
                type="text"
                className="admin-input"
                required
                placeholder="Contoh: Studio 1 / IMAX"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Kapasitas Kursi:</label>
              <input
                type="number"
                className="admin-input"
                required
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
              />
            </div>

            <div className="admin-btn-group">
              <button
                type="submit"
                className={`admin-btn-primary ${editingId ? 'edit-mode' : ''}`}
                disabled={loadingSubmit}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              >
                {loadingSubmit ? (
                  'Menyimpan...'
                ) : editingId ? (
                  <>
                    <IconCheck size={16} />
                    <span>Update Studio</span>
                  </>
                ) : (
                  <>
                    <IconPlus size={16} />
                    <span>Simpan Studio</span>
                  </>
                )}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="admin-btn-cancel"
                  onClick={resetForm}
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  <IconX size={16} />
                  <span>Batal</span>
                </button>
              )}
            </div>
          </form>
        </div>

        {/* TABEL LIST STUDIO */}
        <div className="admin-card">
          <div className="admin-table-header" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <IconFilm size={18} />
            <h3>Daftar Studio</h3>
          </div>

          {loadingList ? (
            <div className="admin-table-loading">Memuat daftar studio...</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama Studio</th>
                  <th>Kapasitas</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {studios.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="admin-table-empty">
                      Belum ada studio tersimpan.
                    </td>
                  </tr>
                ) : (
                  studios.map((studio) => (
                    <tr
                      key={studio.id}
                      className={editingId === studio.id ? 'editing-row' : ''}
                    >
                      <td className="admin-text-id">#{studio.id}</td>
                      <td className="admin-text-name">{studio.name}</td>
                      <td className="admin-text-capacity">
                        {studio.capacity} Kursi
                      </td>
                      <td>
                        <div className="admin-action-group">
                          <button
                            type="button"
                            className="admin-btn-edit"
                            onClick={() => handleEdit(studio)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <IconEdit size={14} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="admin-btn-danger"
                            onClick={() =>
                              handleDelete(studio.id, studio.name)
                            }
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <IconTrash size={14} />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};