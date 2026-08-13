import api from '../api/axios';
import type { Studio } from '../types';

export const studioService = {
  getStudios: async (): Promise<Studio[]> => {
    const res = await api.get<Studio[]>('/movies/studio/');
    return res.data;
  },

  createStudio: async (data: { name: string; capacity: number }): Promise<Studio> => {
    const res = await api.post<Studio>('/movies/studio/', data);
    return res.data;
  },

  updateStudio: async (id: number | string, data: { name: string; capacity: number }): Promise<Studio> => {
    const res = await api.put<Studio>(`/movies/studio/${id}/`, data);
    return res.data;
  },

  deleteStudio: async (id: number | string): Promise<void> => {
    await api.delete(`/movies/studio/${id}/`);
  },
};