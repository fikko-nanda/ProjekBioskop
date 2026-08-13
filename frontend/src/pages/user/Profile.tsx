import React, { useEffect, useState, useCallback } from 'react';
import { AxiosError } from 'axios';
import QRCode from 'react-qr-code';
import { bookingService } from '../../services/BookingServices';
import { showAlert } from '../../utils/Alert';
import type { BookingHistory } from '../../types';
import { generateTicketPDF } from '../../utils/pdfgenerator';
import '../../styles/user.css';

type LocalBookingHistory = Omit<BookingHistory, 'duration_minutes' | 'snap_token' | 'created_at'> & {
  duration_minutes?: number;
  snap_token?: string;
  created_at?: string;
};

export const Profile: React.FC = () => {
  const [history, setHistory] = useState<LocalBookingHistory[]>([]);
  const [loading, setLoading] = useState(true);

  // State untuk Filter & Pencarian
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'paid' | 'canceled'>('all');

  // Memuat data riwayat pemesanan via Service Layer
  const fetchHistory = useCallback(async (search: string, filter: string) => {
    setLoading(true);
    try {
      const data = await bookingService.getUserHistory({
        search: search || undefined,
        status: filter !== 'all' ? filter : undefined,
      });
      setHistory(data);
    } catch (err) {
      const error = err as AxiosError<{ detail?: string; error?: string }>;
      showAlert.error(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          'Gagal memuat riwayat pemesanan.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Effect untuk otomatis fetch API saat searchQuery atau activeFilter berubah (Debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory(searchQuery, activeFilter);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery, activeFilter, fetchHistory]);

  // Handle Callback URL Midtrans saat pengalihan halaman
  useEffect(() => {
    const handleInit = async () => {
      const queryParams = new URLSearchParams(window.location.search);
      const orderId = queryParams.get('order_id');
      const transactionStatus = queryParams.get('transaction_status');

      if (orderId && ['cancel', 'expire', 'deny'].includes(transactionStatus || '')) {
        try {
          await bookingService.cancelBooking(orderId);
          showAlert.info('Transaksi dibatalkan. Kursi telah dikosongkan.');
        } catch {
          // Abaikan
        } finally {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
    };

    handleInit();
  }, []);

  // Handler Download E-Tiket PDF
  const handleDownloadPDF = async (item: LocalBookingHistory) => {
    try {
      await generateTicketPDF({
        orderId: item.order_id,
        movieTitle: item.movie_title,
        studio: item.studio,
        showTime: item.show_time,
        seats: item.seats,
        totalAmount: item.total_amount,
      });
      showAlert.success(`E-Tiket #${item.order_id} berhasil diunduh!`);
    } catch {
      showAlert.error('Gagal membuat atau mengunduh PDF tiket.');
    }
  };

  // Handler Lanjutkan Pembayaran Midtrans Snap
  const handlePayNow = (item: LocalBookingHistory) => {
    if (!item.snap_token) {
      showAlert.error('Token pembayaran tidak ditemukan.');
      return;
    }

    const snap = (
      window as unknown as {
        snap?: {
          pay: (token: string, options?: Record<string, unknown>) => void;
        };
      }
    ).snap;

    if (snap) {
      snap.pay(item.snap_token, {
        onSuccess: async () => {
          try {
            await bookingService.checkBookingStatus(item.order_id);
          } catch {
            // Abaikan
          }
          showAlert.success('Pembayaran berhasil!');
          fetchHistory(searchQuery, activeFilter);
        },
        onPending: () => {
          showAlert.info('Menunggu pembayaran diselesaikan.');
          fetchHistory(searchQuery, activeFilter);
        },
        onError: async () => {
          try {
            await bookingService.cancelBooking(item.order_id);
          } catch {
            // Abaikan
          }
          showAlert.error('Pembayaran gagal atau dibatalkan.');
          fetchHistory(searchQuery, activeFilter);
        },
        onClose: async () => {
          try {
            await bookingService.cancelBooking(item.order_id);
          } catch {
            // Abaikan
          }
          showAlert.info('Pop-up pembayaran ditutup.');
          fetchHistory(searchQuery, activeFilter);
        },
      });
    }
  };

  // Filter Penyaringan Client-Side Fallback
  const filteredHistory = history.filter((item) => {
    const matchesSearch =
      item.movie_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.order_id.toLowerCase().includes(searchQuery.toLowerCase());

    const statusStr = (item.status || '').toLowerCase();
    const isPaid = ['paid', 'settlement', 'lunas'].includes(statusStr);
    const isCanceled = ['cancel', 'canceled', 'cancelled', 'expire', 'expired', 'failed', 'deny'].includes(statusStr);

    let matchesStatus = true;
    if (activeFilter === 'paid') {
      matchesStatus = isPaid;
    } else if (activeFilter === 'canceled') {
      matchesStatus = isCanceled;
    }

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="user-container">
      {/* Header Section */}
      <div className="user-header text-center">
        <h1 className="user-title">E-TIKET SAYA</h1>
        <p className="user-subtitle">
          Daftar e-tiket aktif dan status transaksi pembayaran Anda
        </p>

        {/* Kontrol Pencarian & Filter Status */}
        <div className="search-filter-controls">
          <div className="search-wrapper">
            <input
              type="text"
              placeholder="Cari nama film atau Order ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="filter-tabs">
            <button
              type="button"
              className={`filter-tab ${activeFilter === 'all' ? 'active' : ''}`}
              onClick={() => setActiveFilter('all')}
            >
              Semua Tiket
            </button>
            <button
              type="button"
              className={`filter-tab ${activeFilter === 'paid' ? 'active' : ''}`}
              onClick={() => setActiveFilter('paid')}
            >
              Lunas / Aktif
            </button>
            <button
              type="button"
              className={`filter-tab ${activeFilter === 'canceled' ? 'active' : ''}`}
              onClick={() => setActiveFilter('canceled')}
            >
              Dibatalkan
            </button>
          </div>
        </div>
      </div>

      {/* Main Ticket Grid Section */}
      {loading ? (
        <div className="ticket-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="catalog-skeleton-card" style={{ height: '320px' }} />
          ))}
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="catalog-empty-state" style={{ textAlign: 'center', padding: '40px 0', color: '#888' }}>
          <h3>
            {searchQuery || activeFilter !== 'all'
              ? 'Tidak ada tiket yang cocok dengan pencarian Anda.'
              : 'Belum ada riwayat pemesanan.'}
          </h3>
        </div>
      ) : (
        <div className="ticket-grid">
          {filteredHistory.map((item) => {
            const statusStr = (item.status || '').toLowerCase();
            const isPaid = ['paid', 'settlement', 'lunas'].includes(statusStr);
            const isCanceled = ['cancel', 'canceled', 'cancelled', 'expire', 'expired', 'failed', 'deny'].includes(statusStr);
            const isPending = statusStr === 'pending';

            let cardStatusClass = 'pending';
            let badgeStatusClass = 'status-pending';
            let badgeText = `● ${item.status?.toUpperCase() || 'PENDING'}`;

            if (isPaid) {
              cardStatusClass = 'paid';
              badgeStatusClass = 'status-paid';
              badgeText = '● LUNAS';
            } else if (isCanceled) {
              cardStatusClass = 'canceled';
              badgeStatusClass = 'status-canceled';
              badgeText = '● CANCELED';
            }

            const formattedShowTime = item.show_time
              ? new Date(item.show_time).toLocaleString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '-';

            const seatsDisplay = Array.isArray(item.seats)
              ? item.seats.join(', ')
              : item.seats || '-';

            return (
              <div key={item.order_id} className={`e-ticket-card ${cardStatusClass}`}>
                <div className="ticket-notch notch-left"></div>
                <div className="ticket-notch notch-right"></div>

                <div className="e-ticket-header">
                  <div className="e-ticket-brand">CINEMA PASS VIP</div>
                  <span className={`status-badge ${badgeStatusClass}`}>
                    {badgeText}
                  </span>
                </div>

                <div className="e-ticket-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div className="e-ticket-id">ORDER ID: #{item.order_id}</div>
                      <h2 className="e-ticket-movie">{item.movie_title}</h2>
                    </div>

                    {isPaid && (
                      <div style={{
                        background: 'white',
                        padding: '6px',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginLeft: '12px'
                      }}>
                        <QRCode
                          value={item.order_id}
                          size={60}
                          level="H"
                        />
                      </div>
                    )}
                  </div>

                  <div className="e-ticket-info-grid" style={{ marginTop: '16px' }}>
                    <div className="info-item">
                      <span className="info-label">STUDIO</span>
                      <span className="info-value">{item.studio}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">KURSI</span>
                      <span className="info-value text-accent">{seatsDisplay}</span>
                    </div>
                    <div className="info-item full-width">
                      <span className="info-label">JAM TAYANG</span>
                      <span className="info-value">{formattedShowTime}</span>
                    </div>
                  </div>
                </div>

                <div className="ticket-divider"></div>

                <div className="e-ticket-footer">
                  <div>
                    <span className="info-label">TOTAL BAYAR</span>
                    <div className="e-ticket-price">
                      Rp {Number(item.total_amount).toLocaleString('id-ID')}
                    </div>
                  </div>

                  <div>
                    {isPaid && (
                      <button
                        type="button"
                        onClick={() => handleDownloadPDF(item)}
                        className="btn-vip-pdf"
                      >
                        Cetak PDF
                      </button>
                    )}

                    {isPending && item.snap_token && (
                      <button
                        type="button"
                        onClick={() => handlePayNow(item)}
                        className="btn-vip-pay"
                      >
                        Bayar Sekarang
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};