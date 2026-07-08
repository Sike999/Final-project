import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { api } from '../api';

type Track = {
    id: number;
    artist: string;
    isLiked: boolean;
    title: string;
    duration: number;
    fileKey: string;
    coverUrl: string;
    waveform: JSON;
};

type PlayerState = {
    currentTrack: Track | null;
    queue: Track[];
    currentIndex: number;
    isPlaying: boolean;
    progress: number;
    volume: number;
    isMuted: boolean;
    isLoading: boolean;
    error: string | null;

    setCurrentTrack: (track: Track | null) => void;
    setQueue: (queue: Track[]) => void;
    playTrack: (track: Track, queue?: Track[]) => void;
    playNext: () => void;
    playPrevious: () => void;
    togglePlay: () => void;
    setProgress: (progress: number) => void;
    setVolume: (volume: number) => void;
    toggleMute: () => void;
    
    fetchTrackById: (id: number) => Promise<void>;
    fetchQueue: () => Promise<void>;
    saveProgress: (trackId: number, progress: number) => Promise<void>;
    
    restoreState: () => void;
};

export const usePlayerStore = create<PlayerState>()(
    devtools(
        persist(
            (set, get) => ({
                currentTrack: null,
                queue: [],
                currentIndex: -1,
                isPlaying: false,
                progress: 0,
                volume: 80,
                isMuted: false,
                isLoading: false,
                error: null,

                setCurrentTrack: (track) => set({ currentTrack: track }),
                
                setQueue: (queue) => set({ queue, currentIndex: queue.length > 0 ? 0 : -1 }),
                
                togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
                
                setProgress: (progress) => set({ progress }),
                
                setVolume: (volume) => set({ volume, isMuted: volume === 0 }),
                
                toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),

                playTrack: (track, queue) => {
                    if (queue) {
                        const index = queue.findIndex(t => t.id === track.id);
                        set({
                            currentTrack: track,
                            queue,
                            currentIndex: index !== -1 ? index : 0,
                            isPlaying: true,
                            progress: 0,
                        });
                    } else {
                        set({
                            currentTrack: track,
                            isPlaying: true,
                            progress: 0,
                        });
                    }
                },

                playNext: () => {
                    const { queue, currentIndex, currentTrack } = get();
                    if (!queue.length || currentIndex === -1) return;

                    const nextIndex = currentIndex + 1;
                    if (nextIndex >= queue.length) {
                        set({ isPlaying: false, progress: 0 });
                        return;
                    }

                    const nextTrack = queue[nextIndex];
                    set({
                        currentTrack: nextTrack,
                        currentIndex: nextIndex,
                        isPlaying: true,
                        progress: 0,
                    });

                    if (currentTrack) {
                        get().saveProgress(currentTrack.id, 0);
                    }
                },

                playPrevious: () => {
                    const { queue, currentIndex, progress } = get();
                    if (!queue.length || currentIndex <= 0) return;

                    if (progress > 5) {
                        set({ progress: 0 });
                        return;
                    }

                    const prevIndex = currentIndex - 1;
                    set({
                        currentTrack: queue[prevIndex],
                        currentIndex: prevIndex,
                        progress: 0,
                    });
                },

                fetchTrackById: async (id: number) => {
                    set({ isLoading: true, error: null });
                    try {
                        const { data } = await api.get(`/tracks/${id}`);
                        set({ currentTrack: data, isLoading: false });
                    } catch (error: any) {
                        set({ error: error.message, isLoading: false });
                    }
                },

                fetchQueue: async () => {
                    set({ isLoading: true });
                    try {
                        const { data } = await api.get('/tracks/queue');
                        set({ queue: data, currentIndex: 0, isLoading: false });
                        if (data.length > 0) {
                            set({ currentTrack: data[0] });
                        }
                    } catch (error: any) {
                        set({ error: error.message, isLoading: false });
                    }
                },

                saveProgress: async (trackId: number, progress: number) => {
                    try {
                        await api.post(`/tracks/${trackId}/progress`, { progress });
                    } catch (error) {
                        console.error('Failed to save progress:', error);
                    }
                },

                restoreState: () => {
                    const state = get();
                    if (state.currentTrack) {

                        api.get(`/tracks/${state.currentTrack.id}/progress`)
                            .then(({ data }) => {
                                set({ progress: data.progress || 0 });
                            })
                            .catch(() => {});
                    }
                },
            }),
            {
                name: 'player-storage',
                partialize: (state) => ({
                    currentTrack: state.currentTrack,
                    queue: state.queue,
                    currentIndex: state.currentIndex,
                    isPlaying: state.isPlaying,
                    progress: state.progress,
                    volume: state.volume,
                    isMuted: state.isMuted,
                }),
            }
        ),
        { name: 'PlayerStore' }
    )
);