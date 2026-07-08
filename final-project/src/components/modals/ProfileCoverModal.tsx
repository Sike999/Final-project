import { IoCloseOutline } from "react-icons/io5"
import { useCallback, useState, useEffect } from "react"
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { userService } from "../../hooks/userService"
import { type ImageFormData, imageSchema } from "../../schemas/authSchemas"

export default function ProfileCoverModal({ onClose }: { onClose: () => void }) {
    const { setProfileCover, error: servError, loading } = userService()
    const [file, setFile] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)

    const {
        handleSubmit,
        formState: { errors },
        setError,
        reset,
        setValue,
    } = useForm<ImageFormData>({
        resolver: zodResolver(imageSchema),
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

    const submit = useCallback(async (data: ImageFormData) => {
        try {
            await setProfileCover(data.file)
            reset()
            onClose()
        } catch (err) {
            servError?.forEach((err) => {
                setError('root.serverError', { message: err })
            })
        }
    }, [setProfileCover, reset, onClose, setError, servError])

    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        }
    },[previewUrl,file])

    return (
        <form onSubmit={handleSubmit(submit)}>
            <div className="max-w-[800px] bg-[#92CC0D]/45 flex flex-col items-center gap-[14px] border-1 border-white px-[70px] py-[20px]">
                <IoCloseOutline size={36} onClick={onClose} color="white" className="ml-[700px] hover:cursor-pointer" />
                <p className="heading-primary text-[50px]">CHANGE PROFILE COVER</p>

                <input
                    type="file"
                    className="buttonMenu formInput h-[50px]"
                    onChange={handleFileChange}
                    accept="image/jpeg,image/png"
                />
                {errors.file && <p className="text-red-500 text-sm">{errors.file.message}</p>}

                {previewUrl && <img src={previewUrl} className="w-[300px] h-[300px] object-cover object-center"/>}

                <button
                    type="submit"
                    className="buttonMenu px-[20px] rounded-[44px] w-[342px] mb-[65px] h-[50px] mt-[10px] hover:cursor-pointer hover:bg-white/10"
                    disabled={loading}
                >
                    {loading ? 'Loading...' : 'Change'}
                </button>
            </div>
        </form>
    )
}