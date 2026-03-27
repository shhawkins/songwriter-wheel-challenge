import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Trophy, Sparkles } from 'lucide-react';
import { useSongStore } from '../../store/useSongStore';

/**
 * Celebratory unlock toast with confetti burst + auto-dismiss.
 */
export const UnlockNotification: React.FC = () => {
    const unlock = useSongStore(s => s.pendingUnlock);
    const dismiss = useSongStore(s => s.dismissUnlock);
    const [leaving, setLeaving] = useState(false);

    useEffect(() => {
        if (!unlock) return;
        setLeaving(false);
        const t = setTimeout(() => {
            setLeaving(true);
            setTimeout(dismiss, 400);
        }, 6000);
        return () => clearTimeout(t);
    }, [unlock, dismiss]);

    if (!unlock) return null;

    // Simple CSS confetti — a handful of dots that fall
    const confetti = Array.from({ length: 24 }, (_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 0.5;
        const hue = Math.floor(Math.random() * 360);
        return (
            <div
                key={i}
                className="absolute top-0 w-1.5 h-1.5 rounded-full animate-confetti-fall"
                style={{
                    left: `${left}%`,
                    background: `hsl(${hue} 80% 60%)`,
                    animationDelay: `${delay}s`,
                }}
            />
        );
    });

    return createPortal(
        <div
            className={`fixed top-20 left-1/2 -translate-x-1/2 z-[2100] transition-all duration-300 ${
                leaving ? 'opacity-0 -translate-y-4' : 'opacity-100'
            }`}
        >
            <div className="relative w-80 bg-gradient-to-br from-amber-500/95 via-orange-500/95 to-pink-500/95 text-black rounded-2xl shadow-2xl overflow-hidden border-2 border-white/30">
                <div className="absolute inset-0 pointer-events-none overflow-hidden">{confetti}</div>
                <div className="relative p-5">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-12 h-12 rounded-full bg-white/25 flex items-center justify-center">
                            <Trophy size={22} className="text-white drop-shadow" />
                        </div>
                        <div>
                            <div className="text-[10px] uppercase tracking-widest font-bold opacity-80 flex items-center gap-1">
                                <Sparkles size={10} /> Unlocked
                            </div>
                            <div className="text-lg font-extrabold leading-tight">{unlock.title}</div>
                        </div>
                    </div>
                    <p className="text-xs opacity-90 leading-relaxed mb-1">{unlock.description}</p>
                    <div className="text-[11px] font-bold bg-black/15 rounded px-2 py-1 inline-block">
                        Reward: {unlock.reward}
                    </div>
                </div>
                <button
                    onClick={() => {
                        setLeaving(true);
                        setTimeout(dismiss, 300);
                    }}
                    className="absolute top-2 right-2 text-black/60 hover:text-black text-xs font-bold px-2 py-1 rounded hover:bg-black/10"
                >
                    ✕
                </button>
            </div>
        </div>,
        document.body
    );
};
