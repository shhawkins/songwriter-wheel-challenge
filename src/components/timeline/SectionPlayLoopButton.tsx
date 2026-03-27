import React from 'react';
import clsx from 'clsx';
import { Square } from 'lucide-react';
import type { Section } from '../../types';
import { playSection, stopAudio } from '../../utils/audioEngine';
import { useSongStore } from '../../store/useSongStore';

interface SectionPlayLoopButtonProps {
    section: Section;
    /** Button size — 'sm' for compact contexts, 'default' for normal */
    size?: 'sm' | 'default';
    className?: string;
}

/**
 * Unified play-and-loop button for a song section.
 * Tap to start looping playback; tap again to stop.
 * Shows a loop+play icon when idle, a stop square when playing.
 */
export const SectionPlayLoopButton: React.FC<SectionPlayLoopButtonProps> = ({
    section,
    size = 'default',
    className
}) => {
    const { sectionLoopId, setSectionLoop, isPlaying: isSongPlaying } = useSongStore();
    const isSectionLooping = sectionLoopId === section.id;
    const isSectionPlaying = isSectionLooping && isSongPlaying;

    const handleClick = (e: React.MouseEvent | React.TouchEvent) => {
        e.stopPropagation();
        if (isSectionPlaying) {
            stopAudio();
            setSectionLoop(null);
        } else {
            setSectionLoop(section.id);
            playSection(section);
        }
    };

    const iconSize = size === 'sm' ? 11 : 11;
    const svgSize = size === 'sm' ? 13 : 15;
    const btnSize = size === 'sm' ? 'w-5 h-5' : 'w-7 h-7';

    return (
        <button
            className={clsx(
                "flex items-center justify-center rounded-md transition-colors",
                btnSize,
                isSectionPlaying
                    ? "bg-red-500/20 text-red-400"
                    : "hover:bg-white/10 text-white/40 hover:text-accent-primary",
                className
            )}
            onClick={handleClick}
            onPointerDown={(e) => e.stopPropagation()}
            title={isSectionPlaying ? "Stop" : "Play & loop section"}
        >
            {isSectionPlaying ? <Square size={iconSize} fill="currentColor" /> : (
                <svg width={svgSize} height={svgSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 2l4 4-4 4" />
                    <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                    <path d="M7 22l-4-4 4-4" />
                    <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                    <polygon points="10,8 10,16 16,12" fill="currentColor" stroke="none" />
                </svg>
            )}
        </button>
    );
};
