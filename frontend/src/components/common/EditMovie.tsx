import React, { useState, useEffect } from 'react';
import { AxiosError } from 'axios';
import { PopUp } from './PopUp';
import { movieService } from '../../services/MovieServices';
import { showAlert } from '../../utils/Alert';
import type { Movie } from '../../types';

interface EditMovieProps {
  movie: Movie | null;
  onClose: () => void;
  onSuccess: (updatedMovie: Movie) => void;
}

export const EditMovie: React.FC<EditMovieProps> = ({ movie, onClose, onSuccess }) => {
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDuration, setEditDuration] = useState<number | string>('');
  const [editPrice, setEditPrice] = useState<number | string>('');
  const [editPosterFile, setEditPosterFile] = useState<File | null>(null);
  const [editPosterPreview, setEditPosterPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (movie) {
      queueMicrotask(() => {
        setEditTitle(movie.title);
        setEditDescription(movie.description);
        setEditDuration(movie.duration_minutes);
        setEditPrice(movie.price);
        setEditPosterFile(null);

        const initialPoster = movie.poster
          ? movie.poster.startsWith('http')
            ? movie.poster
            : `http://127.0.0.1:8000${movie.poster}`
          : null;
        setEditPosterPreview(initialPoster);
      });
    }
  }, [movie]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setEditPosterFile(file);
      setEditPosterPreview(URL.createObjectURL(file));
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movie) return;

    const durationNum = Number(editDuration);
    const priceNum = Number(editPrice);

    // VALIDASI: Durasi film > 0
    if (isNaN(durationNum) || durationNum <= 0) {
      showAlert.error('Durasi film harus lebih dari 0 menit.');
      return;
    }

    // VALIDASI: Harga tiket > 0
    if (isNaN(priceNum) || priceNum <= 0) {
      showAlert.error('Harga tiket harus lebih dari Rp 0.');
      return;
    }

    try {
      setIsSubmitting(true);
      const formData = new FormData();
      formData.append('title', editTitle);
      formData.append('description', editDescription);
      formData.append('duration_minutes', String(durationNum));
      formData.append('price', String(priceNum));

      if (editPosterFile) {
        formData.append('poster', editPosterFile);
      }

      const updatedMovie = await movieService.updateMovie(movie.id, formData);

      showAlert.success('Film berhasil diperbarui!');
      onSuccess(updatedMovie);
      onClose();
    } catch (err) {
      const error = err as AxiosError<{ detail?: string; error?: string }>;
      showAlert.error(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          'Gagal memperbarui film.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PopUp
      isOpen={Boolean(movie)}
      onClose={onClose}
      title="✏️ Edit Detail Film"
    >
      <form onSubmit={handleSaveEdit} className="admin-form">
        <div className="admin-form-group">
          <label className="admin-label">Judul Film:</label>
          <input
            type="text"
            className="admin-input"
            required
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
        </div>

        <div className="admin-form-group">
          <label className="admin-label">Deskripsi:</label>
          <textarea
            required
            className="admin-input admin-textarea"
            rows={3}
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
          />
        </div>

        <div className="admin-form-row">
          <div className="admin-form-group">
            <label className="admin-label">Durasi (Menit):</label>
            <input
              type="number"
              className="admin-input"
              required
              min={1}
              value={editDuration}
              onChange={(e) => setEditDuration(e.target.value)}
            />
          </div>
          <div className="admin-form-group">
            <label className="admin-label">Harga (Rp):</label>
            <input
              type="number"
              className="admin-input"
              required
              min={1} // Mengubah min dari 0 menjadi 1
              value={editPrice}
              onChange={(e) => setEditPrice(e.target.value)}
            />
          </div>
        </div>

        <div className="admin-form-group">
          <label className="admin-label">Ganti Poster (Opsional):</label>
          <input
            type="file"
            accept="image/*"
            className="admin-input admin-file-input"
            onChange={handleFileChange}
          />
          {editPosterPreview && (
            <div style={{ marginTop: '0.5rem' }}>
              <p style={{ fontSize: '0.8rem', color: '#aaa', marginBottom: '0.25rem' }}>
                Preview Poster:
              </p>
              <img
                src={editPosterPreview}
                alt="Preview"
                style={{ maxHeight: '120px', borderRadius: '6px', objectFit: 'cover' }}
              />
            </div>
          )}
        </div>

        <div className="admin-btn-group" style={{ marginTop: '1.5rem' }}>
          <button
            type="submit"
            disabled={isSubmitting}
            className="admin-btn-primary"
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="admin-btn-cancel"
          >
            Batal
          </button>
        </div>
      </form>
    </PopUp>
  );
};

export default EditMovie;