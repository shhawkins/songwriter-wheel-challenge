import { useEffect } from 'react';
import { useSongStore } from '../store/useSongStore';
import { useAuthStore } from '../stores/authStore';

/**
 * Bootstraps the writing profile + sessions + achievements
 * when the user signs in, and clears them on sign-out.
 */
export function useGameStats() {
    const user = useAuthStore(s => s.user);
    const loadWritingProfile = useSongStore(s => s.loadWritingProfile);
    const loadWritingSessions = useSongStore(s => s.loadWritingSessions);

    useEffect(() => {
        if (user) {
            loadWritingProfile();
            loadWritingSessions();
        }
    }, [user, loadWritingProfile, loadWritingSessions]);
}
