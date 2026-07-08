import { useState, useCallback } from 'react';
import { trackApi } from '../api.ts';
import { useUserStore } from './userContext.tsx';

export const trackService = () => {
    const { user } = useUserStore()
    const [loading, setLoading] = useState<boolean>(false)
    const [error, setError] = useState<string[] | null>(null)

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

    return { fetchTracksByLimit, loading, error}
}

