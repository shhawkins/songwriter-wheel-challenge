import React, { useEffect } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { DraggableModal } from '../ui/DraggableModal';
import { StatsOverview } from './StatsOverview';
import { SessionArchive } from './SessionArchive';
import { useSongStore } from '../../store/useSongStore';
import { useAuthStore } from '../../stores/authStore';

interface WritingDashboardProps {
    onSpinWheel: () => void;
}

export const WritingDashboard: React.FC<WritingDashboardProps> = ({ onSpinWheel }) => {
    const visible = useSongStore(s => s.writingDashboardVisible);
    const toggle = useSongStore(s => s.toggleWritingDashboard);
    const profile = useSongStore(s => s.writingProfile);
    const sessions = useSongStore(s => s.writingSessions);
    const loading = useSongStore(s => s.isLoadingWriting);
    const loadSessions = useSongStore(s => s.loadWritingSessions);
    const loadProfile = useSongStore(s => s.loadWritingProfile);
    const bringToFront = useSongStore(s => s.bringToFront);
    const user = useAuthStore(s => s.user);
    const setAuthOpen = useAuthStore(s => s.setAuthModalOpen);

    useEffect(() => {
        if (visible && user) {
            loadSessions();
            loadProfile();
        }
    }, [visible, user, loadSessions, loadProfile]);

    if (!visible) return null;

    return (
        <DraggableModal
            isOpen={visible}
            onClose={() => toggle(false)}
            width="560px"
            minHeight="500px"
            maxWidth="90vw"
            zIndex={940}
            dataAttribute="writing-dashboard"
            onInteraction={() => bringToFront('writing-dashboard')}
            dragExcludeSelectors={['button', 'input', '.overflow-y-auto']}
        >
            <div className="w-full h-full flex flex-col gap-3">
                {/* Header */}
                <div className="flex items-center justify-between w-full pr-8">
                    <div>
                        <h2 className="text-base font-bold text-white flex items-center gap-2">
                            <Sparkles size={16} className="text-amber-400" />
                            Writing Challenges
                        </h2>
                        <p className="text-[11px] text-gray-400">Your archive & stats</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {user && (
                            <button
                                onClick={() => { loadSessions(); loadProfile(); }}
                                disabled={loading}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
                            >
                                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                            </button>
                        )}
                        <button
                            onClick={() => {
                                toggle(false);
                                onSpinWheel();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-accent-primary to-purple-600 text-white text-xs font-bold hover:opacity-90"
                        >
                            New challenge →
                        </button>
                    </div>
                </div>

                {!user ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
                        <p className="text-sm text-gray-400">Sign in to save sessions and track progress.</p>
                        <button
                            onClick={() => setAuthOpen(true)}
                            className="px-4 py-2 rounded-lg bg-accent-primary text-white text-sm font-bold"
                        >
                            Sign in
                        </button>
                    </div>
                ) : (
                    <>
                        <StatsOverview profile={profile} />
                        <div className="flex-1 overflow-y-auto pr-1 -mr-1 min-h-0">
                            <SessionArchive sessions={sessions} />
                        </div>
                    </>
                )}
            </div>
        </DraggableModal>
    );
};
