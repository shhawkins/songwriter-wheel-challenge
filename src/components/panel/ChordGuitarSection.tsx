import React, { useRef, useCallback } from 'react';
import { ChevronDown, Maximize2 } from 'lucide-react';
import { type Chord, getChordNotes, formatChordForDisplay, getAbsoluteDegree } from '../../utils/musicTheory';
import { GuitarChord } from './GuitarChord';
import { DraggableChordBadge } from '../DraggableChordBadge';
import { GrandStaff } from './GrandStaff';
import { getSuggestedVoicings, VOICING_TOOLTIPS } from '../../utils/chordSuggestions';
import { wheelDragState } from '../../utils/wheelDragState';
import { playChordSustained } from '../../utils/audioEngine';
import { useSongStore } from '../../store/useSongStore';

interface ChordGuitarSectionProps {
    chord: Chord;
    selectedKey: string;
    previewVariant: string | null;
    showGuitar: boolean;
    isCompactLandscape: boolean;
    isMobile: boolean;
    isNarrowPanel: boolean;
    chordColor: string;
    displayNotes: string[];
    onToggle: () => void;
    onVariationClick: (variant: string) => void;
    onVariationDoubleClick: (variant: string) => void;
    onDiagramClick: () => void;
    onDiagramDoubleClick: () => void;
    onNotePlay: (note: string, octave: number) => void;
}

