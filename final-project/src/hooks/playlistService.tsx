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

    const fetchPlaylist = useCallback(async (userId: number) => {
        if (!user) {
            setError(['User not found'])
            return null
        }
        setLoading(true)
        setError(null)

        try {
            const responce = await playlistApi.fetchPlaylist(userId)
            return responce.data
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch tracks'])
        } finally {
            setLoading(false)
        }
    },[user])

    const deletePlaylist = useCallback(async (playlistId: number) => {
        if (!user) {
            setError(['User not found'])
            return false
        }

        try {
            await playlistApi.deletePlaylist(playlistId)
            return true
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to delete playlist'])
            return false
        }
    },[user])

    const toggleVisibility = useCallback(async (playlistId: number) => {
        if (!user) {
            setError(['User not found'])
            return null
        }

        try {
            const { data } = await playlistApi.toggleVisibility(playlistId)
            return data.isPublic as boolean
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to update playlist visibility'])
            return null
        }
    },[user])

    const addTrackToPlaylist = useCallback(async (playlistId: number, trackId: number) => {
        if (!user) {
            setError(['User not found'])
            return false
        }

        try {
            await playlistApi.addTrackToPlaylist(playlistId, trackId)
            return true
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to add track to playlist'])
            return false
        }
    },[user])

    return {fetchPlaylists, fetchPlaylist, deletePlaylist, toggleVisibility, addTrackToPlaylist, loading, error}
}