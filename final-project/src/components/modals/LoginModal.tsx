import { IoCloseOutline } from "react-icons/io5";
import { useCallback } from "react";
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useAuth } from "../../hooks/useAuth";
import { type LoginFormData, loginSchema } from "../../schemas/authSchemas";
import { Link } from "react-router-dom";

export default function LoginModal({ onClose } : { onClose:() => void }) { 
    const { login, loading, } = useAuth()
    const {
        register,
        handleSubmit,
        formState:{errors},
        setError,
        reset,
    } = useForm<LoginFormData>({
        resolver:zodResolver(loginSchema),
        mode:'onSubmit',
    })

    const submit = useCallback(async (data: LoginFormData) => {

        try {
            await login(data.email,data.password)
            reset()
            onClose()
        } 
        catch(err: any) {
            const errorMessage = err.response?.data?.error || 'Registration failed'
            setError('root.serverError', { message: errorMessage })
        }   
    },[reset,setError])
    return (
        <form onSubmit={handleSubmit(submit)}>
        <div className="max-w-[506px] bg-[#92CC0D]/45 flex flex-col items-center justify-center gap-[14px] border-1 border-white px-[70px] py-[20px]" >
            
            <IoCloseOutline size={36} onClick={onClose} color="white" className="ml-[410px] hover:cursor-pointer"/>

            <p className="heading-primary text-[70px]">LOG IN</p>

            <input type="text" placeholder="Email" className="buttonMenu formInput" 
                {...register('email')} aria-invalid={!!errors.email} aria-describedby="email-error"/>
                {errors.email && <p className="text-red-500 text-sm">{errors.email.message}</p>}

            <input type="password" placeholder="Password" className="buttonMenu formInput" 
                {...register('password')} aria-invalid={!!errors.password} aria-describedby="password-error"/>
                {errors.password && <p className="text-red-500 text-sm">{errors.password.message}</p>}

            <button type="submit" className="buttonMenu px-[20px] rounded-[44px] w-[342px] h-[50px] mt-[10px] hover:cursor-pointer hover:bg-white/10" disabled={loading}>
                {loading ? 'Loading...' : 'Log in'}
            </button>

            {errors.root?.serverError && (<p className="text-red-500 text-sm">{errors.root.serverError.message}</p>)}

            <Link to={'/register'}><p className="text-white font-roboto underline hover:cursor-pointer">
                Register
            </p></Link>
        </div>
        </form>
    )
}