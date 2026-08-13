import React, { useEffect, useState, useCallback } from 'react';
import { AxiosError } from 'axios';
import { movieService } from '../../services/MovieServices';
import { showAlert } from '../../utils/Alert';
import AddShowtime from '../../components/common/AddShowtime';
import EditMovie from '../../components/common/EditMovie';
import {
  IconFilm,
  IconHourglass,
  IconSearch,
  IconPlus,
  IconEdit,
  IconTrash,
  IconClose,
} from '../../components/common/Icons';
import type { Movie, Showtime } from '../../types';
import '../../styles/admin.css';

interface PaginatedResponse {
  count?: number;
  results?: Movie[];
}

export const Dashboard: React.FC = () => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalMoviesCount, setTotalMoviesCount] = useState<number>(0);
  const [activeShowtimesCount, setActiveShowtimesCount] = useState<number>(0);

  const [editingMovie, setEditingMovie] = useState<Movie | null>(null);
  const [showtimeMovie, setShowtimeMovie] = useState<Movie | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await movieService.getMovies(searchQuery, page);
      const resData = data as unknown as PaginatedResponse | Movie[];

      let currentMovieList: Movie[] = [];

      if (resData && !Array.isArray(resData) && Array.isArray(resData.results)) {
        currentMovieList = resData.results;
        const totalCount = resData.count ?? resData.results.length;
        setTotalMoviesCount(totalCount);
        setTotalPages(Math.ceil(totalCount / 10) || 1);
      } else if (Array.isArray(resData)) {
        const pageSize = 10;
        setTotalMoviesCount(resData.length);
        setTotalPages(Math.ceil(resData.length / pageSize) || 1);
        const startIndex = (page - 1) * pageSize;
        currentMovieList = resData.slice(startIndex, startIndex + pageSize);
      }

      setMovies(currentMovieList);

      const now = new Date();
      const totalActiveShowtimes = currentMovieList.reduce((acc, m) => {
        const status = String(m.status || 'now_showing').toLowerCase().trim();
        if (status === 'now_showing' || status === 'showing') {
          const activeST = Array.isArray(m.showtimes)
            ? m.showtimes.filter((st: Showtime) => {
                const isExpired = st.is_expired ?? (new Date(st.show_time) < now);
                return !isExpired;
              }).length
            : 0;
          return acc + activeST;
        }
        return acc;
      }, 0);

      setActiveShowtimesCount(totalActiveShowtimes);
    } catch (err) {
      setMovies([]);
      const error = err as AxiosError<{ detail?: string; error?: string }>;
      showAlert.error(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          'Gagal mengambil data dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, [searchQuery, page]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchDashboardData();
    }, 400);

    return () => clearTimeout(timeoutId);
  }, [fetchDashboardData]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setPage(1);
  };

  const handleEditSuccess = (updatedMovie: Movie) => {
    setMovies((prev) =>
      prev.map((m) =>
        m.id === updatedMovie.id
          ? { ...m, ...updatedMovie, showtimes: m.showtimes }
          : m
      )
    );
    fetchDashboardData();
  };

  const handleToggleStatus = async (movie: Movie) => {
    const currentStatus = movie.status || 'now_showing';
    const nextStatus =
      currentStatus === 'now_showing' ? 'coming_soon' : 'now_showing';
    const statusLabel =
      nextStatus === 'now_showing' ? 'Now Showing' : 'Coming Soon';

    setMovies((prev) =>
      prev.map((m) => (m.id === movie.id ? { ...m, status: nextStatus } : m))
    );

    try {
      await movieService.updateMovieStatus(movie.id, nextStatus);
      showAlert.success(`Status "${movie.title}" diubah ke ${statusLabel}.`);
      fetchDashboardData();
    } catch {
      setMovies((prev) =>
        prev.map((m) =>
          m.id === movie.id ? { ...m, status: currentStatus } : m
        )
      );
      showAlert.error('Gagal memperbarui status tayang film.');
    }
  };

  const handleDeleteMovie = async (id: number, title: string) => {
    const isConfirmed = await showAlert.confirm(
      'Konfirmasi Hapus',
      `Apakah Anda yakin ingin menghapus film "${title}"?`
    );

    if (!isConfirmed) return;

    try {
      await movieService.deleteMovie(id);
      showAlert.success('Film berhasil dihapus.');
      fetchDashboardData();
    } catch (err) {
      const error = err as AxiosError<{ detail?: string; error?: string }>;
      showAlert.error(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          'Gagal menghapus film.'
      );
    }
  };

  const handleDeleteShowtime = async (showtimeId: number) => {
    const isConfirmed = await showAlert.confirm(
      'Konfirmasi Hapus',
      'Apakah Anda yakin ingin menghapus jam tayang ini?'
    );

    if (!isConfirmed) return;

    try {
      await movieService.deleteShowtime(showtimeId);
      showAlert.success('Jam tayang berhasil dihapus.');
      fetchDashboardData();
    } catch (err) {
      const error = err as AxiosError<{ detail?: string; error?: string }>;
      showAlert.error(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          'Gagal menghapus jam tayang.'
      );
    }
  };

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1 className="admin-title">DASHBOARD PENGELOLA</h1>
        <p className="admin-subtitle">
          Kelola koleksi film, harga tiket, dan alokasi jam tayang studio
        </p>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card accent-yellow">
          <span className="admin-stat-label">TOTAL FILM</span>
          <h2 className="admin-stat-value yellow">{totalMoviesCount}</h2>
        </div>

        <div className="admin-stat-card accent-blue">
          <span className="admin-stat-label">JADWAL TAYANG AKTIF</span>
          <h2 className="admin-stat-value white">{activeShowtimesCount}</h2>
        </div>
      </div>

      <div className="admin-toolbar">
        <h2 className="admin-section-title">Koleksi Film Terdaftar</h2>

        <div className="admin-search-box">
          <IconSearch className="admin-search-icon" />
          <input
            type="text"
            className="admin-input admin-search-input"
            placeholder="Cari film (Judul / Deskripsi)..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {loading ? (
        <div className="admin-movie-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="admin-skeleton-card" />
          ))}
        </div>
      ) : !Array.isArray(movies) || movies.length === 0 ? (
        <div className="admin-empty-state">
          <p>
            {searchQuery
              ? `Tidak ada film yang cocok dengan pencarian "${searchQuery}".`
              : 'Belum ada film yang terdaftar dalam sistem.'}
          </p>
        </div>
      ) : (
        <>
          <div className="admin-movie-grid">
            {movies.map((movie) => {
              const posterUrl = movie.poster
                ? movie.poster.startsWith('http')
                  ? movie.poster
                  : `http://127.0.0.1:8000${movie.poster}`
                : null;

              const currentStatus = String(movie.status || 'now_showing')
                .toLowerCase()
                .trim();
              const isNowShowing =
                currentStatus === 'now_showing' || currentStatus === 'showing';

              return (
                <div key={movie.id} className="admin-movie-card">
                  <div>
                    <div className="admin-movie-top">
                      <div className="admin-poster-wrapper">
                        {posterUrl ? (
                          <img
                            src={posterUrl}
                            alt={movie.title}
                            className="admin-movie-poster"
                          />
                        ) : (
                          <div className="admin-movie-no-image">No Image</div>
                        )}

                        <span
                          className={`admin-status-badge ${
                            isNowShowing ? 'now-showing' : 'coming-soon'
                          }`}
                        >
                          {isNowShowing ? (
                            <>
                              <IconFilm size={12} /> Showing
                            </>
                          ) : (
                            <>
                              <IconHourglass size={12} /> Coming
                            </>
                          )}
                        </span>
                      </div>

                      <div className="admin-movie-info">
                        <h3 className="admin-movie-title">{movie.title}</h3>
                        <p className="admin-movie-meta">
                          Durasi: {movie.duration_minutes} Menit
                        </p>
                        <p className="admin-movie-price">
                          Rp {Number(movie.price).toLocaleString('id-ID')}
                        </p>
                      </div>
                    </div>

                    <div className="admin-movie-desc-container">
                      <p className="admin-movie-desc">{movie.description}</p>
                    </div>

                    <div className="admin-showtimes-container">
                      <strong className="admin-showtimes-label">
                        JADWAL TAYANG & STUDIO
                      </strong>
                      {Array.isArray(movie.showtimes) && movie.showtimes.length > 0 ? (
                        <div className="admin-showtimes-list">
                          {movie.showtimes.map((st: Showtime) => {
                            const isExpired =
                              st.is_expired ??
                              new Date(st.show_time) < new Date();

                            return (
                              <div
                                key={st.id}
                                className={`admin-showtime-badge ${
                                  isExpired ? 'expired' : ''
                                }`}
                              >
                                <div className="admin-showtime-info">
                                  <span className="admin-showtime-studio">
                                    {st.studio_name || 'Studio'}
                                  </span>
                                  <span className="admin-showtime-time">
                                    {new Date(st.show_time).toLocaleString(
                                      'id-ID',
                                      {
                                        day: 'numeric',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      }
                                    )}
                                    {isExpired && (
                                      <span className="admin-text-expired">
                                        (Kedaluwarsa)
                                      </span>
                                    )}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  title="Hapus Jam Tayang"
                                  className="admin-showtime-delete-btn"
                                  onClick={() => handleDeleteShowtime(st.id)}
                                >
                                  <IconClose size={10} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="admin-showtime-empty">
                          Belum diatur di Studio manapun.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="admin-card-actions">
                    <div className="admin-status-toggle-wrapper">
                      <span className="admin-status-toggle-title">Status</span>
                      <div
                        className={`admin-toggle-switch ${
                          isNowShowing ? 'showing' : 'coming'
                        }`}
                        onClick={() => handleToggleStatus(movie)}
                        title="Klik untuk mengubah status tayang"
                      >
                        <span className="toggle-label showing-label">Showing</span>
                        <span className="toggle-label coming-label">Coming</span>
                        <div className="toggle-slider" />
                      </div>
                    </div>

                    <div className="admin-action-buttons">
                      <button
                        type="button"
                        className="admin-btn-showtime"
                        onClick={() => setShowtimeMovie(movie)}
                      >
                        <IconPlus size={12} /> Jam Tayang
                      </button>

                      <button
                        type="button"
                        className="admin-btn-edit"
                        onClick={() => setEditingMovie(movie)}
                      >
                        <IconEdit size={12} /> Edit
                      </button>

                      <button
                        type="button"
                        title="Hapus Film"
                        className="admin-btn-delete-icon"
                        onClick={() => handleDeleteMovie(movie.id, movie.title)}
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Controls Paginasi */}
          {!loading && totalPages > 1 && (
            <div className="admin-pagination-wrapper">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="admin-btn-cancel admin-pagination-btn"
              >
                Sebelumnya
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  className={`admin-pagination-number ${
                    page === pageNum ? 'active' : ''
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="admin-btn-cancel admin-pagination-btn"
              >
                Selanjutnya
              </button>
            </div>
          )}
        </>
      )}

      <EditMovie
        key={editingMovie?.id || 'edit-modal'}
        movie={editingMovie}
        onClose={() => setEditingMovie(null)}
        onSuccess={handleEditSuccess}
      />

      <AddShowtime
        movie={showtimeMovie}
        onClose={() => setShowtimeMovie(null)}
        onSuccess={fetchDashboardData}
      />
    </div>
  );
};