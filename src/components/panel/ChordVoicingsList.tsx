import React, { useRef, useCallback } from 'react';
import { ChevronDown } from 'lucide-react';
import { VOICING_OPTIONS, VOICING_TOOLTIPS } from '../../utils/chordSuggestions';
import { getChordNotes, type Chord } from '../../utils/musicTheory';
import { wheelDragState } from '../../utils/wheelDragState';
import { playChordSustained } from '../../utils/audioEngine';
import { useSongStore } from '../../store/useSongStore';

interface ChordVoicingsListProps {
    showVariations: boolean;
    isCompactLandscape: boolean;
    isMobile: boolean;
    onToggle: () => void;
    previewVariant: string | null;
    onVariationClick: (variant: string) => void;
    onVariationDoubleClick: (variant: string) => void;
    /** Current chord root for building drag data */
    chordRoot?: string;
}

/** Individual draggable voicing button */
const VoicingButton: React.FC<{
    ext: string;
    isCompactLandscape: boolean;
    isMobile: boolean;
    previewVariant: string | null;
    tooltipPositionStyle: React.CSSProperties;
    onVariationClick: (variant: string) => void;
    onVariationDoubleClick: (variant: string) => void;
    chordRoot?: string;
}> = ({ ext, isCompactLandscape, isMobile, previewVariant, tooltipPositionStyle, onVariationClick, onVariationDoubleClick, chordRoot }) => {
    const dragRef = useRef<{ startPos: { x: number; y: number }; isDragging: boolean; hasMoved: boolean; isPointerDown: boolean }>({
        startPos: { x: 0, y: 0 }, isDragging: false, hasMoved: false, isPointerDown: false,
    });
    const suppressClickRef = useRef(false);
    const lastClickTimeRef = useRef(0);
    const startTimeRef = useRef(0);

    // Sustained playback refs
    const sustainReleaseRef = useRef<(() => void) | null>(null);
    const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
        if (!chordRoot) return;
        e.stopPropagation();
        dragRef.current.startPos = { x: e.clientX, y: e.clientY };
        dragRef.current.isDragging = false;
        dragRef.current.hasMoved = false;
        dragRef.current.isPointerDown = true;
        startTimeRef.current = Date.now();
        suppressClickRef.current = false;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

        // Start a 300ms timer for sustained playback
        const notes = getChordNotes(chordRoot, ext);
        longPressTimerRef.current = setTimeout(async () => {
            if (dragRef.current.isPointerDown && !dragRef.current.hasMoved) {
                const release = await playChordSustained(notes);
                sustainReleaseRef.current = release;
            }
            longPressTimerRef.current = null;
        }, 300);
    }, [chordRoot, ext]);

    const handlePointerMove = useCallback((e: React.PointerEvent) => {
        if (!chordRoot) return;
        const { startPos, isDragging } = dragRef.current;
        if (startPos.x === 0 && startPos.y === 0) return;

        const dx = e.clientX - startPos.x;
        const dy = e.clientY - startPos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 3) {
            dragRef.current.hasMoved = true;
            suppressClickRef.current = true;
        }

        if (distance > 5 && !isDragging) {
            dragRef.current.isDragging = true;
            // Cancel sustained playback if we're starting a drag
            if (longPressTimerRef.current) {
                clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;
            }
            if (sustainReleaseRef.current) {
                sustainReleaseRef.current();
                sustainReleaseRef.current = null;
            }
            // Lock scroll on the chord details panel during drag
            const scrollParent = (e.currentTarget as HTMLElement).closest('.overflow-y-auto');
            if (scrollParent) (scrollParent as HTMLElement).style.overflow = 'hidden';
            const notes = getChordNotes(chordRoot, ext);
            const dragChord: Chord = {
                root: chordRoot,
                quality: ext as any,
                symbol: `${chordRoot}${ext === 'maj' ? '' : ext}`,
                notes,
                numeral: '',
            };
            wheelDragState.startDrag(dragChord);
            const { timelineVisible, openTimeline } = useSongStore.getState();
            if (!timelineVisible) openTimeline();
        }

        if (dragRef.current.isDragging) {
            wheelDragState.updatePosition(e.clientX, e.clientY);
        }
    }, [chordRoot, ext]);

    const handlePointerUp = useCallback((e: React.PointerEvent) => {
        try {
            (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        } catch { /* ignore */ }

        const wasDragging = dragRef.current.isDragging;
        const hasMoved = dragRef.current.hasMoved;
        const now = Date.now();
        const duration = now - startTimeRef.current;
        dragRef.current.isPointerDown = false;

        // Cancel long-press timer
        if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
        }

        // Release sustained note
        if (sustainReleaseRef.current) {
            sustainReleaseRef.current();
            sustainReleaseRef.current = null;
        }

        // Unlock scroll on the chord details panel
        if (wasDragging) {
            const scrollParent = (e.currentTarget as HTMLElement).closest('.overflow-y-auto, [style*="overflow: hidden"]');
            if (scrollParent) (scrollParent as HTMLElement).style.overflow = '';
            setTimeout(() => wheelDragState.endDrag(), 50);
        }

        if (!wasDragging && !hasMoved) {
            const timeSinceLastClick = now - lastClickTimeRef.current;
            lastClickTimeRef.current = now;
            if (duration < 300 && timeSinceLastClick < 300) {
                // Quick double-tap: add to timeline
                onVariationDoubleClick(ext);
                lastClickTimeRef.current = 0;
            } else if (duration < 300) {
                // Short tap: preview the voicing (plays chord + selects)
                onVariationClick(ext);
            }
            // If duration >= 300, a sustained chord was playing.
            // Just let it stop — don't replay on release.
        }

        if (wasDragging || hasMoved) {
            suppressClickRef.current = true;
            setTimeout(() => { suppressClickRef.current = false; }, 300);
        }

        dragRef.current = { startPos: { x: 0, y: 0 }, isDragging: false, hasMoved: false, isPointerDown: false };
    }, [ext, onVariationClick, onVariationDoubleClick]);

    const handlePointerCancel = useCallback(() => {
        dragRef.current.isPointerDown = false;
        if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
        }
        if (sustainReleaseRef.current) {
            sustainReleaseRef.current();
            sustainReleaseRef.current = null;
        }
        if (dragRef.current.isDragging) {
            wheelDragState.endDrag();
        }
        dragRef.current = { startPos: { x: 0, y: 0 }, isDragging: false, hasMoved: false, isPointerDown: false };
    }, []);

    const handleClick = useCallback((e: React.MouseEvent) => {
        if (suppressClickRef.current) {
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        // Click handled by pointerUp for consistency
    }, []);

    return (
        <button
            key={ext}
            className={`relative group ${isCompactLandscape ? 'px-1 py-0.5 min-h-[18px] text-[7px]' : isMobile ? 'px-3 py-3 min-h-[48px] text-xs' : 'px-2 py-1.5 text-[10px]'} rounded font-medium transition-colors touch-feedback truncate cursor-grab active:cursor-grabbing`}
            style={previewVariant === ext
                ? { backgroundColor: '#4f46e5', color: '#ffffff', border: '1px solid #4f46e5', touchAction: 'none' }
                : { backgroundColor: '#282833', color: '#9898a6', border: '1px solid rgba(255,255,255,0.08)', touchAction: 'none' }
            }
            onClick={handleClick}
            onPointerDown={chordRoot ? handlePointerDown : undefined}
            onPointerMove={chordRoot ? handlePointerMove : undefined}
            onPointerUp={chordRoot ? handlePointerUp : undefined}
            onPointerCancel={handlePointerCancel}
            onPointerLeave={handlePointerCancel}
        >
            {ext}
            {!isMobile && VOICING_TOOLTIPS[ext] && (
                <span
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-normal text-[10px] leading-tight bg-black text-white px-3 py-2 rounded border border-white/10 shadow-xl opacity-0 group-hover:opacity-100 group-active:opacity-0 group-focus:opacity-0 transition-opacity duration-150 group-hover:delay-1000 z-50 w-44 text-left"
                    style={{
                        ...tooltipPositionStyle,
                        backgroundColor: '#000',
                        color: '#fff',
                        padding: '8px 10px'
                    }}
                >
                    {VOICING_TOOLTIPS[ext] ? (
                        <>
                            {VOICING_TOOLTIPS[ext]}
                            <div className="h-px bg-white/20 my-1.5" />
                        </>
                    ) : null}
                    Drag to timeline or double-tap to add
                </span>
            )}
        </button>
    );
};

