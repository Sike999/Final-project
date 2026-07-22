import { Navigate, Outlet } from "react-router-dom"
import { useUserStore } from "../../hooks/userContext"

export default function ProtectedRoute({ redirect='/login' }) {
    const user = useUserStore((state) => state.user)
    if (!user) {
        return <Navigate to={redirect} replace/>
    }
    return <Outlet/>
    
}