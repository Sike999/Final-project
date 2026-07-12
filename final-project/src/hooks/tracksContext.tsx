import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { trackApi } from '../api'

export type TrackType = {
    id: number
    artists: {
        id: number,
        nickname: string
    }[]
    isLiked: boolean
    title: string
    duration: number
    fileKey: string
    coverUrl: string
}

type QueueLoader = () => Promise<TrackType[]>

export type SyncStatePatch = {
    currentTrack?: TrackType | null
    queue?: TrackType[]
    currentIndex?: number
    isPlaying?: boolean
    progress?: number
}

export type SyncParticipant = {
    id: number
    name: string
    nickname: string | null
}

type PlayerState = {
    likes: number
    currentTrack: TrackType | null
    queue: TrackType[]
    currentIndex: number
    queueLoader: QueueLoader | null
    isPlaying: boolean
    progress: number
    volume: number
    isMuted: boolean
    isLooping: boolean
    isLoading: boolean
    error: string | null
    audioRef: HTMLAudioElement | null
    syncSocket: WebSocket | null
    syncRoomId: number | null
    syncParticipants: SyncParticipant[]
    syncRoomClosedReason: string | null

    setCurrentTrack: (track: TrackType | null) => void
    setQueue: (queue: TrackType[]) => void
    playTrack: (track: TrackType, queue?: TrackType[], loader?: QueueLoader) => void
    playNext: () => Promise<void>
    playPrevious: () => void
    togglePlay: () => void
    setProgress: (progress: number) => void
    setVolume: (volume: number) => void
    toggleMute: () => void
    toggleLoop: () => void
    setLikes: (count: number) => void
    fetchTrackById: (id: number) => Promise<void>
    likeTrack: (trackId: number) => Promise<any>
    setAudioRef: (ref: HTMLAudioElement | null) => void
    seek: (time: number) => void
    addToQueue: (track: TrackType) => void
    playNextInQueue: (track: TrackType) => void
    setSyncSocket: (socket: WebSocket | null) => void
    setSyncRoomId: (roomId: number | null) => void
    setSyncParticipants: (participants: SyncParticipant[]) => void
    setSyncRoomClosedReason: (reason: string | null) => void
    applyRemoteSync: (patch: SyncStatePatch) => void
}

