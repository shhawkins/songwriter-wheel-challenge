import { describe, it, expect, beforeEach } from 'vitest';
import { wheelDragState } from '../wheelDragState';
import type { Chord } from '../musicTheory';

const chord = (root: string, quality: Chord['quality'] = 'major'): Chord => ({
    root,
    quality,
    notes: [],
    symbol: `${root}${quality === 'minor' ? 'm' : ''}`,
});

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
        wheelDragState.startDrag(chord('C'));
        const state = wheelDragState.getState();
        expect(state.isDragging).toBe(true);
        expect(state.chord?.root).toBe('C');
        expect(state.chord?.quality).toBe('major');
    });

    it('should update ghost position during drag', () => {
        wheelDragState.startDrag(chord('G', 'minor'));
        wheelDragState.updatePosition(150, 200);
        const state = wheelDragState.getState();
        expect(state.ghostPosition).toEqual({ x: 150, y: 200 });
    });

    it('should track multiple position updates', () => {
        wheelDragState.startDrag(chord('C'));
        wheelDragState.updatePosition(100, 100);
        wheelDragState.updatePosition(200, 300);
        const state = wheelDragState.getState();
        expect(state.ghostPosition).toEqual({ x: 200, y: 300 });
    });

    it('should not update position when not dragging', () => {
        wheelDragState.updatePosition(100, 100);
        const state = wheelDragState.getState();
        expect(state.ghostPosition).toBeNull();
    });

    it('should reset state on endDrag', () => {
        wheelDragState.startDrag(chord('A'));
        wheelDragState.updatePosition(50, 50);
        wheelDragState.endDrag();
        const state = wheelDragState.getState();
        expect(state.isDragging).toBe(false);
        expect(state.chord).toBeNull();
        expect(state.ghostPosition).toBeNull();
    });

    it('should notify subscribers on state changes', () => {
        let callCount = 0;
        const unsub = wheelDragState.subscribe(() => { callCount++; });
        wheelDragState.startDrag(chord('D'));
        wheelDragState.endDrag();
        expect(callCount).toBe(2);
        unsub();
    });

    it('should notify on position updates', () => {
        let callCount = 0;
        const unsub = wheelDragState.subscribe(() => { callCount++; });
        wheelDragState.startDrag(chord('C'));
        wheelDragState.updatePosition(10, 20);
        wheelDragState.updatePosition(30, 40);
        // startDrag + 2 position updates
        expect(callCount).toBe(3);
        unsub();
    });

    it('should stop notifying after unsubscribe', () => {
        let callCount = 0;
        const unsub = wheelDragState.subscribe(() => { callCount++; });
        unsub();
        wheelDragState.startDrag(chord('E', 'minor'));
        expect(callCount).toBe(0);
    });

    it('should support multiple concurrent subscribers', () => {
        let count1 = 0;
        let count2 = 0;
        const unsub1 = wheelDragState.subscribe(() => { count1++; });
        const unsub2 = wheelDragState.subscribe(() => { count2++; });
        wheelDragState.startDrag(chord('C'));
        expect(count1).toBe(1);
        expect(count2).toBe(1);
        unsub1();
        wheelDragState.endDrag();
        expect(count1).toBe(1); // unsubscribed
        expect(count2).toBe(2); // still subscribed
        unsub2();
    });

    it('should handle endDrag when not dragging (no-op)', () => {
        // Should not throw
        wheelDragState.endDrag();
        const state = wheelDragState.getState();
        expect(state.isDragging).toBe(false);
    });
});
