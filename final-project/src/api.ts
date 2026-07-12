import axios, {type InternalAxiosRequestConfig } from "axios";
import { type RefreshResponse, type AuthResponse, type Role, } from "./types";
export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true
})

export async function getGenreImages() {
    const response = await api.get('images/genreImages')
    return response.data
}

let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

api.interceptors.request.use((config: InternalAxiosRequestConfig ) => {
    if (accessToken && config.headers) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
})

let refreshPromise: Promise<string | null> | null = null;

api.interceptors.response.use((response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }


    if (!refreshPromise) {
      refreshPromise = refreshToken().finally(() => {
        refreshPromise = null;
      });
    }

    const accessToken = await refreshPromise;

    if (accessToken) {
      originalRequest._retry = true;
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return api(originalRequest);
    }
    setAccessToken(null);
    window.location.href = '/login';
    return Promise.reject(error);
  },
);

async function refreshToken(): Promise<string | null> {
  try {
    const { data } = await api.post<RefreshResponse>(
      `${import.meta.env.VITE_API_URL}/auth/refresh`,
      {},
      { withCredentials: true },
    );
    setAccessToken(data.accessToken);
    return data.accessToken;
  } catch {
    return null;
  }
}



export const authApi = {
  register: (email: string, name: string, password: string, role: Role, nickname?: string,) => api.post<AuthResponse>('/auth/register', { email, name, password, role, nickname }),

  login: (email: string, password: string) => api.post<AuthResponse>('/auth/login', { email, password }),

  logout: () => api.post('/auth/logout'),

  getProfile: () => api.get('/auth/profile'),
};


export const userApi = {
  setAvatar: (formData: FormData) => api.post('/users/avatar', formData),
  setProfileCover: (formData: FormData) => api.post('/users/profileCover', formData),
  resetName: (name: string) => api.post('/users/rename', { name }),
  addAlbum: (formData: FormData) => api.post('/users/addAlbum', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  }),
  addTrack: (formData: FormData) => api.post('/users/addTrack', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  }),
  getTotalPlays: (artistId: number) => api.get(`/users/${artistId}/total-plays`),
  fetchPublicProfile: (userId: number) => api.get(`/users/${userId}`),
}

export const playlistApi = {
  fetchPlaylists: (id: number) => api.get(`/playlists/${id}`),
  fetchPlaylist: (playlistId: number) => api.get(`/playlists/album/${playlistId}`),
  deletePlaylist: (playlistId: number) => api.delete(`/playlists/${playlistId}`),
  toggleVisibility: (playlistId: number) => api.post(`/playlists/${playlistId}/toggle-public`),
  addTrackToPlaylist: (playlistId: number, trackId: number) => api.post(`/playlists/${playlistId}/tracks/${trackId}`),
}

export const searchApi = {
  searchTracks: (q: string) => api.get(`/tracks/search?q=${encodeURIComponent(q)}`),
  searchArtists: (q: string) => api.get(`/users/search?q=${encodeURIComponent(q)}`),
  searchAlbums: (q: string) => api.get(`/playlists/search?q=${encodeURIComponent(q)}`),
}

export const trackApi = {
  fetchTracksByLimit: (userId: number, page: number) => api.get(`/tracks/${userId}?page=${page}`),
  deleteTrack: (trackId: number) => api.delete(`/tracks/${trackId}`),
  fetchLikedTracks: (page: number) => api.get(`/tracks/liked?page=${page}`),
  likeTrack: (trackId: number) => api.post(`/tracks/like/${trackId}`),
  countLikes: () => api.get('/tracks/like/count'),
  getTrack: (trackId: number) => api.get(`/tracks/single/${trackId}`),
  incrementPlays: (trackId: number) => api.post(`/tracks/${trackId}/increment`),
  recordHistory: (trackId: number) => api.post(`/tracks/${trackId}/history`),
  fetchHistory: (page: number) => api.get(`/tracks/history?page=${page}`),
  getResumeState: () => api.get('/tracks/resume'),
  fetchTracksByGenre: (genre: string, page: number) => api.get(`/tracks/genre/${encodeURIComponent(genre)}?page=${page}`),
}

export const syncApi = {
  createRoom: (name: string) => api.post(`/sync/rooms`, { name }),
  deleteRoom: (roomId: number) => api.delete(`/sync/rooms/${roomId}`),
  fetchRooms: () => api.get(`/sync/rooms`),
}

export function buildSyncWsUrl(inviteCode: string): string {
  const wsBase = (import.meta.env.VITE_API_URL as string).replace(/^http/, 'ws')
  return `${wsBase}/sync/rooms/join/${inviteCode}/ws?token=${encodeURIComponent(getAccessToken() || '')}`
}

const MINIO_URL = import.meta.env.VITE_MINIO_URL || 'http://localhost:9000'

export function resolveCoverUrl(coverUrl: string | null | undefined): string {
  if (!coverUrl) return ''
  return `${MINIO_URL}${coverUrl}`
}