export const usePlayerStore = create<PlayerState>()(
    devtools(
        persist(
            (set, get) => {
            const broadcastSync = (patch: SyncStatePatch) => {
                const { syncSocket } = get()
                if (syncSocket && syncSocket.readyState === WebSocket.OPEN) {
                    syncSocket.send(JSON.stringify({ type: 'state-update', patch }))
                }
            }

            return {
                likes: 0,
                currentTrack: null,
                queue: [],
                currentIndex: -1,
                queueLoader: null,
                isPlaying: false,
                progress: 0,
                volume: 80,
                isMuted: false,
                isLooping: false,
                isLoading: false,
                error: null,
                audioRef: null,
                syncSocket: null,
                syncRoomId: null,
                syncParticipants: [],
                syncRoomClosedReason: null,

                setSyncSocket: (socket) => set({ syncSocket: socket }),

                setSyncRoomId: (roomId) => set({ syncRoomId: roomId }),

                setSyncParticipants: (participants) => set({ syncParticipants: participants }),

                setSyncRoomClosedReason: (reason) => set({ syncRoomClosedReason: reason }),

                applyRemoteSync: (patch) => {
                    set(patch as Partial<PlayerState>)
                    if (patch.progress !== undefined) {
                        const { audioRef } = get()
                        if (audioRef) audioRef.currentTime = patch.progress
                    }
                },

                likeTrack: async (trackId: number) => {
                    try {
                        const res = await trackApi.likeTrack(trackId)
                        return res.data
                    }
                    catch (err: any) {
                        return false
                    }
                },

                setLikes: (count) => set({likes:count}),

                setCurrentTrack: (track) => set({ currentTrack: track }),

                setQueue: (queue) => set({ queue, currentIndex: queue.length > 0 ? 0 : -1 }),

                setProgress: (progress) => set({ progress }),

                setVolume: (volume) => set({ volume, isMuted: volume === 0 }),

                toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),

                toggleLoop: () => set((state) => ({ isLooping: !state.isLooping })),

                setAudioRef: (ref) => set({ audioRef: ref }),

                togglePlay: () => {
                    const isPlaying = !get().isPlaying
                    set({ isPlaying })
                    broadcastSync({ isPlaying })
                },

                playTrack: (track, queue, loader) => {
                    const targetQueue = queue ?? get().queue
                    const index = targetQueue.findIndex(t => t.id === track.id)
                    const resolvedQueue = index !== -1 ? targetQueue : [track]
                    const resolvedIndex = index !== -1 ? index : 0
                    const isSameTrack = get().currentTrack?.id === track.id

                    set({
                        currentTrack: track,
                        queue: resolvedQueue,
                        currentIndex: resolvedIndex,
                        isPlaying: true,
                        progress: 0,
                        queueLoader: loader ?? null,
                    })
                    if (!isSameTrack) {
                        broadcastSync({ currentTrack: track, queue: resolvedQueue, currentIndex: resolvedIndex, isPlaying: true, progress: 0 })
                    }
                },

                seek: (time: number) => {
                    const { audioRef } = get()
                    if (!audioRef) return
                    audioRef.currentTime = time
                    set({ progress: time })
                    broadcastSync({ progress: time })
                },

                playNext: async () => {
                    const { queue, currentIndex, queueLoader } = get()
                    if (!queue.length || currentIndex === -1) return

                    const nextIndex = currentIndex + 1
                    let currentQueue = queue

                    if (nextIndex >= currentQueue.length && queueLoader) {
                        try {
                            const more = await queueLoader()
                            if (more.length > currentQueue.length) {
                                currentQueue = more
                                set({ queue: more })
                            } else {
                                set({ queueLoader: null })
                            }
                        } catch {
                            set({ queueLoader: null })
                        }
                    }

                    if (nextIndex >= currentQueue.length) {
                        set({ isPlaying: false, progress: 0 })
                        return
                    }

                    set({
                        currentTrack: currentQueue[nextIndex],
                        currentIndex: nextIndex,
                        isPlaying: true,
                        progress: 0,
                    })
                    broadcastSync({ currentTrack: currentQueue[nextIndex], currentIndex: nextIndex, isPlaying: true, progress: 0 })
                },

                playPrevious: () => {
                    const { queue, currentIndex, progress } = get()
                    if (!queue.length || currentIndex === -1) return

                    if (progress > 5 || currentIndex <= 0) {
                        get().seek(0)
                        return
                    }

                    const prevIndex = currentIndex - 1
                    set({
                        currentTrack: queue[prevIndex],
                        currentIndex: prevIndex,
                        isPlaying: true,
                        progress: 0,
                    })
                    broadcastSync({ currentTrack: queue[prevIndex], currentIndex: prevIndex, isPlaying: true, progress: 0 })
                },

                addToQueue: (track) => set((state) => ({ queue: [...state.queue, track] })),

                playNextInQueue: (track) => set((state) => {
                    const insertAt = state.currentIndex === -1 ? state.queue.length : state.currentIndex + 1
                    const queue = [...state.queue]
                    queue.splice(insertAt, 0, track)
                    return { queue }
                }),

                fetchTrackById: async (id: number) => {
                    set({ isLoading: true, error: null })
                    try {
                        const { data } = await trackApi.getTrack(id)
                        set({ currentTrack: data, isLoading: false })
                    } catch (error: any) {
                        set({ error: error.message, isLoading: false })
                    }
                },
            }
            },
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
                    isLooping: state.isLooping,
                }),
                onRehydrateStorage: () => (state) => {
                    if (state) state.isPlaying = false
                },
            }
        ),
        { name: 'PlayerStore' }
    )
)

trackApi.countLikes()
    .then(({ data }) => usePlayerStore.getState().setLikes(data))
    .catch(() => {})