export const ChordGuitarSection: React.FC<ChordGuitarSectionProps> = ({
    chord,
    selectedKey,
    previewVariant,
    showGuitar,
    isCompactLandscape,
    isMobile,
    isNarrowPanel,
    chordColor,
    displayNotes,
    onToggle,
    onVariationClick,
    onVariationDoubleClick,
    onDiagramClick,
    onDiagramDoubleClick,
    onNotePlay
}) => {
    // Drag refs for suggested voicing buttons
    const dragRefs = useRef<Record<string, { startPos: { x: number; y: number }; isDragging: boolean; hasMoved: boolean; isPointerDown: boolean }>>({});
    const suppressClickRefs = useRef<Record<string, boolean>>({});
    const lastClickTimeRefs = useRef<Record<string, number>>({});
    const startTimeRefs = useRef<Record<string, number>>({});
    const sustainReleaseRefs = useRef<Record<string, (() => void) | null>>({});
    const longPressTimerRefs = useRef<Record<string, ReturnType<typeof setTimeout> | null>>({});

    const getDragRef = (ext: string) => {
        if (!dragRefs.current[ext]) dragRefs.current[ext] = { startPos: { x: 0, y: 0 }, isDragging: false, hasMoved: false, isPointerDown: false };
        return dragRefs.current[ext];
    };

    const handleSuggestedPointerDown = useCallback((e: React.PointerEvent, ext: string) => {
        e.stopPropagation();
        const ref = getDragRef(ext);
        ref.startPos = { x: e.clientX, y: e.clientY };
        ref.isDragging = false;
        ref.hasMoved = false;
        ref.isPointerDown = true;
        startTimeRefs.current[ext] = Date.now();
        suppressClickRefs.current[ext] = false;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

        // Start a 300ms timer for sustained playback
        const notes = getChordNotes(chord.root, ext);
        longPressTimerRefs.current[ext] = setTimeout(async () => {
            if (ref.isPointerDown && !ref.hasMoved) {
                const release = await playChordSustained(notes);
                sustainReleaseRefs.current[ext] = release;
            }
            longPressTimerRefs.current[ext] = null;
        }, 300);
    }, [chord.root]);

    const handleSuggestedPointerMove = useCallback((e: React.PointerEvent, ext: string) => {
        const ref = getDragRef(ext);
        if (ref.startPos.x === 0 && ref.startPos.y === 0) return;
        const dx = e.clientX - ref.startPos.x;
        const dy = e.clientY - ref.startPos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance > 3) { ref.hasMoved = true; suppressClickRefs.current[ext] = true; }
        if (distance > 5 && !ref.isDragging) {
            ref.isDragging = true;
            // Cancel sustained playback if starting a drag
            if (longPressTimerRefs.current[ext]) {
                clearTimeout(longPressTimerRefs.current[ext]!);
                longPressTimerRefs.current[ext] = null;
            }
            if (sustainReleaseRefs.current[ext]) {
                sustainReleaseRefs.current[ext]!();
                sustainReleaseRefs.current[ext] = null;
            }
            // Lock scroll during drag
            const scrollParent = (e.currentTarget as HTMLElement).closest('.overflow-y-auto');
            if (scrollParent) (scrollParent as HTMLElement).style.overflow = 'hidden';
            const notes = getChordNotes(chord.root, ext);
            const dragChord: Chord = { root: chord.root, quality: ext as any, symbol: `${chord.root}${ext === 'maj' ? '' : ext}`, notes, numeral: '' };
            wheelDragState.startDrag(dragChord);
            const { timelineVisible, openTimeline } = useSongStore.getState();
            if (!timelineVisible) openTimeline();
        }
        if (ref.isDragging) wheelDragState.updatePosition(e.clientX, e.clientY);
    }, [chord.root]);

    const handleSuggestedPointerUp = useCallback((e: React.PointerEvent, ext: string) => {
        try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch { /* ignore */ }
        const ref = getDragRef(ext);
        const now = Date.now();
        const duration = now - (startTimeRefs.current[ext] || 0);
        ref.isPointerDown = false;

        // Cancel long-press timer
        if (longPressTimerRefs.current[ext]) {
            clearTimeout(longPressTimerRefs.current[ext]!);
            longPressTimerRefs.current[ext] = null;
        }
        // Release sustained note
        if (sustainReleaseRefs.current[ext]) {
            sustainReleaseRefs.current[ext]!();
            sustainReleaseRefs.current[ext] = null;
        }

        if (ref.isDragging) {
            // Unlock scroll
            const scrollParent = (e.currentTarget as HTMLElement).closest('.overflow-y-auto, [style*="overflow: hidden"]');
            if (scrollParent) (scrollParent as HTMLElement).style.overflow = '';
            setTimeout(() => wheelDragState.endDrag(), 50);
        }
        if (!ref.isDragging && !ref.hasMoved) {
            const last = lastClickTimeRefs.current[ext] || 0;
            lastClickTimeRefs.current[ext] = now;
            if (duration < 300 && now - last < 300) {
                // Quick double-tap: add to timeline
                onVariationDoubleClick(ext);
                lastClickTimeRefs.current[ext] = 0;
            } else if (duration < 300) {
                // Short tap: preview the voicing (plays chord + selects)
                onVariationClick(ext);
            }
            // If duration >= 300, sustained chord was playing — just stop, don't replay
        }
        if (ref.isDragging || ref.hasMoved) {
            suppressClickRefs.current[ext] = true;
            setTimeout(() => { suppressClickRefs.current[ext] = false; }, 300);
        }
        dragRefs.current[ext] = { startPos: { x: 0, y: 0 }, isDragging: false, hasMoved: false, isPointerDown: false };
    }, [onVariationClick, onVariationDoubleClick]);

    const { openFullscreenGuitarModal } = useSongStore();

    return (
        <div
            className={`${isCompactLandscape ? 'px-2 py-1' : isMobile ? 'px-5 py-1' : 'px-5 py-1'} rounded-none`}
            style={{ backgroundColor: '#1e1e28', borderBottom: '1px solid #3a3a4a', scrollMarginTop: '60px' }}
        >
            <button
                onClick={onToggle}
                className={`w-full flex items-center justify-between ${showGuitar ? 'mb-2' : 'mb-0'} cursor-pointer rounded-none`}
                style={{ backgroundColor: 'transparent' }}
            >
                <h3 className={`${isCompactLandscape ? 'text-[9px]' : isMobile ? 'text-[11px]' : 'text-[10px]'} font-semibold text-text-secondary uppercase tracking-wide whitespace-nowrap`}>
                    {isCompactLandscape ? 'Guitar & Suggested' : `Guitar & Suggested Voicings for ${formatChordForDisplay(chord.numeral || chord.symbol)}`}
                </h3>
                <ChevronDown
                    size={isCompactLandscape ? 8 : isMobile ? 14 : 12}
                    className={`text-text-secondary transition-transform ${showGuitar ? 'rotate-180' : ''}`}
                />
            </button>
            {showGuitar && (
                <>
                    <div className={`flex ${isCompactLandscape ? 'flex-col gap-2' : 'flex-row items-start gap-2'} px-3`} style={{ marginTop: isCompactLandscape ? '4px' : '8px' }}>
                        {/* Left: Guitar diagram + voicing description below */}
                        <div className="flex flex-col items-center shrink-0 relative p-2 rounded-lg bg-black/10 border border-white/5" style={{ minWidth: isCompactLandscape ? '70px' : '110px' }}>
                            
                            <button
                                onClick={(e) => { 
                                    e.stopPropagation(); 
                                    openFullscreenGuitarModal(
                                        { ...chord, quality: (previewVariant || chord.quality) as any },
                                        chordColor
                                    ); 
                                }}
                                className="absolute top-1 right-1 p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/10 transition-all no-touch-enlarge z-10"
                                title="Expand chord diagram"
                            >
                                <Maximize2 size={isCompactLandscape ? 10 : 12} />
                            </button>

                            {/* Badge centered */}
                            <div className="flex items-center justify-center gap-1 mb-2 w-full">
                                <DraggableChordBadge
                                    chord={{
                                        root: chord.root,
                                        quality: (previewVariant || chord.quality) as any,
                                        symbol: `${chord.root}${(previewVariant || chord.quality) === 'major' ? '' : (previewVariant || chord.quality)}`,
                                        notes: getChordNotes(chord.root, previewVariant || chord.quality),
                                        numeral: chord.numeral || '',
                                    }}
                                    inversion={0}
                                    showNumeral={false}
                                    showGripIcon={true}
                                    size={isCompactLandscape ? 'tiny' : 'small'}
                                />
                            </div>
                            <GuitarChord
                                root={chord.root}
                                quality={previewVariant || chord.quality}
                                color={chordColor}
                                onClick={onDiagramClick}
                                onDoubleClick={onDiagramDoubleClick}
                                hideBadge
                            />
                            {/* Voicing description below guitar chord - hide in landscape mode */}
                            {!isCompactLandscape && (
                                <p className={`${isMobile ? 'text-[10px]' : 'text-[9px]'} text-text-muted leading-relaxed text-center ${isMobile ? 'mb-1 px-1' : 'mb-1 px-0.5'}`} style={{ maxWidth: isCompactLandscape ? '70px' : '100px' }}>
                                    {VOICING_TOOLTIPS[previewVariant || chord.quality] || 'Select a voicing to see its description.'}
                                </p>
                            )}
                        </div>
                        {/* Vertical divider */}
                        <div className="w-px bg-border-subtle self-stretch" />
                        {/* Right: Suggested Voicings + Compact Music Staff below */}
                        <div className={`flex-1 flex flex-col ${isNarrowPanel ? 'justify-start' : 'justify-between'} pl-1`}>
                            {getSuggestedVoicings(chord, selectedKey).extensions.length > 0 ? (
                                <>
                                    <div className={`grid ${isCompactLandscape ? 'grid-cols-1' : isNarrowPanel ? 'grid-cols-1' : 'grid-cols-2'}`} style={{ gap: isCompactLandscape ? '2px' : isNarrowPanel ? '4px' : isMobile ? '6px' : '5px', marginBottom: isCompactLandscape ? '2px' : '4px', marginRight: isNarrowPanel ? '12px' : undefined }}>
                                        {getSuggestedVoicings(chord, selectedKey).extensions.map((ext) => (
                                            <button
                                                key={ext}
                                                className={`relative group ${isCompactLandscape ? 'px-1 py-1 text-[9px] min-h-[24px]' : isNarrowPanel ? 'px-2 py-1.5 text-[9px] min-h-[26px]' : isMobile ? 'px-2 py-2 text-xs min-h-[36px]' : 'px-1.5 py-1 text-[10px]'} rounded font-semibold transition-colors touch-feedback text-center w-full cursor-grab active:cursor-grabbing`}
                                                style={{
                                                    ...(previewVariant === ext
                                                        ? { backgroundColor: '#4f46e5', color: '#ffffff', border: '1px solid #4f46e5' }
                                                        : { backgroundColor: '#282833', color: '#f0f0f5', border: '1px solid rgba(255,255,255,0.08)' }),
                                                    touchAction: 'none'
                                                }}
                                                onClick={(e) => { if (suppressClickRefs.current[ext]) { e.preventDefault(); e.stopPropagation(); } }}
                                                onPointerDown={(e) => handleSuggestedPointerDown(e, ext)}
                                                onPointerMove={(e) => handleSuggestedPointerMove(e, ext)}
                                                onPointerUp={(e) => handleSuggestedPointerUp(e, ext)}
                                            >
                                                {formatChordForDisplay(`${chord.root}${ext}`)}
                                                {!isMobile && VOICING_TOOLTIPS[ext] && (
                                                    <span
                                                        className="pointer-events-none absolute -top-6 -translate-y-full left-1/2 -translate-x-1/2 whitespace-normal text-[10px] leading-tight bg-black text-white px-3 py-2 rounded border border-white/10 shadow-xl opacity-0 group-hover:opacity-100 group-active:opacity-0 group-focus:opacity-0 transition-opacity duration-150 group-hover:delay-1000 z-50 w-44 text-left"
                                                        style={{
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
                                        ))}
                                    </div>
                                    {/* Compact Musical Staff - below voicings, hidden when panel is narrow or compact landscape */}
                                    {!isNarrowPanel && !isCompactLandscape && (
                                        <div className="mt-auto" style={{ paddingTop: isCompactLandscape ? '2px' : '6px' }}>
                                            <GrandStaff
                                                notes={displayNotes}
                                                rootNote={chord.root}
                                                selectedKey={selectedKey}
                                                color={chordColor}
                                                numerals={displayNotes.map(note => getAbsoluteDegree(note, chord.root))}
                                                onNotePlay={onNotePlay}
                                            />
                                        </div>
                                    )}
                                </>
                            ) : (
                                /* Out-of-key: show message inline with a larger, centered music staff */
                                <div className="flex flex-col items-center justify-center flex-1">
                                    <GrandStaff
                                        notes={displayNotes}
                                        rootNote={chord.root}
                                        selectedKey={selectedKey}
                                        color={chordColor}
                                        numerals={displayNotes.map(note => getAbsoluteDegree(note, chord.root))}
                                        onNotePlay={onNotePlay}
                                    />
                                    <p className={`${isCompactLandscape ? 'text-[8px]' : isMobile ? 'text-[10px]' : 'text-[9px]'} text-text-muted italic text-center mt-1`}>
                                        Out of key — see <span className="font-semibold text-text-secondary">Voicings</span> below
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};