export const ChordVoicingsList: React.FC<ChordVoicingsListProps> = ({
    showVariations,
    isCompactLandscape,
    isMobile,
    onToggle,
    previewVariant,
    onVariationClick,
    onVariationDoubleClick,
    chordRoot
}) => {
    return (
        <div
            className={`${isMobile ? 'px-5 py-1 mt-2' : 'px-5 py-1'} rounded-none`}
            style={{ backgroundColor: '#1e1e28', borderBottom: '1px solid #3a3a4a', scrollMarginTop: '60px' }}
        >
            <button
                onClick={onToggle}
                className={`w-full flex items-center justify-between ${showVariations ? 'mb-2' : 'mb-0'} cursor-pointer rounded-none`}
                style={{ backgroundColor: 'transparent' }}
            >
                <h3 className={`${isCompactLandscape ? 'text-[9px]' : isMobile ? 'text-[11px]' : 'text-[10px]'} font-semibold text-text-secondary uppercase tracking-wide`}>
                    Voicings
                </h3>
                <ChevronDown
                    size={isCompactLandscape ? 8 : isMobile ? 14 : 12}
                    className={`text-text-secondary transition-transform ${showVariations ? 'rotate-180' : ''}`}
                />
            </button>
            {showVariations && (
                <div className={`grid ${isCompactLandscape ? 'grid-cols-2 gap-1' : isMobile ? 'grid-cols-3 gap-3' : 'grid-cols-2 sm:grid-cols-3 gap-2.5'}`}>
                    {VOICING_OPTIONS.map((ext, idx) => {
                        const isLeftCol = idx % 2 === 0;
                        const tooltipPositionStyle = isLeftCol
                            ? { left: 'calc(100% + 10px)' }
                            : { right: 'calc(100% + 10px)' };

                        return (
                            <VoicingButton
                                key={ext}
                                ext={ext}
                                isCompactLandscape={isCompactLandscape}
                                isMobile={isMobile}
                                previewVariant={previewVariant}
                                tooltipPositionStyle={tooltipPositionStyle}
                                onVariationClick={onVariationClick}
                                onVariationDoubleClick={onVariationDoubleClick}
                                chordRoot={chordRoot}
                            />
                        );
                    })}
                </div>
            )}
        </div>
    );
};
