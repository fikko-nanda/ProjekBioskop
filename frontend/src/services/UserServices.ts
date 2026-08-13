import api from '../api/axios';

export interface UserData {
  id: number;
  username: string;
  email: string;
  role?: string;
  phone_number?: string;
  date_joined?: string;
  is_staff?: boolean;
}

// Interface untuk menangani format respon paginasi Django REST Framework
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export const userService = {
  // Updated: Menerima parameter search & page, serta mengembalikan PaginatedResponse
  getUsers: async (
    search: string = '',
    page: number = 1
  ): Promise<PaginatedResponse<UserData>> => {
    const res = await api.get<PaginatedResponse<UserData>>('/auth/admin/users/', {
      params: {
        search,
        page,
      },
    });
    return res.data;
  },

  updateUser: async (id: number | string, data: Partial<UserData>): Promise<UserData> => {
    const res = await api.patch<UserData>(`/auth/admin/users/${id}/`, data);
    return res.data;
  },

  deleteUser: async (id: number | string): Promise<void> => {
    await api.delete(`/auth/admin/users/${id}/`);
  },

  getProfile: async (): Promise<UserData> => {
    const res = await api.get<UserData>('/auth/profile/');
    return res.data;
  },

  requestPasswordReset: async (email: string): Promise<void> => {
    await api.post('/auth/forgot-password/', { email });
  },

  confirmPasswordReset: async (payload: {
    uidb64: string;
    token: string;
    new_password: string;
  }): Promise<void> => {
    await api.post('/auth/reset-password/', payload);
  },
};