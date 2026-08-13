import React, { useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import { movieService } from '../../services/MovieServices';
import { bookingService } from '../../services/BookingServices';
import { showAlert } from '../../utils/Alert';
import type { Movie, AdminBooking } from '../../types';

export const AdminBookingHistory: React.FC = () => {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [selectedMovie, setSelectedMovie] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // 1. Load daftar film untuk filter dropdown via movieService
  useEffect(() => {
    movieService
      .getMovies()
      .then((data: Movie[] | { results?: Movie[] }) => {
        if (Array.isArray(data)) {
          setMovies(data);
        } else if (data && 'results' in data && Array.isArray(data.results)) {
          setMovies(data.results);
        } else {
          setMovies([]);
        }
      })
      .catch((err) => {
        const error = err as AxiosError<{ detail?: string; error?: string }>;
        showAlert.error(
          error.response?.data?.detail ||
            error.response?.data?.error ||
            'Gagal memuat daftar film'
        );
      });
  }, []);

  // 2. Load riwayat transaksi admin via bookingService (Dengan AbortController)
  useEffect(() => {
    const controller = new AbortController();

    bookingService.getAdminHistory(selectedMovie, { signal: controller.signal })
      .then((data) => {
        setBookings(data || []);
      })
      .catch((err) => {
        if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return;
        const error = err as AxiosError<{ detail?: string; error?: string }>;
        showAlert.error(error.response?.data?.detail || error.response?.data?.error || 'Gagal memuat riwayat transaksi admin.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [selectedMovie]);

  const handleMovieChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLoading(true);
    setSelectedMovie(e.target.value);
  };

  const handleApprove = async (orderId: string) => {
    const isConfirmed = await showAlert.confirm(
      'Konfirmasi Persetujuan',
      `Yakin ingin menyetujui transaksi ${orderId}?`
    );

    if (!isConfirmed) return;

    try {
      await bookingService.approveTransaction(orderId);
      showAlert.success(`Transaksi ${orderId} berhasil disetujui!`);

      // Update state lokal
      setBookings((prev) =>
        prev.map((b) => (b.order_id === orderId ? { ...b, status: 'PAID' } : b))
      );
    } catch {
      showAlert.error('Gagal menyetujui transaksi.');
    }
  };

  const handleCancel = async (orderId: string) => {
    const isConfirmed = await showAlert.confirm(
      'Konfirmasi Pembatalan',
      `Yakin ingin membatalkan transaksi ${orderId}?`
    );

    if (!isConfirmed) return;

    try {
      await bookingService.cancelTransaction(orderId);
      showAlert.success(`Transaksi ${orderId} berhasil dibatalkan!`);

      // Update state lokal
      setBookings((prev) =>
        prev.map((b) => (b.order_id === orderId ? { ...b, status: 'CANCELED' } : b))
      );
    } catch {
      showAlert.error('Gagal membatalkan transaksi.');
    }
  };

  // Safe Filter Status Lunas & Checked-In (Dihitung ke Pendapatan)
  const paidBookings = bookings.filter((b) => {
    const statusLower = (b.status || '').toLowerCase();
    return statusLower === 'paid' || statusLower === 'settlement' || statusLower === 'checked_in';
  });

  const totalTicketsSold = paidBookings.reduce((sum, b) => sum + (Number(b.total_seats) || 0), 0);
  const totalRevenue = paidBookings.reduce((sum, b) => sum + (Number(b.total_amount) || 0), 0);

  return (
    <div style={{ padding: '30px', color: '#fff', maxWidth: '1100px', margin: '0 auto' }}>
      <h2>Laporan & Riwayat Penjualan Tiket (Admin)</h2>

      <div style={{ display: 'flex', gap: '20px', margin: '20px 0', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: '1', minWidth: '250px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Filter Berdasarkan Film:</label>
          <select
            value={selectedMovie}
            onChange={handleMovieChange}
            style={{ width: '100%', padding: '10px', borderRadius: '4px', background: '#222', color: '#fff', border: '1px solid #444' }}
          >
            <option value="">-- Semua Film --</option>
            {movies.map((m) => (
              <option key={m.id} value={m.id}>{m.title}</option>
            ))}
          </select>
        </div>

        <div style={{ background: '#1e1e1e', padding: '15px 25px', borderRadius: '6px', borderLeft: '4px solid #28a745' }}>
          <span style={{ fontSize: '12px', color: '#aaa' }}>Total Tiket Terjual</span>
          <h3 style={{ margin: '5px 0 0 0', color: '#28a745' }}>{totalTicketsSold} Tiket</h3>
        </div>

        <div style={{ background: '#1e1e1e', padding: '15px 25px', borderRadius: '6px', borderLeft: '4px solid #0d6efd' }}>
          <span style={{ fontSize: '12px', color: '#aaa' }}>Total Pendapatan (PAID)</span>
          <h3 style={{ margin: '5px 0 0 0', color: '#0d6efd' }}>Rp {totalRevenue.toLocaleString('id-ID')}</h3>
        </div>
      </div>

      {loading ? (
        <p style={{ marginTop: '20px' }}>Memuat data transaksi...</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#181818', borderRadius: '6px', overflow: 'hidden' }}>
          <thead>
            <tr style={{ background: '#282828', textAlign: 'left', borderBottom: '2px solid #333' }}>
              <th style={{ padding: '12px' }}>Order ID</th>
              <th style={{ padding: '12px' }}>Pengunjung</th>
              <th style={{ padding: '12px' }}>Film</th>
              <th style={{ padding: '12px' }}>Studio / Kursi</th>
              <th style={{ padding: '12px' }}>Total</th>
              <th style={{ padding: '12px' }}>Status</th>
              <th style={{ padding: '12px' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '20px', color: '#aaa' }}>Belum ada data transaksi.</td>
              </tr>
            ) : (
              bookings.map((b) => {
                const statusLower = (b.status || '').toLowerCase();
                const isPaid = statusLower === 'paid' || statusLower === 'settlement';
                const isCheckedIn = statusLower === 'checked_in';
                const isPending = statusLower === 'pending';

                const seatsDisplay = Array.isArray(b.seats) 
                  ? b.seats.join(', ') 
                  : (b.seats || '-');

                // Konfigurasi warna badge status
                let badgeBg = '#dc3545'; // Default Merah (Canceled / Failed / Expired)
                let badgeColor = '#fff';

                if (isPaid) {
                  badgeBg = '#28a745'; // Hijau untuk Paid
                  badgeColor = '#fff';
                } else if (isCheckedIn || isPending) {
                  badgeBg = '#ffc107'; // Kuning untuk Checked_In & Pending
                  badgeColor = '#000';  // Teks Hitam
                }

                return (
                  <tr key={b.id || b.order_id} style={{ borderBottom: '1px solid #2a2a2a' }}>
                    <td style={{ padding: '12px', fontSize: '14px', fontWeight: 'bold' }}>{b.order_id || '-'}</td>
                    <td style={{ padding: '12px' }}>
                      <div><strong>{b.user_name || 'Tanpa Nama'}</strong></div>
                      <small style={{ color: '#aaa' }}>{b.user_email || '-'}</small>
                    </td>
                    <td style={{ padding: '12px' }}>{b.movie_title || '-'}</td>
                    <td style={{ padding: '12px' }}>
                      <div>{b.studio || '-'}</div>
                      <small style={{ color: '#ffc107' }}>
                        Kursi: {seatsDisplay} ({b.total_seats || 0} kursi)
                      </small>
                    </td>
                    <td style={{ padding: '12px', fontWeight: 'bold' }}>
                      Rp {Number(b.total_amount || 0).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: 'bold',
                        background: badgeBg,
                        color: badgeColor
                      }}>
                        {(b.status || 'UNKNOWN').toUpperCase()}
                      </span>
                    </td>
                    
                    <td style={{ padding: '12px' }}>
                      {isPending ? (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button 
                            className="admin-btn-approve" 
                            onClick={() => handleApprove(b.order_id)}
                          >
                            ✓ Approve
                          </button>
                          <button 
                            className="admin-btn-cancel-trx" 
                            onClick={() => handleCancel(b.order_id)}
                          >
                            ✕ Batal
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#666', fontStyle: 'italic' }}>
                          Tidak ada aksi
                        </span>
                      )}
                    </td>
                    
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      )}
    </div>
  );
};