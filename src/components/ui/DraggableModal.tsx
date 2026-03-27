import React, { useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { clsx } from 'clsx';
import { useDraggablePosition } from '../../hooks/useDraggablePosition';

export interface DraggableModalProps {
    /** Whether the modal is visible */
    isOpen: boolean;
    /** Callback when modal should close */
    onClose: () => void;
    /** Modal content */
    children: React.ReactNode;
    /** Persisted position from store/localStorage. Pass 'center' to force default centering. */
    position?: { x: number; y: number } | 'center' | null;
    /** Callback when position changes (for persistence) */
    onPositionChange?: (pos: { x: number; y: number }) => void;
    /** Additional class names for the modal container */
    className?: string;
    /** Use compact styling (smaller padding, different rounding) */
    compact?: boolean;
    /** Minimum width of the modal */
    minWidth?: string;
    /** Maximum width of the modal */
    maxWidth?: string;
    /** Fixed width of the modal (overrides min/max) */
    width?: string;
    /** Fixed height of the modal (overrides min/max) */
    height?: string;
    /** z-index for stacking */
    zIndex?: number;
    /** Show the close (X) button */
    showCloseButton?: boolean;
    /** Show the top drag handle indicator */
    showDragHandle?: boolean;
    /** If true, tapping the background (without dragging) closes the modal */
    tapToClose?: boolean;
    /** CSS selectors for elements that should NOT trigger drag */
    dragExcludeSelectors?: string[];
    /** Data attribute for CSS targeting */
    dataAttribute?: string;
    /** Callback when the modal is interacted with (tapped/clicked) */
    onInteraction?: () => void;
    /** Whether the modal is resizable. Defaults to true. */
    resizable?: boolean;
    /** If true, resizing expands equally from center instead of from opposite corner. */
    symmetricResize?: boolean;
    /** Minimum height of the modal */
    minHeight?: string;
    /** Maximum area (width * height) in square pixels. Prevents modal from being both very wide AND very tall. */
    maxArea?: number;
    /** Callback when modal is resized */
    onResize?: (dimensions: { width: number; height: number }) => void;
}

const VIEWPORT_MARGIN = 10;

/**
 * A reusable draggable modal component with glassmorphism styling.
 * Enforces viewport boundaries: modals cannot be dragged or resized off-screen.
 */
export const DraggableModal: React.FC<DraggableModalProps> = ({
    isOpen,
    onClose,
    children,
    position: persistedPosition,
    onPositionChange,
    className,
    compact = false,
    minWidth = '320px',
    maxWidth,
    width,
    height,
    zIndex = 120,
    showCloseButton = true,
    showDragHandle = true,
    tapToClose = false,
    dragExcludeSelectors,
    dataAttribute,
    onInteraction,
    resizable = true,
    symmetricResize = false,
    minHeight = '80px',
    maxArea,
    onResize
}) => {

    const modalRef = useRef<HTMLDivElement>(null);

    const { position, setPosition, isInitialized, handlers } = useDraggablePosition({
        elementRef: modalRef,
        initialPosition: persistedPosition || 'center',
        onPositionChange,
        enabled: isOpen,
        dragExcludeSelectors: [...(dragExcludeSelectors || []), '.resize-handle'],
        tapToClose,
        onTapClose: onClose
    });

    const [size, setSize] = useState<{ width: number; height: number } | null>(null);

    // Reset size when closed
    useEffect(() => {
        if (!isOpen) {
            setSize(null);
        }
    }, [isOpen]);

    /** Clamp dimensions so modal fits within viewport */
    const clampDimensions = (w: number, h: number) => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const maxW = vw - VIEWPORT_MARGIN * 2;
        const maxH = vh - VIEWPORT_MARGIN * 2;
        return {
            width: Math.min(w, maxW),
            height: Math.min(h, maxH)
        };
    };

    /** Clamp position so modal stays within viewport for given dimensions */
    const clampPosition = (x: number, y: number, w: number, h: number) => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        return {
            x: w + VIEWPORT_MARGIN * 2 > vw ? VIEWPORT_MARGIN : Math.max(VIEWPORT_MARGIN, Math.min(x, vw - w - VIEWPORT_MARGIN)),
            y: h + VIEWPORT_MARGIN * 2 > vh ? VIEWPORT_MARGIN : Math.max(VIEWPORT_MARGIN, Math.min(y, vh - h - VIEWPORT_MARGIN))
        };
    };

    const handleResizeStart = (e: React.MouseEvent | React.TouchEvent, direction: string) => {
        const isTouch = 'touches' in e;
        if (isTouch) {
            e.stopPropagation();
        } else {
            e.preventDefault();
            e.stopPropagation();
        }

        if (!modalRef.current) return;

        const clientX = isTouch ? (e as React.TouchEvent).touches[0].clientX : (e as React.MouseEvent).clientX;
        const clientY = isTouch ? (e as React.TouchEvent).touches[0].clientY : (e as React.MouseEvent).clientY;

        const startX = clientX;
        const startY = clientY;
        const startRect = modalRef.current.getBoundingClientRect();
        const startPos = { x: position.x, y: position.y };
        const startWidth = startRect.width;
        const startHeight = startRect.height;

        modalRef.current.style.transition = 'none';

        if (!isTouch) {
            document.body.style.cursor = `${direction}-resize`;
        }

        const handleMove = (moveEvent: MouseEvent | TouchEvent) => {
            if (!modalRef.current) return;
            if (moveEvent.cancelable) moveEvent.preventDefault();

            const moveClientX = 'touches' in moveEvent ? (moveEvent as TouchEvent).touches[0].clientX : (moveEvent as MouseEvent).clientX;
            const moveClientY = 'touches' in moveEvent ? (moveEvent as TouchEvent).touches[0].clientY : (moveEvent as MouseEvent).clientY;

            const deltaX = moveClientX - startX;
            const deltaY = moveClientY - startY;

            let newWidth = startWidth;
            let newHeight = startHeight;
            let newX = startPos.x;
            let newY = startPos.y;

            if (symmetricResize) {
                if (direction.includes('e') || direction.includes('w')) {
                    newWidth = startWidth + (direction.includes('e') ? deltaX : -deltaX);
                    newX = startPos.x - (newWidth - startWidth) / 2;
                }
                if (direction.includes('s') || direction.includes('n')) {
                    newHeight = startHeight + (direction.includes('s') ? deltaY : -deltaY);
                    newY = startPos.y - (newHeight - startHeight) / 2;
                }
            } else {
                if (direction.includes('e')) {
                    newWidth = startWidth + deltaX;
                } else if (direction.includes('w')) {
                    newWidth = startWidth - deltaX;
                    newX = startPos.x + deltaX;
                }
                if (direction.includes('s')) {
                    newHeight = startHeight + deltaY;
                } else if (direction.includes('n')) {
                    newHeight = startHeight - deltaY;
                    newY = startPos.y + deltaY;
                }
            }

            // Min constraints
            const minW = parseFloat(minWidth || '320');
            const minH = parseFloat(minHeight || '200');

            if (newWidth < minW) {
                if (direction.includes('w')) newX = (startPos.x + startWidth) - minW;
                newWidth = minW;
            }
            if (newHeight < minH) {
                if (direction.includes('n')) newY = (startPos.y + startHeight) - minH;
                newHeight = minH;
            }

            // MaxArea constraint
            if (maxArea && newWidth * newHeight > maxArea) {
                if (direction.includes('e') || direction.includes('w')) {
                    newHeight = Math.max(minH, maxArea / newWidth);
                } else {
                    newWidth = Math.max(minW, maxArea / newHeight);
                }
            }

            // MaxWidth enforcement
            if (maxWidth && typeof maxWidth === 'string' && maxWidth.endsWith('px')) {
                const maxW = parseFloat(maxWidth);
                if (!isNaN(maxW) && newWidth > maxW) {
                    if (direction.includes('w')) newX = (startPos.x + startWidth) - maxW;
                    newWidth = maxW;
                }
            }

            // Viewport clamp: dimensions then position
            const clamped = clampDimensions(newWidth, newHeight);
            newWidth = clamped.width;
            newHeight = clamped.height;
            const clampedPos = clampPosition(newX, newY, newWidth, newHeight);
            newX = clampedPos.x;
            newY = clampedPos.y;

            onResize?.({ width: newWidth, height: newHeight });

            modalRef.current.style.width = `${newWidth}px`;
            modalRef.current.style.height = `${newHeight}px`;
            modalRef.current.style.transform = `translate3d(${newX}px, ${newY}px, 0)`;
        };

        const handleEnd = (endEvent: MouseEvent | TouchEvent) => {
            if (isTouch) {
                document.removeEventListener('touchmove', handleMove);
                document.removeEventListener('touchend', handleEnd);
            } else {
                document.removeEventListener('mousemove', handleMove);
                document.removeEventListener('mouseup', handleEnd);
                document.body.style.cursor = '';
            }

            if (modalRef.current) {
                modalRef.current.style.transition = '';

                let endClientX, endClientY;
                if ('changedTouches' in endEvent) {
                    endClientX = (endEvent as TouchEvent).changedTouches[0].clientX;
                    endClientY = (endEvent as TouchEvent).changedTouches[0].clientY;
                } else {
                    endClientX = (endEvent as MouseEvent).clientX;
                    endClientY = (endEvent as MouseEvent).clientY;
                }

                const endDeltaX = endClientX - startX;
                const endDeltaY = endClientY - startY;

                let finalWidth = startWidth;
                let finalHeight = startHeight;
                let finalX = startPos.x;
                let finalY = startPos.y;

                if (direction.includes('e')) finalWidth += endDeltaX;
                else if (direction.includes('w')) {
                    finalWidth -= endDeltaX;
                    finalX += endDeltaX;
                }

                if (direction.includes('s')) finalHeight += endDeltaY;
                else if (direction.includes('n')) {
                    finalHeight -= endDeltaY;
                    finalY += endDeltaY;
                }

                const minW = parseFloat(minWidth || '320');
                const minH = parseFloat(minHeight || '200');

                if (finalWidth < minW) {
                    if (direction.includes('w')) finalX = (startPos.x + startWidth) - minW;
                    finalWidth = minW;
                }
                if (finalHeight < minH) {
                    if (direction.includes('n')) finalY = (startPos.y + startHeight) - minH;
                    finalHeight = minH;
                }

                if (maxArea && finalWidth * finalHeight > maxArea) {
                    if (direction.includes('e') || direction.includes('w')) {
                        finalHeight = Math.max(minH, maxArea / finalWidth);
                    } else {
                        finalWidth = Math.max(minW, maxArea / finalHeight);
                    }
                }

                // Viewport clamp final values
                const clamped = clampDimensions(finalWidth, finalHeight);
                finalWidth = clamped.width;
                finalHeight = clamped.height;
                const clampedPos = clampPosition(finalX, finalY, finalWidth, finalHeight);
                finalX = clampedPos.x;
                finalY = clampedPos.y;

                setSize({ width: finalWidth, height: finalHeight });
                onResize?.({ width: finalWidth, height: finalHeight });

                if (finalX !== startPos.x || finalY !== startPos.y) {
                    setPosition({ x: finalX, y: finalY });
                    onPositionChange?.({ x: finalX, y: finalY });
                }
            }
        };

        if (isTouch) {
            document.addEventListener('touchmove', handleMove, { passive: false });
            document.addEventListener('touchend', handleEnd);
        } else {
            document.addEventListener('mousemove', handleMove);
            document.addEventListener('mouseup', handleEnd);
        }
    };

    if (!isOpen) return null;
    if (!isInitialized || position.x === -999) return null;

    const dataProps = dataAttribute ? { [`data-${dataAttribute}`]: true } : {};

    const currentWidth = size?.width ? size.width : (width || 'auto');
    const currentHeight = size?.height ? size.height : (height || 'auto');

    // Compute max-height: viewport minus margins
    const maxHeightValue = `calc(100vh - ${VIEWPORT_MARGIN * 2}px)`;
    const maxWidthValue = maxWidth || `calc(100vw - ${VIEWPORT_MARGIN * 2}px)`;

    return createPortal(
        <div
            ref={modalRef}
            {...dataProps}
            className={clsx(
                "fixed flex flex-col items-center",
                compact
                    ? "p-3 glass-panel-compact"
                    : "p-4 glass-panel",
                "select-none",
                "animate-in fade-in zoom-in-95 duration-200",
                className
            )}
            style={{
                left: 0,
                top: 0,
                zIndex,
                width: typeof currentWidth === 'number' ? `${currentWidth}px` : currentWidth,
                height: typeof currentHeight === 'number' ? `${currentHeight}px` : currentHeight,
                minWidth: (typeof currentWidth === 'number') ? undefined : minWidth,
                maxWidth: (typeof currentWidth === 'number') ? undefined : maxWidthValue,
                maxHeight: (typeof currentHeight === 'number') ? undefined : maxHeightValue,
                transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
                willChange: 'transform',
                touchAction: 'none',
                overflow: 'hidden'
            }}
            onMouseDown={(e) => {
                onInteraction?.();
                e.stopPropagation();
                handlers.onMouseDown(e);
            }}
            onTouchStart={(e) => {
                onInteraction?.();
                e.stopPropagation();
                handlers.onTouchStart(e);
            }}
        >
            {/* Top Drag Handle */}
            {showDragHandle && (
                <div className={clsx("w-12 h-1.5 rounded-full bg-white/20 cursor-move shrink-0", compact ? "mb-2" : "mb-3")} />
            )}

            {/* Close Button */}
            {showCloseButton && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                    }}
                    onTouchEnd={(e) => {
                        e.stopPropagation();
                        if (e.cancelable) e.preventDefault();
                        onClose();
                    }}
                    className={clsx(
                        "absolute p-1.5 text-text-muted hover:text-text-primary no-touch-enlarge",
                        "rounded-full hover:bg-white/10 transition-colors z-[60]",
                        compact ? "top-1 right-2" : "top-1 right-2"
                    )}
                >
                    <X size={18} />
                </button>
            )}

            {/* Resize Handles */}
            {resizable && (
                <>
                    <div
                        className="resize-handle absolute top-0 left-0 w-8 h-8 z-50 cursor-nw-resize touch-none"
                        style={{ marginLeft: '-12px', marginTop: '-12px' }}
                        onMouseDown={(e) => handleResizeStart(e, 'nw')}
                        onTouchStart={(e) => handleResizeStart(e, 'nw')}
                    />
                    <div
                        className="resize-handle absolute top-0 right-0 w-8 h-8 z-50 cursor-ne-resize touch-none"
                        style={{ marginRight: '-12px', marginTop: '-12px' }}
                        onMouseDown={(e) => handleResizeStart(e, 'ne')}
                        onTouchStart={(e) => handleResizeStart(e, 'ne')}
                    />
                    <div
                        className="resize-handle absolute bottom-0 left-0 w-8 h-8 z-50 cursor-sw-resize touch-none"
                        style={{ marginLeft: '-12px', marginBottom: '-12px' }}
                        onMouseDown={(e) => handleResizeStart(e, 'sw')}
                        onTouchStart={(e) => handleResizeStart(e, 'sw')}
                    />
                    {/* SE handle — visible resize grip */}
                    <div
                        className="resize-handle absolute bottom-0 right-0 w-10 h-10 z-50 cursor-se-resize touch-none group"
                        style={{ marginRight: '-8px', marginBottom: '-8px' }}
                        onMouseDown={(e) => handleResizeStart(e, 'se')}
                        onTouchStart={(e) => handleResizeStart(e, 'se')}
                    >
                        <div className="absolute bottom-2.5 right-2.5 w-3 h-3 border-r-2 border-b-2 border-white/30 group-hover:border-white/50 rounded-br-sm" />
                    </div>
                </>
            )}

            {children}
        </div>,
        document.body
    );
};

export default DraggableModal;
