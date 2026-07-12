import { IoCloseOutline, IoEyeOutline, IoEyeOffOutline } from "react-icons/io5";
import { useCallback, useState } from "react";
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useAuth } from "../../hooks/useAuth";
import { type RegisterFormData,registerSchema } from "../../schemas/authSchemas";
import { Link, useNavigate } from "react-router-dom";

export default function RegisterModal({ onClose } : { onClose:() => void }) {
    const { register:regUser, loading, } = useAuth()
    const navigate = useNavigate()
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const {
        register,
        handleSubmit,
        formState:{errors},
        setError,
        reset,
        watch
    } = useForm<RegisterFormData>({
        resolver:zodResolver(registerSchema),
        mode:'onSubmit',
        defaultValues: {
            role: false,
            agreement: false,
        },
    })

    const artistChecked = watch('role')

    const submit = useCallback(async (data: RegisterFormData) => {
        const role = data.role ? 'artist' : 'listener'
        try {
            await regUser(data.email,data.name,data.password,role,data.nickname)
            reset()
            navigate('/profile')
        }
        catch(err: any) {
            const errorMessage = err.response?.data?.error || 'Registration failed'
            setError('root.serverError', { message: errorMessage })
        }
    },[reset,setError,navigate])

    const toggleShowPassword = useCallback(() => setShowPassword((prev) => !prev), [])
    const toggleShowConfirmPassword = useCallback(() => setShowConfirmPassword((prev) => !prev), [])

    return (
        <form onSubmit={handleSubmit(submit)}>
        <div className="max-w-[506px] bg-[#92CC0D]/45 flex flex-col items-center justify-center gap-[14px] border-1 border-white px-[70px] py-[20px]" >
            
            <IoCloseOutline size={36} onClick={onClose} color="white" className="ml-[410px] hover:cursor-pointer"/>

            <p className="heading-primary text-[70px]">REGISTER</p>

            {artistChecked && (
                <>
                    <input type="text" placeholder="Nickname" className="buttonMenu formInput"  
                    {...register('nickname')} aria-invalid={!!errors.nickname} aria-describedby="nickname-error"/>
                    {errors.nickname && <p className="text-red-500 text-sm">{errors.nickname.message}</p>}
                </>
            )}

            <input type="text" placeholder="Name" className="buttonMenu formInput" 
                {...register('name')} aria-invalid={!!errors.name} aria-describedby="name-error"/>
                {errors.name && <p className="text-red-500 text-sm">{errors.name.message}</p>}

            <input type="text" placeholder="Email" className="buttonMenu formInput" 
                {...register('email')} aria-invalid={!!errors.email} aria-describedby="email-error"/>
                {errors.email && <p className="text-red-500 text-sm">{errors.email.message}</p>}

            <div className="relative w-[342px]">
                <input type={showPassword ? 'text' : 'password'} placeholder="Password" className="buttonMenu formInput pr-[50px]"
                    {...register('password')} aria-invalid={!!errors.password} aria-describedby="password-error"/>
                <button type="button" onClick={toggleShowPassword} className="absolute right-[16px] top-1/2 -translate-y-1/2 hover:cursor-pointer">
                    {showPassword ? <IoEyeOffOutline color="white" size={22} /> : <IoEyeOutline color="white" size={22} />}
                </button>
            </div>
                {errors.password && <p className="text-red-500 text-sm">{errors.password.message}</p>}

            <div className="relative w-[342px]">
                <input type={showConfirmPassword ? 'text' : 'password'} placeholder="Confirm password" className="buttonMenu formInput pr-[50px]"
                    {...register('confirmPassword')} aria-invalid={!!errors.confirmPassword} aria-describedby="confirmPassword-error"/>
                <button type="button" onClick={toggleShowConfirmPassword} className="absolute right-[16px] top-1/2 -translate-y-1/2 hover:cursor-pointer">
                    {showConfirmPassword ? <IoEyeOffOutline color="white" size={22} /> : <IoEyeOutline color="white" size={22} />}
                </button>
            </div>
                {errors.confirmPassword && <p className="text-red-500 text-sm">{errors.confirmPassword.message}</p>}

            <button type="submit" className="buttonMenu px-[20px] rounded-[44px] w-[342px] h-[50px] mt-[10px] hover:cursor-pointer hover:bg-white/10" disabled={loading}>
                {loading ? (
                    <p>Loading...</p>
                ) : (
                    <p>Register</p>
                )}
                
            </button>

            <div className="flex items-center">
                <input type="checkbox" className="checkbox" 
                    {...register('agreement')} aria-invalid={!!errors.agreement} aria-describedby="agreement-error"/> 
                <p className="text-white font-roboto">I have read and accept the Privacy Policy</p>    
            </div>
            {errors.agreement && <p className="text-red-500 text-sm">{errors.agreement.message}</p>}

            <div className="flex items-center mr-[194px]">
                <input type="checkbox" className="checkbox"
                    {...register('role')} aria-invalid={!!errors.role} aria-describedby="role-error"/> 
                    {errors.role && <p className="text-red-500 text-sm">{errors.role.message}</p>}
                <p className="text-white font-roboto ">I am an artist</p>
            </div>

            {errors.root?.serverError && (<p className="text-red-500 text-sm">{errors.root.serverError.message}</p>)}

            <Link to={'/login'}><p className="text-white font-roboto underline hover:cursor-pointer">
                Sign in
            </p></Link>
        </div>
        </form>
    )
}