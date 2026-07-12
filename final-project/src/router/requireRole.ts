import { redirect } from 'react-router-dom';
import { useUserStore } from '../hooks/userContext';

export function requireRole(allowedRoles: string[]) {
    return async () => {
        const user = useUserStore.getState().user
        if (!user) return redirect('/login')
        if (!allowedRoles.includes(user.role)) return redirect('/profile')
        return null
    }
}