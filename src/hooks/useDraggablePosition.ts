import { useState, useRef, useEffect, useCallback, type RefObject } from 'react';

interface UseDraggablePositionOptions {
    elementRef: RefObject<HTMLElement | null>;
    initialPosition?: { x: number; y: number } | 'center' | null;
    onPositionChange?: (pos: { x: number; y: number }) => void;
    enabled?: boolean;
    /** CSS selectors for elements that should NOT trigger drag (e.g., 'button', '.touch-none') */
    dragExcludeSelectors?: string[];
    /** If true, a tap (no drag) will trigger onTapClose */
    tapToClose?: boolean;
    onTapClose?: () => void;
}

interface UseDraggablePositionReturn {
    position: { x: number; y: number };
    setPosition: (pos: { x: number; y: number }) => void;
    isDragging: boolean;
    handlers: {
        onMouseDown: (e: React.MouseEvent) => void;
        onTouchStart: (e: React.TouchEvent) => void;
    };
    isInitialized: boolean;
}

const MARGIN = 10;

/** Clamp a position so the modal stays within viewport bounds */
function clampToViewport(x: number, y: number, elWidth: number, elHeight: number): { x: number; y: number } {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Ensure at least MARGIN px visible on each side
    const clampedX = Math.max(MARGIN, Math.min(x, vw - elWidth - MARGIN));
    const clampedY = Math.max(MARGIN, Math.min(y, vh - elHeight - MARGIN));

    // If the modal is bigger than the viewport, pin to top-left with margin
    return {
        x: elWidth + MARGIN * 2 > vw ? MARGIN : clampedX,
        y: elHeight + MARGIN * 2 > vh ? MARGIN : clampedY
    };
}

/**
 * Hook for managing draggable element position with persistence support.
 * Enforces viewport boundaries during drag, after drag, and on viewport resize.
 */
