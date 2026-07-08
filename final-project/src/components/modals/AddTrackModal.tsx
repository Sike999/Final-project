import { IoCloseOutline } from "react-icons/io5";
import { useCallback, useEffect, useState } from "react";
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { userService } from "../../hooks/userService";
import { type AddTrackSchemaData, addTrackSchema } from "../../schemas/authSchemas";
import { useNavigate } from "react-router-dom";
import { useUserStore } from "../../hooks/userContext";
import { playlistService } from "../../hooks/playlistService";
import { type PlaylistsData } from "../../types";

export default function AddTrackModal() {
    const user = useUserStore((state) => state.user)
    const { fetchPlaylists } = playlistService()
    const { createTrack, error: servError, loading } = userService()
    const [playlists, setPlaylist] = useState<PlaylistsData>()
    const navigate = useNavigate()

    const onClose = useCallback(() => {
        navigate('/profile')
    }, [navigate])

    const {
        register,
        handleSubmit,
        formState: { errors },
        setError,
        reset,
        setValue,
    } = useForm<AddTrackSchemaData>({
        resolver: zodResolver(addTrackSchema),
        mode: 'onSubmit',
    })

    const loadPlaylists = useCallback(async () => {
        if (!user) return
        const data = await fetchPlaylists(user.id)
        setPlaylist(data)
    }, [user, fetchPlaylists])

    useEffect(() => {
        loadPlaylists()
    }, [user, loadPlaylists])


    const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>, field: 'mp3' | 'coverUrl') => {
        const file = e.target.files?.[0] || null
        if (file) {
            setValue(field, file)
        }
    }, [setValue])

    const submit = useCallback(async (data: AddTrackSchemaData) => {
        try {
            await createTrack(data);
            reset()
            onClose()
        } catch (err) {
            servError?.forEach((err) => {
                setError('root.serverError', { message: err })
            });
        }
    }, [createTrack, reset, onClose, setError, servError])

    return (
        <form onSubmit={handleSubmit(submit)}>
            <div className="max-w-[640px] bg-[#92CC0D]/45 flex flex-col items-center gap-[14px] border-1 border-white px-[70px] py-[20px]">
                <IoCloseOutline size={36} onClick={onClose} color="white" className="ml-[500px] hover:cursor-pointer" />
                <p className="heading-primary text-[50px]">TRACK</p>

                <div className="flex gap-[20px] flex-wrap justify-start">
                    <div className="flex flex-col w-[238px]">
                        <label className="text-[#FFFFFF]/80 text-sm pl-[20px] mb-1">Title</label>
                        <input type="text" className="buttonMenu formInput w-[238px]" {...register('title')} />
                        {errors.title && <p className="text-red-500 text-sm">{errors.title.message}</p>}
                    </div>

                    <div className="flex flex-col w-[238px]">
                        <label className="text-[#FFFFFF]/80 text-sm pl-[20px] mb-1">Genre</label>
                        <input type="text" className="buttonMenu formInput w-[238px]" {...register('genre')} />
                        {errors.genre && <p className="text-red-500 text-sm">{errors.genre.message}</p>}
                    </div>

                    <div className="flex flex-col w-[238px]">
                        <label className="text-[#FFFFFF]/80 text-sm pl-[20px] mb-1">Features</label>
                        <input type="text" placeholder="Separated by ," className="buttonMenu formInput w-[238px]" {...register('features')} />
                        {errors.features && <p className="text-red-500 text-sm">{errors.features.message}</p>}
                    </div>

                    <div className="flex flex-col w-[238px]">
                        <label className="text-[#FFFFFF]/80 text-sm pl-[20px] mb-1">.mp3 file</label>
                        <input
                            type="file"
                            className="buttonMenu formInput w-[238px] h-[50px]"
                            accept="audio/mpeg"
                            onChange={(e) => handleFileChange(e, 'mp3')}
                        />
                        {errors.mp3 && <p className="text-red-500 text-sm">{errors.mp3.message}</p>}
                    </div>

                    <div className="flex flex-col w-[238px]">
                        <label className="text-[#FFFFFF]/80 text-sm pl-[20px] mb-1">Track cover</label>
                        <input
                            type="file"
                            className="buttonMenu formInput h-[50px] w-[238px]"
                            accept="image/jpeg,image/png"
                            onChange={(e) => handleFileChange(e, 'coverUrl')}
                        />
                        {errors.coverUrl && <p className="text-red-500 text-sm">{errors.coverUrl.message}</p>}
                    </div>

                    <div className="flex flex-col w-[238px]">
                        <label className="text-[#FFFFFF]/80 text-sm pl-[20px] mb-1">Album</label>
                        <select className="buttonMenu formInput w-[238px] p-[10px] max-h-[200px] overflow-y-auto" {...register('playlistId')}>
                            <option value="" disabled>Select album</option>
                            {playlists?.map((playlist) => (
                                <option key={playlist.id} value={playlist.id}>{playlist.name}</option>
                            ))}
                        </select>
                        {errors.playlistId && <p className="text-red-500 text-sm">{errors.playlistId.message}</p>}
                    </div>
                </div>

                <button type="submit" className="buttonMenu px-[20px] rounded-[44px] w-[496px] h-[50px] mb-[65px] mt-[10px] hover:cursor-pointer hover:bg-white/10" disabled={loading}>
                    {loading ? 'Loading...' : 'Add'}
                </button>
            </div>
        </form>
    );
}