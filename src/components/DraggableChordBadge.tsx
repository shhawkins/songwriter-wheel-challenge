import React, { useRef, useCallback } from 'react';
import { GripVertical, Play } from 'lucide-react';
import { clsx } from 'clsx';
import {
    formatChordForDisplay,
    getQualitySymbol,
    getWheelColors,
    getChordNotes,
    invertChord,
    getChordSymbolWithInversion,
    getContrastingTextColor,
    type Chord
} from '../utils/musicTheory';
import { playChord, playChordSustained } from '../utils/audioEngine';
import { wheelDragState } from '../utils/wheelDragState';
import { useSongStore } from '../store/useSongStore';

interface DraggableChordBadgeProps {
    /** The chord to display */
    chord: Chord;
    /** Current inversion (0 = root position). If not provided, uses chord.inversion or 0 */
    inversion?: number;
    /** Whether to show the numeral (e.g., "ii", "V") */
    showNumeral?: boolean;
    /** Whether to show the grip icon for drag affordance */
    showGripIcon?: boolean;
    /** Size variant */
    size?: 'tiny' | 'small' | 'default';
    /** Whether the badge is currently selected/active */
    isSelected?: boolean;
    /** Additional className */
    className?: string;
    /** Called when drag starts */
    onDragStart?: () => void;
    /** Override click behavior (default: play chord) */
    onClick?: () => void;
    /** Called on double click */
    onDoubleClick?: () => void;
    /** Whether the badge can be dragged to the timeline */
    isDraggable?: boolean;
    /** Whether to show a play icon (instead of grip) */
    showPlayIcon?: boolean;
    /** Called when the chord starts playing (sustained) */
    onPlayChord?: (chord: Chord, inversion: number) => void;
}

/**
 * A unified, draggable chord badge component.
 */