export function useDraggablePosition(options: UseDraggablePositionOptions): UseDraggablePositionReturn {
    const {
        elementRef,
        initialPosition = 'center',
        onPositionChange,
        enabled = true,
        dragExcludeSelectors = ['button', '.touch-none', 'input', 'select', '.voice-selector-dropdown'],
        tapToClose = false,
        onTapClose
    } = options;

    const [position, setPosition] = useState<{ x: number; y: number }>({ x: -999, y: -999 });
    const [isInitialized, setIsInitialized] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    const isDraggingRef = useRef(false);
    const dragOffset = useRef({ x: 0, y: 0 });
    const dragStartPos = useRef<{ x: number; y: number } | null>(null);
    const hasDragged = useRef(false);
    const rafRef = useRef<number | null>(null);

    // Initialize position on mount
    useEffect(() => {
        if (!enabled || isInitialized) return;

        const calculateInitialPosition = () => {
            if (initialPosition && typeof initialPosition === 'object') {
                // Use provided position, clamped to viewport
                let elWidth = 320;
                let elHeight = 300;
                if (elementRef.current) {
                    const rect = elementRef.current.getBoundingClientRect();
                    if (rect.width > 0) elWidth = rect.width;
                    if (rect.height > 0) elHeight = rect.height;
                }
                const clamped = clampToViewport(initialPosition.x, initialPosition.y, elWidth, elHeight);
                setPosition(clamped);
                setIsInitialized(true);
            } else {
                // Default to center - measure actual element if possible
                setTimeout(() => {
                    let width = 380;
                    let height = 380;

                    if (elementRef.current) {
                        const rect = elementRef.current.getBoundingClientRect();
                        if (rect.width > 0) width = rect.width;
                        if (rect.height > 0) height = rect.height;
                    }

                    if (width === 380) {
                        width = Math.min(580, window.innerWidth - 32);
                    }

                    const centered = {
                        x: Math.max(MARGIN, (window.innerWidth - width) / 2),
                        y: Math.max(MARGIN, (window.innerHeight - height) / 2)
                    };
                    const clamped = clampToViewport(centered.x, centered.y, width, height);
                    setPosition(clamped);
                    setIsInitialized(true);
                }, 10);
                return;
            }
        };

        requestAnimationFrame(calculateInitialPosition);
    }, [enabled, isInitialized, initialPosition, elementRef]);

    // Reset initialization on unmount/disable
    useEffect(() => {
        if (!enabled) {
            setIsInitialized(false);
        }
    }, [enabled]);

    // Re-clamp on viewport resize / orientation change
    useEffect(() => {
        if (!enabled || !isInitialized) return;

        const handleViewportChange = () => {
            if (!elementRef.current || isDraggingRef.current) return;
            const rect = elementRef.current.getBoundingClientRect();
            const clamped = clampToViewport(rect.left, rect.top, rect.width, rect.height);
            setPosition(clamped);
            onPositionChange?.(clamped);
            elementRef.current.style.transform = `translate3d(${clamped.x}px, ${clamped.y}px, 0)`;
        };

        window.addEventListener('resize', handleViewportChange);
        window.addEventListener('orientationchange', handleViewportChange);
        return () => {
            window.removeEventListener('resize', handleViewportChange);
            window.removeEventListener('orientationchange', handleViewportChange);
        };
    }, [enabled, isInitialized, elementRef, onPositionChange]);

    const shouldExclude = useCallback((target: HTMLElement): boolean => {
        return dragExcludeSelectors.some(selector => target.closest(selector) !== null);
    }, [dragExcludeSelectors]);

    const handleDragStart = useCallback((clientX: number, clientY: number, target: HTMLElement) => {
        if (!elementRef.current || !enabled) return;
        if (shouldExclude(target)) return;

        isDraggingRef.current = true;
        setIsDragging(true);
        hasDragged.current = false;

        const rect = elementRef.current.getBoundingClientRect();
        dragStartPos.current = { x: clientX, y: clientY };
        dragOffset.current = {
            x: clientX - rect.left,
            y: clientY - rect.top
        };

        if (elementRef.current) {
            elementRef.current.style.willChange = 'transform';
            elementRef.current.style.transition = 'none';
        }
        document.body.classList.add('dragging-modal');
    }, [elementRef, enabled, shouldExclude]);

    const handleMouseDown = useCallback((e: React.MouseEvent) => {
        if (shouldExclude(e.target as HTMLElement)) return;
        if (e.cancelable) e.preventDefault();
        handleDragStart(e.clientX, e.clientY, e.target as HTMLElement);
    }, [handleDragStart, shouldExclude]);

    const handleTouchStart = useCallback((e: React.TouchEvent) => {
        const target = e.target as HTMLElement;
        if (!shouldExclude(target) && e.cancelable) {
            e.preventDefault();
        }
        handleDragStart(e.touches[0].clientX, e.touches[0].clientY, target);
    }, [handleDragStart, shouldExclude]);

    // Global move/up handlers
    useEffect(() => {
        if (!enabled) return;

        const handleMove = (e: MouseEvent | TouchEvent) => {
            if (!isDraggingRef.current || !elementRef.current) return;
            if (e.cancelable) e.preventDefault();

            const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
            const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

            if (dragStartPos.current && !hasDragged.current) {
                const deltaX = Math.abs(clientX - dragStartPos.current.x);
                const deltaY = Math.abs(clientY - dragStartPos.current.y);
                if (deltaX > 10 || deltaY > 10) {
                    hasDragged.current = true;
                }
            }

            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            rafRef.current = requestAnimationFrame(() => {
                if (!isDraggingRef.current || !elementRef.current) return;
                const rawX = clientX - dragOffset.current.x;
                const rawY = clientY - dragOffset.current.y;
                const rect = elementRef.current.getBoundingClientRect();
                const { x, y } = clampToViewport(rawX, rawY, rect.width, rect.height);
                elementRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
            });
        };

        const handleUp = () => {
            if (isDraggingRef.current && elementRef.current) {
                const wasTap = !hasDragged.current;

                if (wasTap && tapToClose && onTapClose) {
                    onTapClose();
                } else if (!wasTap) {
                    // Save final position, clamped
                    const rect = elementRef.current.getBoundingClientRect();
                    const clamped = clampToViewport(rect.left, rect.top, rect.width, rect.height);
                    setPosition(clamped);
                    onPositionChange?.(clamped);
                }

                elementRef.current.style.willChange = 'auto';
                elementRef.current.style.transition = '';
                document.body.classList.remove('dragging-modal');
            }
            isDraggingRef.current = false;
            setIsDragging(false);
            hasDragged.current = false;
            dragStartPos.current = null;
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
        };

        document.addEventListener('mousemove', handleMove, { passive: false });
        document.addEventListener('mouseup', handleUp);
        document.addEventListener('touchmove', handleMove, { passive: false });
        document.addEventListener('touchend', handleUp);
        document.addEventListener('touchcancel', handleUp);

        return () => {
            document.removeEventListener('mousemove', handleMove);
            document.removeEventListener('mouseup', handleUp);
            document.removeEventListener('touchmove', handleMove);
            document.removeEventListener('touchend', handleUp);
            document.removeEventListener('touchcancel', handleUp);
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            document.body.classList.remove('dragging-modal');
        };
    }, [enabled, elementRef, onPositionChange, tapToClose, onTapClose]);

    return {
        position,
        setPosition,
        isDragging,
        isInitialized,
        handlers: {
            onMouseDown: handleMouseDown,
            onTouchStart: handleTouchStart
        }
    };
}
