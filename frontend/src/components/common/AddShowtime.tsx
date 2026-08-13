import React, { useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import { PopUp } from './PopUp';
import { studioService } from '../../services/StudioServices';
import { showtimeService } from '../../services/MovieServices';
import { showAlert } from '../../utils/Alert';
import type { Movie, Studio } from '../../types';

interface AddShowtimeProps {
  movie: Movie | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const AddShowtime: React.FC<AddShowtimeProps> = ({
  movie,
  onClose,
  onSuccess,
}) => {
  const [studios, setStudios] = useState<Studio[]>([]);
  const [selectedStudio, setSelectedStudio] = useState<string>('');
  const [showTimeDate, setShowTimeDate] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Helper untuk mendapatkan format YYYY-MM-DDTHH:mm waktu lokal
  const getCurrentMinDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  useEffect(() => {
    let isMounted = true;

    const fetchStudios = async () => {
      if (!movie) return;

      try {
        const studioList = await studioService.getStudios();
        
        if (isMounted) {
          setShowTimeDate('');
          setStudios(studioList);
          if (studioList.length > 0) {
            setSelectedStudio(String(studioList[0].id));
          }
        }
      } catch {
        if (isMounted) {
          showAlert.error('Gagal mengambil daftar studio.');
        }
      }
    };

    fetchStudios();

    return () => {
      isMounted = false;
    };
  }, [movie]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movie || !selectedStudio || !showTimeDate) return;

    // VALIDASI: Cegah jam tayang di masa lalu
    const selectedDate = new Date(showTimeDate);
    const currentDate = new Date();

    if (selectedDate < currentDate) {
      showAlert.error('Jam tayang tidak boleh berada di masa lalu.');
      return;
    }

    try {
      setIsSubmitting(true);
      await showtimeService.createShowtime({
        movie: movie.id,
        studio: selectedStudio,
        show_time: selectedDate.toISOString(),
      });

      showAlert.success(`Jam tayang baru berhasil ditambahkan untuk ${movie.title}!`);
      onSuccess();
      onClose();
    } catch (err) {
      const error = err as AxiosError<{ detail?: string; error?: string }>;
      showAlert.error(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          'Gagal menambahkan jam tayang.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PopUp
      isOpen={Boolean(movie)}
      onClose={onClose}
      title={`➕ Tambah Jam Tayang: ${movie?.title || ''}`}
    >
      <form onSubmit={handleSubmit} className="admin-form">
        <div className="admin-form-group">
          <label className="admin-label">Pilih Studio:</label>
          <select
            className="admin-input"
            value={selectedStudio}
            onChange={(e) => setSelectedStudio(e.target.value)}
          >
            {studios.length === 0 ? (
              <option value="">Belum ada data studio</option>
            ) : (
              studios.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="admin-form-group">
          <label className="admin-label">Tanggal & Jam Tayang Baru:</label>
          <input
            type="datetime-local"
            className="admin-input"
            required
            min={getCurrentMinDateTime()} // Mengunci tanggal lampau pada UI
            value={showTimeDate}
            onChange={(e) => setShowTimeDate(e.target.value)}
          />
        </div>

        <div className="admin-btn-group" style={{ marginTop: '1.5rem' }}>
          <button
            type="submit"
            disabled={isSubmitting}
            className="admin-btn-primary"
            style={{ backgroundColor: '#28a745', borderColor: '#28a745' }}
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan Jam Tayang'}
          </button>
          <button type="button" onClick={onClose} className="admin-btn-cancel">
            Batal
          </button>
        </div>
      </form>
    </PopUp>
  );
};

export default AddShowtime;