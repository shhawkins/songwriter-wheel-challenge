import React, { useState, useEffect, useRef, useCallback } from 'react';
import { wheelDragState } from '../../utils/wheelDragState';
import { formatChordForDisplay, getWheelColors, getQualitySymbol } from '../../utils/musicTheory';
import { useSongStore } from '../../store/useSongStore';
import { useIsMobile } from '../../hooks/useIsMobile';


/**
 * Visual ghost that follows the cursor when dragging a chord from the wheel to the timeline.
 * Rendered at the App level to ensure visibility across all components.
 * 
 * Also handles drop detection centrally using document.elementFromPoint,
 * avoiding expensive per-slot subscriptions.
 */
export const WheelDragGhost: React.FC = () => {
    const [dragState, setDragState] = useState(wheelDragState.getState());
    const [hoveredSlotId, setHoveredSlotId] = useState<string | null>(null);
    const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);
    const lastPositionRef = useRef<{ x: number; y: number } | null>(null);
    const isMobile = useIsMobile();

    const { addChordToSlot, selectSlotOnly } = useSongStore();

    // Subscribe to wheel drag state changes
    useEffect(() => {
        const unsubscribe = wheelDragState.subscribe(() => {
            const state = wheelDragState.getState();
            setDragState(state);

            // Use elementFromPoint to efficiently find slot under cursor
            // Check BOTH the finger position AND the ghost preview position,
            // so the user can drop when either their finger or the ghost is over a slot
            if (state.isDragging && state.ghostPosition) {
                lastPositionRef.current = state.ghostPosition;

                // Calculate ghost visual position (same offsets as the render code)
                const vw = window.innerWidth;
                const vh = window.innerHeight;
                const nearBottom = state.ghostPosition.y > vh - 140;
                const nearRight = state.ghostPosition.x > vw * 0.5;
                const ghostVerticalOffset = isMobile ? (nearBottom ? -20 : 60) : 20;
                const ghostHorizontalOffset = isMobile ? (nearRight ? -25 : 25) : 15;
                const ghostX = state.ghostPosition.x + ghostHorizontalOffset;
                const ghostY = state.ghostPosition.y + ghostVerticalOffset + (isMobile && nearBottom ? -40 : 20);

                // Try finger position first, then ghost position
                let slotElement: HTMLElement | null = null;

                const fingerElement = document.elementFromPoint(state.ghostPosition.x, state.ghostPosition.y);
                if (fingerElement) {
                    slotElement = fingerElement.closest('[data-slot-id]') as HTMLElement | null;
                }

                // If no slot under finger, check under the ghost preview
                if (!slotElement) {
                    const ghostElement = document.elementFromPoint(ghostX, ghostY);
                    if (ghostElement) {
                        slotElement = ghostElement.closest('[data-slot-id]') as HTMLElement | null;
                    }
                }

                if (slotElement) {
                    const slotId = slotElement.getAttribute('data-slot-id');
                    const sectionId = slotElement.getAttribute('data-section-id');

                    setHoveredSlotId(slotId);
                    setHoveredSectionId(sectionId);

                    // Remove old highlights and add new one
                    document.querySelectorAll('.wheel-drag-over').forEach(el => {
                        if (el !== slotElement) el.classList.remove('wheel-drag-over');
                    });
                    slotElement.classList.add('wheel-drag-over');
                } else {
                    // Remove highlight from previous slot
                    document.querySelectorAll('.wheel-drag-over').forEach(el => {
                        el.classList.remove('wheel-drag-over');
                    });
                    setHoveredSlotId(null);
                    setHoveredSectionId(null);
                }
            } else if (!state.isDragging) {
                // Clean up highlights
                document.querySelectorAll('.wheel-drag-over').forEach(el => {
                    el.classList.remove('wheel-drag-over');
                });
                setHoveredSlotId(null);
                setHoveredSectionId(null);
            }
        });

        return () => unsubscribe();
    }, [isMobile]);

    // Handle drop on pointer up
    const handleDrop = useCallback(() => {
        const state = wheelDragState.getState();
        const chordToDrop = state.chord;

        if (chordToDrop && hoveredSlotId && hoveredSectionId) {
            addChordToSlot(chordToDrop, hoveredSectionId, hoveredSlotId);
            // Use selectSlotOnly to highlight the slot WITHOUT changing the global selectedChord
            selectSlotOnly(hoveredSectionId, hoveredSlotId);
            import('../../utils/audioEngine').then(mod => mod.playChord(chordToDrop.notes || []));
        }

        // Clean up CSS classes
        document.querySelectorAll('.wheel-drag-over').forEach(el => {
            el.classList.remove('wheel-drag-over');
        });

        // ALWAYS end the drag state - this is the authoritative handler
        wheelDragState.endDrag();
    }, [hoveredSlotId, hoveredSectionId, addChordToSlot, selectSlotOnly]);

    // Listen for pointer up to handle drop - this is the ONLY place that ends the drag
    useEffect(() => {
        if (!dragState.isDragging) return;

        const handlePointerUp = () => {
            handleDrop();
        };

        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('mouseup', handlePointerUp);
        window.addEventListener('touchend', handlePointerUp);

        return () => {
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('mouseup', handlePointerUp);
            window.removeEventListener('touchend', handlePointerUp);
        };
    }, [dragState.isDragging, handleDrop]);

    if (!dragState.isDragging || !dragState.chord || !dragState.ghostPosition) {
        return null;
    }

    const colors = getWheelColors();
    const chord = dragState.chord;
    const color = colors[chord.root as keyof typeof colors] || 'hsl(230, 60%, 50%)';

    const pointerX = dragState.ghostPosition.x;
    const pointerY = dragState.ghostPosition.y;
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

    // Desktop: pin directly to cursor with a small offset
    // Mobile: offset well below/beside finger so it's visible
    let VERTICAL_OFFSET: number;
    let HORIZONTAL_OFFSET: number;
    let translateX: string;
    let translateY: string;

    if (isMobile) {
        const nearBottom = pointerY > viewportHeight - 140;
        const nearRight = pointerX > viewportWidth * 0.5;
        VERTICAL_OFFSET = nearBottom ? -20 : 60;
        HORIZONTAL_OFFSET = nearRight ? -25 : 25;
        translateX = nearRight ? '-80%' : '-20%';
        translateY = nearBottom ? '-100%' : '0%';
    } else {
        // Desktop: tight cursor-following
        VERTICAL_OFFSET = 20;
        HORIZONTAL_OFFSET = 15;
        translateX = '0%';
        translateY = '0%';
    }

    return (
        <div
            style={{
                position: 'fixed',
                left: pointerX + HORIZONTAL_OFFSET,
                top: pointerY + VERTICAL_OFFSET,
                transform: `translate(${translateX}, ${translateY})`,
                pointerEvents: 'none',
                zIndex: 99999,
            }}
        >
            <div
                className="px-4 py-2 rounded-lg font-bold text-lg shadow-2xl border-2 animate-pulse"
                style={{
                    backgroundColor: 'rgba(0, 0, 0, 0.85)',
                    borderColor: color,
                    color: color,
                    backdropFilter: 'blur(8px)',
                    boxShadow: `0 0 20px ${color}50, 0 8px 32px rgba(0,0,0,0.5)`,
                }}
            >
                {formatChordForDisplay(chord.symbol || `${chord.root}${getQualitySymbol(chord.quality)}`)}
            </div>
            {/* Helper text */}
            <div
                className="text-[10px] text-white/70 text-center mt-1"
                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}
            >
                Drop on timeline slot
            </div>
        </div>
    );
};
