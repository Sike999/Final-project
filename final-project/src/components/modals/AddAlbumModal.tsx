import { IoCloseOutline } from "react-icons/io5";
import { useCallback, useEffect, useState } from "react";
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { userService } from "../../hooks/userService";
import { type AlbumFormData, albumSchema } from "../../schemas/authSchemas";
import { useNavigate } from "react-router-dom";
import { useUserStore } from "../../hooks/userContext";

export default function AddAlbumModal({  }) {
    const { createAlbum, error: servError, loading } = userService()
    const [file, setFile] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const navigate = useNavigate()
    const user = useUserStore((state) => state.user)

    const onClose = useCallback(() => {
        navigate('/profile')
    },[])

    const {
        register,
        handleSubmit,
        formState: { errors },
        setError,
        reset,
        setValue,
    } = useForm<AlbumFormData>({
        resolver: zodResolver(albumSchema),
        mode: 'onSubmit',
    })

    const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {

        const selectedFile = e.target.files?.[0] || null
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl)
        }
        setFile(selectedFile)

        if (selectedFile)
        setPreviewUrl(URL.createObjectURL(selectedFile))

        
        setFile(selectedFile)
        setValue('file', selectedFile!)
    }, [setValue])

    const submit = useCallback(async (data: AlbumFormData) => {
        try {
            await createAlbum(data)
            reset()
            onClose()
        } catch (err) {
            servError?.forEach((err) => {
                setError('root.serverError', { message: err })
            })
        }
    }, [createAlbum, reset, onClose, setError, servError])

    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        }
    },[previewUrl,file])
    return (
        <form onSubmit={handleSubmit(submit)}>
            <div className="max-w-[600px] bg-[#92CC0D]/45 flex flex-col items-center gap-[14px] border-1 border-white px-[70px] py-[20px]">
                <IoCloseOutline size={36} onClick={onClose} color="white" className="ml-[500px] hover:cursor-pointer" />
                <p className="heading-primary text-[50px]">{user?.role === 'artist' ? 'ALBUM' : 'PLAYLIST'}</p>
                
                <legend className="text-[#FFFFFF]/80 flex justify-start w-[342px] ">
                    <p className="pl-[20px]">Cover</p>
                </legend>
                <input
                    type="file"
                    className="buttonMenu formInput h-[50px]"
                    onChange={handleFileChange}
                    accept="image/jpeg,image/png"/>
                {errors.file && <p className="text-red-500 text-sm">{errors.file.message}</p>}
                {previewUrl && <img src={previewUrl} className="w-[300px] h-[300px] object-cover object-center"/>}
                
                <legend className="text-[#FFFFFF]/80 flex justify-start w-[342px] ">
                    <p className="pl-[20px]">Album name</p>
                </legend>
                <input type="text" placeholder="Name" className="buttonMenu formInput"
                {...register('name')} aria-invalid={!!errors.name} aria-describedby="name-error"/>
                {errors.name && <p className="text-red-500 text-sm">{errors.name.message}</p>}

                <button
                    type="submit"
                    className="buttonMenu px-[20px] rounded-[44px] w-[342px] h-[50px] mb-[65px] mt-[10px] hover:cursor-pointer hover:bg-white/10"
                    disabled={loading}
                >
                    {loading ? 'Loading...' : 'Create'}
                </button>
            </div>
        </form>
        )
}