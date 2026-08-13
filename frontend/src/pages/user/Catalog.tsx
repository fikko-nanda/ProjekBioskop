import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { movieService } from '../../services/MovieServices';
import { showAlert } from '../../utils/Alert';
import { PopUp } from '../../components/common/PopUp';
import {
  IconFilm,
  IconHourglass,
  IconClock,
  IconTag,
  IconTicket,
  IconLock,
  IconBan,
  IconInfo,
  IconSearch,
} from '../../components/common/Icons';
import type { Movie } from '../../types';
import '../../styles/user.css';

const checkIsComingSoon = (status?: string | boolean): boolean => {
  if (!status) return false;
  const s = String(status).toLowerCase().trim();
  return s === 'coming_soon' || s === 'coming' || s === 'coming-soon' || s === 'upcoming';
};

export const Catalog: React.FC = () => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // State Paginasi
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);

  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [selectedShowtimeId, setSelectedShowtimeId] = useState<number | null>(null);
  const navigate = useNavigate();

 useEffect(() => {
  const timer = setTimeout(() => {
    setLoading(true); // Memindahkan ke dalam setTimeout menghilangkan error linter
    movieService
      .getMovies(searchTerm, page)
      .then((data) => {
        if (data && 'results' in data && Array.isArray(data.results)) {
          setMovies(data.results);
          setTotalPages(Math.ceil(data.count / 10) || 1);
        } else if (Array.isArray(data)) {
          const pageSize = 10;
          setTotalPages(Math.ceil(data.length / pageSize) || 1);
          const startIndex = (page - 1) * pageSize;
          setMovies(data.slice(startIndex, startIndex + pageSize));
        }
      })
      .catch((err) => {
        const error = err as AxiosError<{ detail?: string; error?: string }>;
        showAlert.error(
          error.response?.data?.detail ||
            error.response?.data?.error ||
            'Gagal memuat katalog film.'
        );
      })
      .finally(() => setLoading(false));
  }, 350);

  return () => clearTimeout(timer);
}, [searchTerm, page]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const handleOpenDetail = (movie: Movie) => {
    setSelectedMovie(movie);
    const isComingSoon = checkIsComingSoon(movie.status);
    if (!isComingSoon && movie.showtimes && movie.showtimes.length > 0) {
      setSelectedShowtimeId(movie.showtimes[0].id);
    } else {
      setSelectedShowtimeId(null);
    }
  };

  const handleCloseDetail = () => {
    setSelectedMovie(null);
    setSelectedShowtimeId(null);
  };

  const handleProceedToSeats = (showtimeId: number) => {
    navigate(`/seats/${showtimeId}`);
  };

  return (
    <div className="user-container">
      <div className="catalog-header-wrapper">
        <div className="user-header">
          <h1 className="user-title">KATALOG FILM</h1>
          <p className="user-subtitle">
            Pilih film favorit Anda dan pesan kursi bioskop sekarang
          </p>
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: '320px' }}>
          <input
            type="text"
            placeholder="Cari judul film..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="catalog-search-input"
            style={{ paddingLeft: '38px' }}
          />
          <IconSearch
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#888',
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="catalog-grid">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="catalog-skeleton-card" />
          ))}
        </div>
      ) : movies.length === 0 ? (
        <div className="catalog-empty-state">
          <h3>Film tidak ditemukan</h3>
        </div>
      ) : (
        <>
          <div className="catalog-grid">
            {movies.map((movie) => {
              const isComingSoon = checkIsComingSoon(movie.status);
              const posterUrl = movie.poster
                ? movie.poster.startsWith('http')
                  ? movie.poster
                  : `http://127.0.0.1:8000${movie.poster}`
                : 'https://via.placeholder.com/220x300?text=No+Poster';

              return (
                <div key={movie.id} className="catalog-card">
                  <div className="catalog-poster-wrapper" style={{ position: 'relative' }}>
                    <img src={posterUrl} alt={movie.title} className="catalog-poster" />
                    <span
                      className={`user-status-badge ${
                        isComingSoon ? 'badge-coming' : 'badge-showing'
                      }`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    >
                      {isComingSoon ? (
                        <>
                          <IconHourglass /> Coming Soon
                        </>
                      ) : (
                        <>
                          <IconFilm /> Now Showing
                        </>
                      )}
                    </span>
                  </div>

                  <div className="catalog-info">
                    <div>
                      <h3 className="catalog-movie-title">{movie.title}</h3>
                      <p className="catalog-movie-meta" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <IconClock /> Durasi: {movie.duration_minutes} menit
                      </p>
                      <p className="catalog-price-tag">
                        Rp {Number(movie.price).toLocaleString('id-ID')}
                      </p>
                    </div>

                    <button
                      onClick={() => handleOpenDetail(movie)}
                      className="btn-user-primary"
                      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                    >
                      <IconInfo /> Detail & Jam Tayang
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Controls Paginasi */}
          {!loading && totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '8px',
                marginTop: '30px',
                marginBottom: '20px',
              }}
            >
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="admin-btn-cancel"
                style={{
                  padding: '8px 14px',
                  opacity: page === 1 ? 0.5 : 1,
                  cursor: page === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                Sebelumnya
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  style={{
                    padding: '8px 14px',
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
              ))}

              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="admin-btn-cancel"
                style={{
                  padding: '8px 14px',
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

      <PopUp
        isOpen={Boolean(selectedMovie)}
        onClose={handleCloseDetail}
        title={selectedMovie ? `Detail Film: ${selectedMovie.title}` : ''}
      >
        {selectedMovie && (() => {
          const isMovieComingSoon = checkIsComingSoon(selectedMovie.status);

          return (
            <div className="catalog-modal-content" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}>
                  <img
                    src={
                      selectedMovie.poster
                        ? selectedMovie.poster.startsWith('http')
                          ? selectedMovie.poster
                          : `http://127.0.0.1:8000${selectedMovie.poster}`
                        : 'https://via.placeholder.com/180x250?text=No+Poster'
                    }
                    alt={selectedMovie.title}
                    style={{ width: '140px', height: '200px', objectFit: 'cover', borderRadius: '8px' }}
                  />
                  <span
                    className={`user-status-badge ${
                      isMovieComingSoon ? 'badge-coming' : 'badge-showing'
                    }`}
                    style={{ position: 'absolute', top: '8px', left: '8px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    {isMovieComingSoon ? <IconHourglass /> : <IconFilm />}
                    {isMovieComingSoon ? 'Coming Soon' : 'Now Showing'}
                  </span>
                </div>

                <div style={{ flex: 1, minWidth: '200px' }}>
                  <h2 style={{ margin: '0 0 10px 0', color: '#fff' }}>{selectedMovie.title}</h2>
                  <p style={{ margin: '6px 0', color: '#aaa', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <IconClock /> Durasi: <strong>{selectedMovie.duration_minutes} Menit</strong>
                  </p>
                  <p style={{ margin: '6px 0', color: '#ffc107', fontSize: '1.1rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <IconTag /> Harga Tiket: Rp {Number(selectedMovie.price).toLocaleString('id-ID')}
                  </p>
                  <p style={{ margin: '8px 0 0 0', fontSize: '0.9rem', color: isMovieComingSoon ? '#17a2b8' : '#28a745', fontWeight: 'bold' }}>
                    Status: {isMovieComingSoon ? 'Coming Soon (Segera Tayang)' : 'Now Showing (Sedang Tayang)'}
                  </p>
                </div>
              </div>

              <div>
                <h4 style={{ margin: '10px 0 5px 0', color: '#fff' }}>Sinopsis / Deskripsi:</h4>
                <p style={{ color: '#ccc', lineHeight: '1.5', fontSize: '0.95rem' }}>
                  {selectedMovie.description || 'Tidak ada deskripsi tersedia untuk film ini.'}
                </p>
              </div>

              <div>
                <h4 style={{ margin: '10px 0 8px 0', color: '#fff' }}>Pilih Jam & Studio Tayang:</h4>
                {isMovieComingSoon ? (
                  <p style={{ color: '#17a2b8', fontSize: '0.9rem', margin: '5px 0', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <IconLock /> Film ini berstatus Coming Soon. Pemesanan tiket belum dibuka.
                  </p>
                ) : selectedMovie.showtimes && selectedMovie.showtimes.length > 0 ? (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {selectedMovie.showtimes.map((st) => {
                      const isSelected = selectedShowtimeId === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setSelectedShowtimeId(st.id)}
                          style={{
                            padding: '10px 14px',
                            borderRadius: '8px',
                            background: isSelected ? '#ffcc00' : '#2a2a2a',
                            color: isSelected ? '#000000' : '#ffffff',
                            border: isSelected ? '2px solid #ffcc00' : '1px solid #444444',
                            fontWeight: isSelected ? 'bold' : 'normal',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            textAlign: 'left',
                          }}
                        >
                          <div style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>
                            {st.studio_name || 'Studio'}
                          </div>
                          <div style={{ fontSize: '0.8rem', marginTop: '2px' }}>
                            {new Date(st.show_time).toLocaleString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ color: '#ff6b6b', fontSize: '0.9rem', margin: '5px 0' }}>
                    Belum ada jadwal tayang yang tersedia untuk film ini.
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '15px' }}>
                <button
                  type="button"
                  className="admin-btn-cancel"
                  onClick={handleCloseDetail}
                >
                  Tutup
                </button>
                <button
                  type="button"
                  className="btn-user-primary"
                  disabled={isMovieComingSoon || !selectedShowtimeId}
                  onClick={() => {
                    if (isMovieComingSoon) {
                      showAlert.error('Film ini berstatus Coming Soon dan belum bisa dipesan.');
                      return;
                    }
                    if (selectedShowtimeId) {
                      handleProceedToSeats(selectedShowtimeId);
                    } else {
                      showAlert.error('Silakan pilih jam tayang terlebih dahulu.');
                    }
                  }}
                  style={{
                    padding: '8px 18px',
                    fontWeight: 'bold',
                    opacity: isMovieComingSoon || !selectedShowtimeId ? 0.5 : 1,
                    cursor: isMovieComingSoon || !selectedShowtimeId ? 'not-allowed' : 'pointer',
                    backgroundColor: isMovieComingSoon ? '#4a4a4a' : undefined,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  {isMovieComingSoon ? (
                    <>
                      <IconBan /> Belum Bisa Dipesan
                    </>
                  ) : (
                    <>
                      <IconTicket /> Pilih Kursi & Pesan
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })()}
      </PopUp>
    </div>
  );
};