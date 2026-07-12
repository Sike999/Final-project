import { useState, useCallback } from 'react';
import { syncApi, buildSyncWsUrl } from '../api';
import { useUserStore } from './userContext';
import { usePlayerStore } from './tracksContext';
import type { SyncStatePatch } from './tracksContext';

export const syncService = () => {
    const { user } = useUserStore()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string[] | null>(null)
    const participants = usePlayerStore((state) => state.syncParticipants)
    const roomClosedReason = usePlayerStore((state) => state.syncRoomClosedReason)
    const setSyncSocket = usePlayerStore((state) => state.setSyncSocket)
    const setSyncRoomId = usePlayerStore((state) => state.setSyncRoomId)
    const setSyncParticipants = usePlayerStore((state) => state.setSyncParticipants)
    const setSyncRoomClosedReason = usePlayerStore((state) => state.setSyncRoomClosedReason)
    const applyRemoteSync = usePlayerStore((state) => state.applyRemoteSync)

    const createRoom = useCallback(async (name: string) => {
        if (!user) {
            setError(['User not found'])
            return null
        }
        setLoading(true)
        setError(null)
        try {
            const { data } = await syncApi.createRoom(name)
            return data
        } catch (err: any) {
            setError([err.response?.data?.error || 'Failed to create room'])
            return null
        } finally {
            setLoading(false)
        }
    }, [user])

    const deleteRoom = useCallback(async (roomId: number) => {
        if (!user) {
            setError(['User not found'])
            return false
        }
        try {
            await syncApi.deleteRoom(roomId)
            return true
        } catch (err: any) {
            setError([err.response?.data?.error || 'Failed to delete room'])
            return false
        }
    }, [user])

    const fetchRooms = useCallback(async () => {
        if (!user) {
            return null
        }
        try {
            const { data } = await syncApi.fetchRooms()
            setError(null)
            return data
        } catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch rooms'])
            return null
        }
    }, [user])

    const disconnect = useCallback(() => {
        const socket = usePlayerStore.getState().syncSocket
        if (socket) {
            socket.onclose = null
            socket.close()
        }
        setSyncSocket(null)
        setSyncRoomId(null)
        setSyncParticipants([])
    }, [setSyncSocket, setSyncRoomId, setSyncParticipants])

    const connectToRoom = useCallback((inviteCode: string) => {
        const existing = usePlayerStore.getState().syncSocket
        if (existing) {
            existing.onclose = null
            existing.close()
        }

        setSyncRoomClosedReason(null)
        setError(null)
        const socket = new WebSocket(buildSyncWsUrl(inviteCode))

        socket.onopen = () => {
            setSyncSocket(socket)
        }

        socket.onmessage = (event) => {
            let message: any
            try {
                message = JSON.parse(event.data)
            } catch {
                return
            }

            if (message.type === 'sync-state') {
                if (message.roomId !== undefined) setSyncRoomId(message.roomId)
                const patch: SyncStatePatch = {}
                if (message.currentTrack !== undefined) patch.currentTrack = message.currentTrack
                if (message.queue !== undefined) patch.queue = message.queue
                if (message.currentIndex !== undefined) patch.currentIndex = message.currentIndex
                if (message.isPlaying !== undefined) patch.isPlaying = message.isPlaying
                if (message.progress !== undefined) patch.progress = message.progress
                applyRemoteSync(patch)
            } else if (message.type === 'state-update') {
                applyRemoteSync(message.patch || {})
            } else if (message.type === 'presence') {
                setSyncParticipants(message.participants || [])
            } else if (message.type === 'room-closed') {
                setSyncRoomClosedReason(message.reason || 'closed')
                disconnect()
            } else if (message.type === 'error') {
                setError([message.message || 'Sync connection error'])
                disconnect()
            }
        }

        socket.onclose = () => {
            setSyncSocket(null)
            setSyncRoomId(null)
        }
    }, [setSyncSocket, setSyncRoomId, setSyncParticipants, setSyncRoomClosedReason, applyRemoteSync, disconnect])

    return { createRoom, deleteRoom, fetchRooms, connectToRoom, disconnect, participants, roomClosedReason, loading, error }
}
