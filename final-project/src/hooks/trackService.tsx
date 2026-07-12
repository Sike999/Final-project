import { useState, useCallback } from 'react';
import { trackApi } from '../api.ts';
import { useUserStore } from './userContext.tsx';
import { usePlayerStore } from './tracksContext.tsx';

export const trackService = () => {
    const { user } = useUserStore()
    const [loading, setLoading] = useState<boolean>(false)
    const [error, setError] = useState<string[] | null>(null)
    const likes = usePlayerStore.getState().likes

    const fetchTracksByLimit = useCallback(async (userId: number, page: number) => {
        if (!user) {
            setError(['User not found'])
            return null
        }
        setLoading(true)
        setError(null)

        try {
            const responce = await trackApi.fetchTracksByLimit(userId, page)
            return responce.data
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch tracks'])
        } finally {
            setLoading(false)
        }
    },[user])

    const deleteTrack = useCallback(async (trackId: number,) => { 
        if (!user) {
            setError(['User not found'])
            return null
        }
        setLoading(true)
        setError(null)

        try {
            await trackApi.deleteTrack(trackId)
            return true
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch tracks'])
            return false
        } finally {
            setLoading(false)
        }
    },[user])

    const fetchLikedTracks = useCallback(async (page:number) => { 
        if (!user) {
            setError(['User not found'])
            return null
        }
        setLoading(true)
        setError(null)

        try {
            const responce = await trackApi.fetchLikedTracks(page)
            return responce.data
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch tracks'])
            return false
        } finally {
            setLoading(false)
        }
    },[user])

    const likeTrack = useCallback(async(trackId:number) => {
        
        if (!user) {
            setError(['User not found'])
            return null
        }

        try {
            const res = await trackApi.likeTrack(trackId)
            return res.data
        }
        catch (err: any) {
            return false
        }
    },[user])

    const countLikes = useCallback(async () => {

        if (!user) {
            setError(['User not found'])
            return null
        }

        try {
            const res = await trackApi.countLikes()
            return res.data
        }
        catch (err: any) {
            return 0
        }
    },[user,likes])

    const fetchHistory = useCallback(async (page: number) => {
        if (!user) {
            setError(['User not found'])
            return null
        }
        setLoading(true)
        setError(null)

        try {
            const response = await trackApi.fetchHistory(page)
            return response.data
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch history'])
            return null
        } finally {
            setLoading(false)
        }
    },[user])

    const fetchTracksByGenre = useCallback(async (genre: string, page: number) => {
        if (!user) {
            setError(['User not found'])
            return null
        }
        setLoading(true)
        setError(null)

        try {
            const response = await trackApi.fetchTracksByGenre(genre, page)
            return response.data
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch tracks'])
            return null
        } finally {
            setLoading(false)
        }
    },[user])

    return { fetchTracksByLimit, deleteTrack, setLoading, fetchLikedTracks, likeTrack, countLikes, fetchHistory, fetchTracksByGenre, loading, error}
}

