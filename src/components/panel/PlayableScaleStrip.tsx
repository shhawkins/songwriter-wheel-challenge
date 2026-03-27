import React, { useRef, useState, useCallback } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { playLeadNoteWithManualRelease, playNoteWithManualRelease } from '../../utils/audioEngine';
import { formatChordForDisplay, NOTES, ENHARMONIC_MAP } from '../../utils/musicTheory';

/** Get the chromatic semitone index (0-11) for a note name, handling flats/enharmonics */
function getSemitone(note: string): number {
    let idx = NOTES.indexOf(note);
    if (idx === -1) {
        const sharp = ENHARMONIC_MAP[note];
        if (sharp) idx = NOTES.indexOf(sharp);
    }
    return idx >= 0 ? idx : 0;
}

interface PlayableScaleStripProps {
    scaleNotes: string[]; // 7 notes
    boxColor?: string;
    height?: string | number;
    useLead?: boolean; // Use lead channel for playback
}

export const PlayableScaleStrip: React.FC<PlayableScaleStripProps> = ({
    scaleNotes,
    boxColor = '#6366f1',
    height = 48,
    useLead = false
}) => {
    const MIN_OCTAVE = 2;
    const MAX_OCTAVE = 5;
    const [octaveOffset, setOctaveOffset] = useState(0);

    // We want 8 notes (octave included)
    // If scaleNotes has 7, repeat the first one at the end
    const fullScale = scaleNotes.length === 7 ? [...scaleNotes, scaleNotes[0]] : scaleNotes;

    // Determine octaves by tracking chromatic position.
    // Each time a note's semitone is lower than the previous note's, it has
    // wrapped past B→C, so we bump the octave. This guarantees strictly
    // ascending pitch with no drops, just like playing up a keyboard.
    const playbackNotes = React.useMemo(() => {
        const baseOctave = 3 + octaveOffset;
        let currentOctave = baseOctave;
        return fullScale.map((note, index) => {
            if (index > 0) {
                const prevSemitone = getSemitone(fullScale[index - 1]);
                const curSemitone = getSemitone(note);
                if (curSemitone <= prevSemitone) {
                    currentOctave++;
                }
            }
            return { note, octave: currentOctave };
        });
    }, [fullScale, octaveOffset]);

    const activeNoteRef = useRef<number | null>(null);
    const releaseFnRef = useRef<(() => void) | null>(null);
    const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);

    const stopCurrentNote = () => {
        if (releaseFnRef.current) {
            releaseFnRef.current();
            releaseFnRef.current = null;
        }
    };

    const handlePointerUp = () => {
        activeNoteRef.current = null;
        setHighlightedIndex(null);
        stopCurrentNote();
    };

    const handleInteraction = useCallback(async (e: React.PointerEvent) => {
        // Prevent default touch actions (scrolling)
        if (e.type !== 'pointerup') {
            e.preventDefault();
        }

        // Only trigger if button is pressed (1) or it's the initial pointerdown
        if (e.buttons !== 1 && e.type !== 'pointerdown') {
            // If we stopped pressing but verify cleanup
            if (activeNoteRef.current !== null) {
                handlePointerUp();
            }
            return;
        }

        const target = document.elementFromPoint(e.clientX, e.clientY);
        if (!target) return;

        const cell = target.closest('[data-note-index]') as HTMLElement;
        if (!cell) {
            setHighlightedIndex(null);
            activeNoteRef.current = null;
            stopCurrentNote();
            return;
        }

        const index = parseInt(cell.dataset.noteIndex || '-1', 10);
        if (index === -1) return;

        // Play note if it's different from the last one, OR if this is a new interaction (pointerdown)
        // This allows quick successive taps on the same note
        if (activeNoteRef.current !== index || e.type === 'pointerdown') {
            stopCurrentNote(); // Stop previous note before playing new one

            activeNoteRef.current = index;
            setHighlightedIndex(index);
            const noteData = playbackNotes[index];
            if (noteData) {
                let release: (() => void) | null = null;
                if (useLead) {
                    release = await playLeadNoteWithManualRelease(noteData.note, noteData.octave);
                } else {
                    release = await playNoteWithManualRelease(noteData.note, noteData.octave);
                }

                // Check if we moved to another note or released while loading
                if (activeNoteRef.current !== index) {
                    if (release) release();
                    return;
                }

                if (release) {
                    releaseFnRef.current = release;
                }
            }
        }
    }, [playbackNotes, useLead]);

    const currentBaseOctave = 3 + octaveOffset;

    return (
        <div className="flex items-center gap-1.5 w-full">
            {/* Octave control */}
            <div className="flex flex-col items-center shrink-0 select-none">
                <button
                    onClick={() => setOctaveOffset(prev => Math.min(prev + 1, MAX_OCTAVE - 3))}
                    disabled={currentBaseOctave >= MAX_OCTAVE}
                    className={`p-0.5 rounded transition-colors ${
                        currentBaseOctave >= MAX_OCTAVE
                            ? 'text-white/10 cursor-not-allowed'
                            : 'text-text-secondary hover:text-white hover:bg-white/10 active:bg-white/15'
                    }`}
                >
                    <ChevronUp size={14} />
                </button>
                <span className="text-[9px] font-mono text-text-muted leading-none">
                    {currentBaseOctave}
                </span>
                <button
                    onClick={() => setOctaveOffset(prev => Math.max(prev - 1, MIN_OCTAVE - 3))}
                    disabled={currentBaseOctave <= MIN_OCTAVE}
                    className={`p-0.5 rounded transition-colors ${
                        currentBaseOctave <= MIN_OCTAVE
                            ? 'text-white/10 cursor-not-allowed'
                            : 'text-text-secondary hover:text-white hover:bg-white/10 active:bg-white/15'
                    }`}
                >
                    <ChevronDown size={14} />
                </button>
            </div>

            {/* Scale strip */}
            <div
                className="flex flex-1 min-w-0 select-none touch-none rounded-xl overflow-hidden bg-[#1a1a20] shadow-inner"
                style={{ height: typeof height === 'number' ? `${height}px` : height, padding: '2px' }}
                onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    handleInteraction(e);
                }}
                onPointerMove={handleInteraction}
                onPointerUp={(e) => {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                    handlePointerUp();
                }}
                onPointerLeave={handlePointerUp}
            >
            {fullScale.map((note, idx) => {
                const isRoot = idx === 0 || idx === 7;
                return (
                    <div
                        key={idx}
                        data-note-index={idx}
                        className="flex-1 relative mx-px first:ml-0 last:mr-0 rounded-lg transition-all duration-100"
                        style={{
                            // Gradient background to look like a key
                            background: highlightedIndex === idx
                                ? `linear-gradient(to bottom, #dbeafe 0%, ${boxColor} 100%)` // Softer highlight
                                : `linear-gradient(to bottom, #2d2d35 0%, #202025 100%)`, // Softer dark gradient
                            transform: highlightedIndex === idx ? 'scale(0.96)' : 'scale(1)',
                            boxShadow: highlightedIndex === idx
                                ? `0 0 10px ${boxColor}40`
                                : 'inset 0 1px 0 rgba(255,255,255,0.05)',
                        }}
                    >
                        {/* Note Label - Subtle at bottom */}
                        <div className="absolute inset-0 flex items-end justify-center pb-1.5">
                            <span
                                className={`text-[10px] font-bold tracking-wide pointer-events-none transition-colors duration-100 ${highlightedIndex === idx
                                    ? 'text-black font-extrabold'
                                    : (isRoot ? 'text-accent-primary' : 'text-text-muted')
                                    }`}
                                style={{
                                    textShadow: highlightedIndex === idx ? 'none' : '0 1px 2px rgba(0,0,0,0.5)'
                                }}
                            >
                                {formatChordForDisplay(note)}
                            </span>
                        </div>

                        {/* Glossy overlay effect at top */}
                        <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/5 to-transparent rounded-t-lg pointer-events-none" />
                    </div>
                );
            })}
            </div>
        </div>
    );
};
