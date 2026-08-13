import api from '../api/axios';
import type { Movie, Showtime } from '../types';

// Interface untuk menampung respons paginasi dari Django Rest Framework
export interface PaginatedMovies {
  count: number;
  next: string | null;
  previous: string | null;
  results: Movie[];
}

export const movieService = {
  getMovies: async (
    search: string = '',
    page: number = 1
  ): Promise<PaginatedMovies | Movie[]> => {
    const res = await api.get('/movies/', {
      params: {
        search,
        page,
      },
    });
    return res.data;
  },

  getMovieById: async (id: number | string): Promise<Movie> => {
    const res = await api.get(`/movies/${id}/`);
    return res.data;
  },

  createMovie: async (formData: FormData): Promise<Movie> => {
    const res = await api.post('/movies/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  updateMovie: async (id: number | string, formData: FormData): Promise<Movie> => {
    const res = await api.patch(`/movies/${id}/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  deleteMovie: async (id: number | string): Promise<void> => {
    await api.delete(`/movies/${id}/`);
  },

  deleteShowtime: async (showtimeId: number): Promise<void> => {
    await api.delete(`/movies/showtimes/${showtimeId}/`);
  },

  updateMovieStatus: async (id: number, status: string) => {
    const response = await api.patch(
      `/movies/${id}/`, 
      { status }, 
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  },
};

export const showtimeService = {
  createShowtime: async (data: { movie: number | string; studio: number | string; show_time: string }): Promise<Showtime> => {
    const res = await api.post<Showtime>('/movies/showtimes/', data);
    return res.data;
  },

  deleteShowtime: async (showtimeId: number): Promise<void> => {
    await api.delete(`/movies/showtimes/${showtimeId}/`);
  },
};

