import React, { useState, useEffect } from 'react';
import { AxiosError } from 'axios';
import { movieService, showtimeService } from '../../services/MovieServices';
import { studioService } from '../../services/StudioServices';
import { showAlert } from '../../utils/Alert';
import { IconFilm, IconPlus } from '../../components/common/Icons';
import type { Studio } from '../../types';
import '../../styles/admin.css';

export const AddMovie: React.FC = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState<number | string>(120);
  const [price, setPrice] = useState<number | string>(50000);
  const [poster, setPoster] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [studios, setStudios] = useState<Studio[]>([]);
  const [selectedStudio, setSelectedStudio] = useState('');
  const [showtime, setShowtime] = useState('');

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    studioService
      .getStudios()
      .then((data) => setStudios(data))
      .catch(() => showAlert.error('Gagal mengambil daftar studio.'));
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPoster(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDuration(120);
    setPrice(50000);
    setPoster(null);
    setPreviewUrl(null);
    setSelectedStudio('');
    setShowtime('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedStudio || !showtime) {
      showAlert.warning('Harap pilih studio dan jam tayang!');
      return;
    }

    try {
      setLoading(true);

      // 1. Simpan Data Film ke Backend
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('duration_minutes', String(duration));
      formData.append('price', String(price));
      if (poster) formData.append('poster', poster);

      const newMovie = await movieService.createMovie(formData);

      // 2. Buat Jadwal Tayang Berdasarkan ID Film yang Baru Dibuat
      if (newMovie && newMovie.id) {
            await showtimeService.createShowtime({
              movie: newMovie.id,
              studio: Number(selectedStudio),
              show_time: showtime,
});
      }

      showAlert.success('Film dan jadwal tayang berhasil ditambahkan!');
      resetForm();
    } catch (err) {
      const error = err as AxiosError<{ detail?: string; error?: string }>;
      showAlert.error(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          'Gagal menambahkan film atau jadwal tayang.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">TAMBAH FILM BARU</h1>
        <p className="admin-subtitle">
          Lengkapi formulir untuk menambahkan film dan mengatur jadwal tayang
        </p>
      </div>

      <div className="admin-form-container">
        <form onSubmit={handleSubmit} className="admin-form-card">
          <div className="admin-form-group">
            <label className="admin-label">Judul Film:</label>
            <input
              type="text"
              className="admin-input"
              placeholder="Contoh: Avatar: The Way of Water"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Deskripsi:</label>
            <textarea
              className="admin-input admin-textarea"
              rows={3}
              placeholder="Masukkan ringkasan sinopsis film..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label className="admin-label">Durasi (Menit):</label>
              <input
                type="number"
                min="1"
                className="admin-input"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                required
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Harga Tiket (Rp):</label>
              <input
                type="number"
                min="0"
                className="admin-input"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Poster Film:</label>
            <input
              type="file"
              accept="image/*"
              className="admin-file-input"
              onChange={handleFileChange}
            />
            {previewUrl && (
              <div style={{ marginTop: '10px' }}>
                <img
                  src={previewUrl}
                  alt="Preview Poster"
                  style={{
                    maxHeight: '150px',
                    borderRadius: '8px',
                    objectFit: 'cover',
                    border: '1px solid #333',
                  }}
                />
              </div>
            )}
          </div>

          <hr className="admin-divider" />

          <h3 className="admin-section-subtitle">Atur Jadwal Tayang Perdana</h3>

          <div className="admin-form-group">
            <label className="admin-label">Pilih Studio Tayang:</label>
            <select
              className="admin-input"
              value={selectedStudio}
              onChange={(e) => setSelectedStudio(e.target.value)}
              required
            >
              <option value="">-- Pilih Studio --</option>
              {studios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.capacity} Kursi)
                </option>
              ))}
            </select>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Tanggal & Jam Tayang:</label>
            <input
              type="datetime-local"
              className="admin-input admin-date-input"
              value={showtime}
              onChange={(e) => setShowtime(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="admin-btn-submit"
            disabled={loading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            {loading ? (
              'Memproses...'
            ) : (
              <>
                <IconFilm size={16} />
                <IconPlus size={12} />
                <span>Simpan Film & Jam Tayang</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};