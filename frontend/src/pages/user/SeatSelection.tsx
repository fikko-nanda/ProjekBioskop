import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { bookingService } from '../../services/BookingServices';
import { showAlert } from '../../utils/Alert';
import type { Seat } from '../../types';
import { SeatGridSkeleton } from '../../components/common/Loading';
import { LoadingOverlay } from '../../components/common/LoadingOverlay';
import '../../styles/user.css';

interface SnapResult {
  order_id?: string;
  status_code?: string;
  transaction_status?: string;
  [key: string]: unknown;
}

declare global {
  interface Window {
    snap: {
      pay: (token: string, options?: object) => void;
    };
  }
}

export const SeatSelection: React.FC = () => {
  const { showtimeId } = useParams<{ showtimeId: string }>();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState<number[]>([]);
  const [studioName, setStudioName] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!showtimeId) return;

    bookingService
      .getSeatsByShowtime(showtimeId)
      .then((data) => {
        setSeats(data.seats || []);
        setStudioName(data.studio || '');
      })
      .catch((err) => {
        const error = err as AxiosError<{ error?: string; detail?: string }>;
        showAlert.error(error.response?.data?.error || error.response?.data?.detail || 'Gagal memuat data kursi.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [showtimeId]);

  const toggleSeat = (seatId: number, isAvailable: boolean) => {
    if (!isAvailable) return;
    if (selectedSeatIds.includes(seatId)) {
      setSelectedSeatIds(selectedSeatIds.filter((id) => id !== seatId));
    } else {
      setSelectedSeatIds([...selectedSeatIds, seatId]);
    }
  };

  const handleCheckout = async () => {
    if (selectedSeatIds.length === 0) {
      showAlert.warning('Pilih minimal satu kursi!');
      return;
    }

    if (!showtimeId) return;

    setIsSubmitting(true);

    try {
      const { snap_token, order_id } = await bookingService.checkout(
        Number(showtimeId),
        selectedSeatIds
      );

      window.snap.pay(snap_token, {
        onSuccess: async (result?: SnapResult) => {
          const activeOrderId = result?.order_id || order_id;

          try {
            await bookingService.verifyPayment(activeOrderId, 'settlement');
          } catch {
            // Handled via backend notification
          }

          showAlert.success('Pembayaran Berhasil!');
          navigate('/profile');
        },
        onPending: () => {
          showAlert.info('Menunggu pembayaran Anda...');
          navigate('/profile');
        },
        onError: () => {
          showAlert.error('Pembayaran gagal!');
          setIsSubmitting(false);
        },
        onClose: () => {
          showAlert.warning('Anda menutup halaman pembayaran.');
          setIsSubmitting(false);
        },
      });
    } catch (err) {
      const error = err as AxiosError<{ error?: string; detail?: string }>;
      const errorMsg = error.response?.data?.error || error.response?.data?.detail || 'Gagal melakukan pemesanan kursi.';
      showAlert.error(errorMsg);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="user-container seat-selection-container">
      <div className="user-header text-center">
        <h1 className="user-title">
          PILIH KURSI {studioName ? `- ${studioName.toUpperCase()}` : ''}
        </h1>
        <p className="user-subtitle">
          Silakan pilih posisi kursi yang ingin Anda tempati
        </p>
      </div>

      {loading ? (
        <SeatGridSkeleton />
      ) : (
        <>
          {/* Visual Layar Bioskop */}
          <div className="cinema-screen">LAYAR CINEMA</div>

          {/* Grid Kursi Dinamis dari API */}
          <div className="seat-grid">
            {seats.map((seat) => {
              const isSelected = selectedSeatIds.includes(seat.id);
              let seatStatusClass = 'seat-available';

              if (!seat.is_available) {
                seatStatusClass = 'seat-unavailable';
              } else if (isSelected) {
                seatStatusClass = 'seat-selected';
              }

              return (
                <button
                  key={seat.id}
                  disabled={!seat.is_available || isSubmitting}
                  onClick={() => toggleSeat(seat.id, seat.is_available)}
                  className={`seat-item ${seatStatusClass}`}
                >
                  {seat.seat_number}
                </button>
              );
            })}
          </div>

          {/* Legend Informasi Kursi */}
          <div className="seat-legend">
            <div className="legend-item">
              <span className="legend-box seat-available"></span> Tersedia
            </div>
            <div className="legend-item">
              <span className="legend-box seat-selected"></span> Dipilih
            </div>
            <div className="legend-item">
              <span className="legend-box seat-unavailable"></span> Terisi
            </div>
          </div>

          {/* Tombol Checkout */}
          <div className="checkout-action-wrapper">
            <button
              onClick={handleCheckout}
              disabled={isSubmitting || selectedSeatIds.length === 0}
              className="btn-checkout"
            >
              {isSubmitting
                ? 'Memproses Transaksi...'
                : `Bayar Sekarang (${selectedSeatIds.length} Kursi Dipilih)`}
            </button>
          </div>
        </>
      )}

      {/* Loading Overlay */}
      {isSubmitting && (
        <LoadingOverlay message="Menyiapkan pembayaran & mengunci kursi..." />
      )}
    </div>
  );
};