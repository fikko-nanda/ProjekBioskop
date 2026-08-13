import api from '../api/axios';
import type { AxiosRequestConfig } from 'axios';
import type { AdminBooking, BookingHistory, Seat } from '../types';

export interface SeatsResponse {
  seats: Seat[];
  studio: string;
  movie_title?: string;
  show_time?: string;
}

export interface CheckoutResponse {
  snap_token: string;
  order_id: string;
}

export interface GetUserHistoryParams {
  search?: string;
  status?: string;
}

export const bookingService = {
  // --- USER SIDE ---

  // Ambil riwayat pemesanan milik user yang sedang login dengan filter & search
  getUserHistory: async (params?: GetUserHistoryParams): Promise<BookingHistory[]> => {
    const res = await api.get<BookingHistory[]>('/bookings/history/', { params });
    return res.data;
  },

  // Batalkan pesanan & kosongkan kursi (Dipakai di Profile.tsx saat batal/tutup modal Midtrans)
  cancelBooking: async (orderId: string): Promise<void> => {
    await api.post(`/bookings/cancel/${orderId}/`);
  },

  // Periksa status pembayaran ter-update ke backend (Dipakai di Profile.tsx)
  checkBookingStatus: async (orderId: string): Promise<void> => {
    await api.get(`/bookings/check-status/${orderId}/`);
  },
  
  // Ambil daftar kursi berdasarkan showtimeId
  getSeatsByShowtime: async (showtimeId: number | string): Promise<SeatsResponse> => {
    const res = await api.get<SeatsResponse>(`/movies/showtimes/${showtimeId}/seats/`);
    return res.data;
  },

  // Proses checkout untuk mendapatkan Snap Token Midtrans
  checkout: async (showtimeId: number, seatIds: number[]): Promise<CheckoutResponse> => {
    const res = await api.post<CheckoutResponse>('/bookings/checkout/', {
      showtime_id: showtimeId,
      seat_ids: seatIds,
    });
    return res.data;
  },

  // Verifikasi/Notifikasi pembayaran
  verifyPayment: async (orderId: string, transactionStatus: string = 'settlement'): Promise<void> => {
    await api.post('/bookings/webhook/', {
      order_id: orderId,
      transaction_status: transactionStatus,
    });
  },

  getBookings: async () => {
    const res = await api.get('/bookings/');
    return res.data;
  },

  createBooking: async (payload: { showtime_id: number; seats: string[] }) => {
    const res = await api.post('/bookings/', payload);
    return res.data;
  },

  // --- ADMIN SIDE ---

  // Riwayat transaksi untuk panel Admin
  getAdminHistory: async (movieId?: string, config?: AxiosRequestConfig): Promise<AdminBooking[]> => {
    const url = movieId 
      ? `/bookings/admin/history/?movie_id=${movieId}` 
      : '/bookings/admin/history/';
    const res = await api.get<AdminBooking[]>(url, config);
    return res.data;
  },

  approveTransaction: async (orderId: string): Promise<void> => {
    await api.post(`/bookings/approve/${orderId}/`);
  },

  cancelTransaction: async (orderId: string): Promise<void> => {
    await api.post(`/bookings/admin/cancel/${orderId}/`);
  },

 
  checkInTicket: async (orderId: string): Promise<{ message: string; booking: AdminBooking }> => {
  const res = await api.post('/bookings/check-in/', { order_id: orderId });
  return res.data;
},
};