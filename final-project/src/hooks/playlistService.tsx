import { useState, useCallback } from 'react';
import { playlistApi } from '../api.ts';
import { useUserStore } from './userContext.tsx';

export const playlistService = () => {
    const { user } = useUserStore()
    const [loading, setLoading] = useState<boolean>(false)
    const [error, setError] = useState<string[] | null>(null)
    
    const fetchPlaylists = useCallback(async (id: number) => {

        if (!user) {
            setError(['User not found'])
            return null
        }
        setLoading(true)
        setError(null)

        try {
            const responce = await playlistApi.fetchPlaylists(id)
            return responce.data
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch playlists'])
        } finally {
            setLoading(false)
        }
    },[user])

    const fetchUserTracksByPlaylist = useCallback(async (userId: number, playlistId: number) => {
        if (!user) {
            setError(['User not found'])
            return null
        }
        setLoading(true)
        setError(null)

        try {
            const responce = await playlistApi.fetchUserTracksByPlaylist(userId,playlistId)
            return responce.data
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch tracks'])
        } finally {
            setLoading(false)
        }
    },[user])

    return {fetchPlaylists, fetchUserTracksByPlaylist, loading, error}
}