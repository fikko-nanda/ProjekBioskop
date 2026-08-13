export interface User {
  id: number;
  username: string;
  email: string;
  role: 'admin' | 'user';
}
export interface Showtime {
  id: number;
  studio_name?: string;
  show_time: string;
  is_expired?: boolean;
}
export interface Movie {
  id: number;
  title: string;
  description: string;
  duration_minutes: number;
  price: number;
  poster?: string | null; 
  showtimes?: Showtime[];
  status?: 'now_showing' | 'coming_soon' | string; 
}

export interface Seat {
  id: number;
  seat_number: string;
  is_available: boolean;
}

export interface BookingHistory {
  order_id: string;
  movie_title: string;
  studio: string;
  show_time: string;
  seats: string[];
  total_amount: number;
  status: 'pending' | 'failed' | 'paid' | 'settlement';
  created_at: string;
}
export interface Studio {
  id: number | string;
  name: string;
  capacity: number; 
}
export type BookingStatus = 'pending' | 'paid' | 'checked_in' | 'expire' | 'canceled' | 'failed';
export interface AdminBooking {
  id: number;
  order_id: string;
  user_name: string;
  user_email: string;
  movie_id: number;
  movie_title: string;
  studio: string;
  show_time: string;
  seats: string[] | string;
  total_seats: number;
  total_amount: number;
  status: string;
  created_at: string;
}
export interface UserData {
  id: number;
  username: string;
  email: string;
  role?: string;
  phone_number?: string;
  date_joined?: string;
  is_staff?: boolean;
}
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
