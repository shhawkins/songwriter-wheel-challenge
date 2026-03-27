import { describe, it, expect, beforeEach } from 'vitest';
import { wheelDragState } from '../wheelDragState';

describe('Wheel Drag State', () => {
    beforeEach(() => {
        wheelDragState.endDrag();
    });

    it('should start in a non-dragging state', () => {
        const state = wheelDragState.getState();
        expect(state.isDragging).toBe(false);
        expect(state.chord).toBeNull();
        expect(state.ghostPosition).toBeNull();
    });

    it('should enter dragging state when startDrag is called', () => {
        wheelDragState.startDrag({ root: 'C', quality: 'major' });
        const state = wheelDragState.getState();
        expect(state.isDragging).toBe(true);
        expect(state.chord?.root).toBe('C');
    });

    it('should update ghost position during drag', () => {
        wheelDragState.startDrag({ root: 'G', quality: 'minor' });
        wheelDragState.updatePosition(150, 200);
        const state = wheelDragState.getState();
        expect(state.ghostPosition).toEqual({ x: 150, y: 200 });
    });

    it('should not update position when not dragging', () => {
        wheelDragState.updatePosition(100, 100);
        const state = wheelDragState.getState();
        expect(state.ghostPosition).toBeNull();
    });

    it('should reset state on endDrag', () => {
        wheelDragState.startDrag({ root: 'A', quality: 'major' });
        wheelDragState.endDrag();
        const state = wheelDragState.getState();
        expect(state.isDragging).toBe(false);
        expect(state.chord).toBeNull();
    });

    it('should notify subscribers on state changes', () => {
        let callCount = 0;
        const unsub = wheelDragState.subscribe(() => { callCount++; });
        wheelDragState.startDrag({ root: 'D', quality: 'major' });
        wheelDragState.endDrag();
        expect(callCount).toBe(2);
        unsub();
    });

    it('should stop notifying after unsubscribe', () => {
        let callCount = 0;
        const unsub = wheelDragState.subscribe(() => { callCount++; });
        unsub();
        wheelDragState.startDrag({ root: 'E', quality: 'minor' });
        expect(callCount).toBe(0);
    });
});
