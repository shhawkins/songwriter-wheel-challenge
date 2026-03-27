import React from 'react';
import { useSongStore } from '../../store/useSongStore';

export const SustainToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
    const { sustainMode, toggleSustainMode } = useSongStore();

    return (
        <button
            onClick={(e) => {
                e.stopPropagation();
                toggleSustainMode();
            }}
            className={`flex items-center justify-center px-2 h-5 rounded border transition-all text-[6px] font-bold tracking-widest leading-none shrink-0 cursor-pointer ${
                sustainMode
                    ? 'bg-violet-500/30 border-violet-400/50 text-violet-300'
                    : 'bg-white/5 border-white/10 text-white/30 hover:bg-white/10 hover:text-white/50'
            } ${className}`}
            title={sustainMode ? "Sustain mode on — taps hold indefinitely" : "Sustain mode off"}
        >
            SUSTAIN
        </button>
    );
};