export const DraggableChordBadge: React.FC<DraggableChordBadgeProps> = ({
    chord,
    inversion,
    showNumeral = true,
    showGripIcon = false,
    size = 'default',
    isSelected = false,
    className,
    onDragStart,
    onClick,
    onDoubleClick,
    isDraggable = true,
    showPlayIcon = false,
    onPlayChord,
}) => {
    const { timelineVisible, openTimeline } = useSongStore();

    const dragRef = useRef<{ startPos: { x: number; y: number }; isDragging: boolean; hasMoved: boolean; isPointerDown: boolean }>({
        startPos: { x: 0, y: 0 },
        isDragging: false,
        hasMoved: false,
        isPointerDown: false,
    });

    // Tracking for sustained playback
    const sustainReleaseRef = useRef<(() => void) | null>(null);
    const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const startTimeRef = useRef<number>(0);

    // Persists across pointer→click event sequence to suppress click after any drag attempt
    const suppressClickRef = useRef(false);

    // Double click tracking
    const lastClickTimeRef = useRef(0);

    // Get proper color
    const colors = getWheelColors();
    const chordColor = colors[chord.root as keyof typeof colors] || '#6366f1';
    const contrastColor = isSelected ? getContrastingTextColor(chordColor) : chordColor;

    // Calculate the correct symbol with inversion
    const effectiveInversion = inversion ?? chord.inversion ?? 0;
    const rawNotes = getChordNotes(chord.root, chord.quality);
    const invertedNotes = invertChord(rawNotes, effectiveInversion);

    // Calculate symbol
    const qualitySymbol = getQualitySymbol(chord.quality);
    const symbol = getChordSymbolWithInversion(chord.root, chord.quality, rawNotes, effectiveInversion);
    const displaySymbol = effectiveInversion > 0 ? symbol : `${chord.root}${qualitySymbol}`;

    // Build the chord object with proper voicing for drag/drop
    const chordWithVoicing: Chord = {
        ...chord,
        notes: invertedNotes,
        inversion: effectiveInversion,
        symbol: displaySymbol,
    };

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
        dragRef.current.startPos = { x: 0, y: 0 };
    }, []);

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
        e.stopPropagation();
        // Allow HTML5 draggable wrappers to function when this component isn't handling the drag natively
        if (isDraggable || e.pointerType === 'touch') {
            e.preventDefault(); 
        }
        dragRef.current.startPos = { x: e.clientX, y: e.clientY };
        dragRef.current.isDragging = false;
        dragRef.current.hasMoved = false;
        dragRef.current.isPointerDown = true;
        startTimeRef.current = Date.now();
        suppressClickRef.current = false;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

        // Start a 300ms timer for sustained playback
        longPressTimerRef.current = setTimeout(async () => {
            if (dragRef.current.isPointerDown && !dragRef.current.hasMoved) {
                const release = await playChordSustained(invertedNotes);
                sustainReleaseRef.current = release;
                onPlayChord?.(chord, effectiveInversion);
            }
            longPressTimerRef.current = null;
        }, 300);
    }, [invertedNotes, onPlayChord, chord, effectiveInversion]);

    const handlePointerMove = useCallback((e: React.PointerEvent) => {
        const { startPos, isDragging } = dragRef.current;
        if (startPos.x === 0 && startPos.y === 0) return;

        const dx = e.clientX - startPos.x;
        const dy = e.clientY - startPos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 3) {
            dragRef.current.hasMoved = true;
            suppressClickRef.current = true;
        }

        if (distance > 5 && !isDragging && isDraggable) {
            dragRef.current.isDragging = true;
            wheelDragState.startDrag(chordWithVoicing);
            onDragStart?.();
            if (!timelineVisible) openTimeline();
        }

        if (dragRef.current.isDragging) {
            wheelDragState.updatePosition(e.clientX, e.clientY);
        }
    }, [chordWithVoicing, timelineVisible, openTimeline, onDragStart, isDraggable]);

    const handlePointerUp = useCallback((e: React.PointerEvent) => {
        try {
            (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        } catch { /* ignore */ }

        const wasDragging = dragRef.current.isDragging;
        const hasMoved = dragRef.current.hasMoved;
        const now = Date.now();
        const duration = now - startTimeRef.current;
        dragRef.current.isPointerDown = false;

        if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
        }

        if (sustainReleaseRef.current) {
            sustainReleaseRef.current();
            sustainReleaseRef.current = null;
        }

        if (wasDragging) {
            setTimeout(() => wheelDragState.endDrag(), 50);
        }

        if (!wasDragging && !hasMoved) {
            const timeSinceLastClick = now - lastClickTimeRef.current;
            lastClickTimeRef.current = now;

            if (timeSinceLastClick < 300 && onDoubleClick) {
                onDoubleClick();
                lastClickTimeRef.current = 0;
            } else if (duration < 300) {
                // QUICK TAP: Play standard-duration chord
                playChord(invertedNotes);
                onPlayChord?.(chord, effectiveInversion);
                if (onClick) onClick();
            }
        }

        if (wasDragging || hasMoved) {
            suppressClickRef.current = true;
            setTimeout(() => { suppressClickRef.current = false; }, 300);
        }
        
        dragRef.current.startPos = { x: 0, y: 0 };
        dragRef.current.isDragging = false;
        dragRef.current.hasMoved = false;
    }, [invertedNotes, onClick, onDoubleClick]);

    const handleClick = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        if (suppressClickRef.current) {
            e.stopPropagation();
            e.preventDefault();
            return;
        }
        e.stopPropagation();
        e.preventDefault();
    }, []);

    const sizeStyles = {
        tiny: { padding: '2px 6px', fontSize: 'text-[10px]', numeralSize: 'text-[7px]', borderRadius: '6px', border: '1.5px', gap: 'gap-0.5', gripSize: 10 },
        small: { padding: '3px 8px', fontSize: 'text-xs', numeralSize: 'text-[9px]', borderRadius: '6px', border: '1.5px', gap: 'gap-1', gripSize: 10 },
        default: { padding: '4px 10px', fontSize: 'text-sm', numeralSize: 'text-xs', borderRadius: '8px', border: '2px', gap: 'gap-1', gripSize: 12 },
    };

    const styles = sizeStyles[size] || sizeStyles.default;

    return (
        <div
            data-draggable-chord-badge
            className={clsx(
                'flex items-center touch-feedback active:scale-95 transition-all select-none touch-none',
                isDraggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
                styles.gap,
                className
            )}
            style={{
                color: contrastColor,
                padding: styles.padding,
                borderRadius: styles.borderRadius,
                border: `${styles.border} solid ${chordColor}`,
                backdropFilter: 'blur(8px)',
                background: isSelected ? chordColor : 'rgba(0, 0, 0, 0.4)',
                touchAction: 'none',
                pointerEvents: 'auto',
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onPointerLeave={handlePointerCancel}
            onClick={handleClick}
            title={isDraggable ? "Drag to timeline" : "Play chord"}
        >
            {showPlayIcon ? (
                <Play size={styles.gripSize} className="opacity-80 shrink-0 fill-current" />
            ) : showGripIcon && (
                <GripVertical size={styles.gripSize} className="opacity-50 shrink-0" />
            )}
            <span className={clsx('font-bold leading-none whitespace-nowrap', styles.fontSize)}>
                {formatChordForDisplay(displaySymbol)}
            </span>
            {showNumeral && chord.numeral && (
                <span
                    className={clsx('font-serif italic shrink-0', styles.numeralSize)}
                    style={{ opacity: 0.7 }}
                >
                    {formatChordForDisplay(chord.numeral)}
                </span>
            )}
        </div>
    );
};

export default DraggableChordBadge;
