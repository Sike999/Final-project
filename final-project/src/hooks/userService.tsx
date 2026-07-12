import { useState, useCallback } from 'react';
import { userApi } from '../api.ts';
import { useUserStore } from './userContext.tsx';
import { type AlbumData, type TrackData} from '../types.ts';

export const userService = () => {
    const { user, setUser } = useUserStore()
    const [loading, setLoading] = useState<boolean>(false)
    const [error, setError] = useState<string[] | null>(null)
    
    const setAvatar = useCallback(async (file: File) => {

        if (!user) {
            setError(['User not found'])
            return
        }

        setLoading(true)
        setError(null)

        const formData = new FormData()
        formData.append('file',file)

        try {
            const { data } = await userApi.setAvatar(formData)
            setUser({
                ...user,
                avatarUrl: data,
            });
        } catch (err: any) {
            setError([err.response?.data?.error || 'Failed to update avatar'])
        } finally {
            setLoading(false)
        }
    }, [user, setUser])


    const resetName = useCallback(async (name: string) => {
        
        if (!user) {
            setError(['User not found'])
            return
        }

        setLoading(true)
        setError(null)

        try {
            const { data } = await userApi.resetName(name)
            setUser({
                ...user,
                name: data,
            });
        } catch (err: any) {
            setError([err.response?.data?.error || 'Failed to update name'])
        } finally {
            setLoading(false)
        }
    }, [user, setUser]) 
        
    const setProfileCover = useCallback(async (file: File) => {
    
        if (!user) {
            setError(['User not found'])
            return
        }

        setLoading(true)
        setError(null)

        const formData = new FormData()
        formData.append('file',file)

        try {
            const { data } = await userApi.setProfileCover(formData)
            setUser({
                ...user,
                profileCoverUrl: data,
            });
        } catch (err: any) {
            setError([err.response?.data?.error || 'Failed to update cover'])
        } finally {
            setLoading(false)
        }
    },[user, setUser])

    const createAlbum = useCallback(async (data:AlbumData) => {

        if (!user) {
            setError(['User not found'])
            return
        }

        const formData = new FormData()
        formData.append('name', data.name)
        formData.append('file', data.file)

        setLoading(true)
        setError(null)

        try {
            await userApi.addAlbum(formData)
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to create album'])
        } finally {
            setLoading(false)
        }
    },[])

    const createTrack = useCallback(async (data:TrackData) => {
        if (!user) {
            setError(['User not found'])
            return
        }

        const formData = new FormData()
        formData.append('title', data.title)
        formData.append('mp3', data.mp3)
        formData.append('genre',data.genre)
        formData.append('cover',data.coverUrl)
        if (data.features) {
            formData.append('features', data.features);
        }
        if (data.playlistId) {
            formData.append('playlistId', String(data.playlistId))
        }
        
        

        setLoading(true)
        setError(null)

        try {
            await userApi.addTrack(formData)
        }
        catch (err: any) {
            setError([err.response?.data?.error || 'Failed to create track'])
        } finally {
            setLoading(false)
        }
    },[])

    const getTotalPlays = useCallback(async (artistId: number): Promise<number> => {
        if (!user) {
            setError(['User not found'])
            return 0
        }
        setLoading(true)
        setError(null)
        try {
            const response = await userApi.getTotalPlays(artistId)
            return response.data.total ?? 0
        } catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch total plays'])
            return 0
        } finally {
            setLoading(false)
        }
    }, [user])

    const fetchPublicProfile = useCallback(async (userId: number) => {
        if (!user) {
            setError(['User not found'])
            return null
        }
        setLoading(true)
        setError(null)
        try {
            const response = await userApi.fetchPublicProfile(userId)
            return response.data
        } catch (err: any) {
            setError([err.response?.data?.error || 'Failed to fetch profile'])
            return null
        } finally {
            setLoading(false)
        }
    }, [user])

    return {setAvatar, setProfileCover, createTrack, createAlbum, resetName, getTotalPlays, fetchPublicProfile, loading, error}
}