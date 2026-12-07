import { clearVendeaseAccessToken } from '~/services/auth/session'

export default function useLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    clearVendeaseAccessToken();
    navigateTo('/login');
}